from dataclasses import FrozenInstanceError
from datetime import date
from datetime import datetime
from decimal import Decimal
from decimal import localcontext
from uuid import UUID

import pytest

from app.services.whatsapp_financial_draft import WhatsAppFinancialDraftError
from app.services.whatsapp_financial_draft import build_whatsapp_financial_draft

_CATEGORY = UUID("989c556c-3f6f-4d33-973e-d03c3961c04e")


def _fields(**overrides: object) -> dict[str, object]:
    return {
        "type": "income",
        "amount": "1234.5",
        "description": "  Venda de balcão  ",
        "competence_date": "2028-02-29",
        "category_id": str(_CATEGORY),
        **overrides,
    }


def test_income_draft_and_summary_are_deterministic_without_mutating_input() -> None:
    fields = _fields()
    draft = build_whatsapp_financial_draft(fields)

    assert fields == _fields()
    assert draft.type == "income"
    assert draft.amount.as_tuple() == Decimal("1234.50").as_tuple()
    assert draft.description == "Venda de balcão"
    assert draft.competence_date == date(2028, 2, 29)
    assert draft.category_id == _CATEGORY
    assert draft.summary_pt_br() == (
        "Proposta de lançamento: Receita\n"
        "Valor: R$ 1.234,50\n"
        "Descrição: Venda de balcão\n"
        "Data de competência: 29/02/2028\n"
        f"Categoria (ID): {_CATEGORY}\n"
        "Nenhum lançamento foi gravado."
    )
    with pytest.raises(FrozenInstanceError):
        setattr(draft, "amount", Decimal("1"))


def test_expense_supports_exact_decimal_and_typed_ids_and_dates() -> None:
    with localcontext() as context:
        context.prec = 3
        draft = build_whatsapp_financial_draft(
            _fields(
                type="expense",
                amount=Decimal("999999999999.99"),
                competence_date=date(2026, 12, 2),
                category_id=_CATEGORY,
            )
        )
    assert draft.amount == Decimal("999999999999.99")
    assert draft.summary_pt_br().startswith("Proposta de lançamento: Despesa\nValor: R$ 999.999.999.999,99")


@pytest.mark.parametrize("field", ["company_id", "tenant_id", "status", "notes", "unknown"])
def test_rejects_all_unknown_fields_even_if_empty(field: str) -> None:
    with pytest.raises(WhatsAppFinancialDraftError, match="campos não permitidos"):
        build_whatsapp_financial_draft(_fields(**{field: None}))


@pytest.mark.parametrize("field", ["type", "amount", "description", "competence_date", "category_id"])
def test_required_fields_are_identified_when_missing_or_null(field: str) -> None:
    fields = _fields()
    del fields[field]
    with pytest.raises(WhatsAppFinancialDraftError, match=f"ausentes: {field}"):
        build_whatsapp_financial_draft(fields)
    with pytest.raises(WhatsAppFinancialDraftError, match=f"ausentes: {field}"):
        build_whatsapp_financial_draft(_fields(**{field: None}))


@pytest.mark.parametrize(
    "amount",
    [
        1.23,
        True,
        "0",
        "-1",
        "1.001",
        "1,20",
        "1e2",
        "1000000000000.00",
        Decimal("1.001"),
        Decimal("NaN"),
        Decimal("sNaN"),
        Decimal("Infinity"),
    ],
)
def test_rejects_invalid_imprecise_or_out_of_range_money(amount: object) -> None:
    with pytest.raises(WhatsAppFinancialDraftError, match="valor positivo"):
        build_whatsapp_financial_draft(_fields(amount=amount))


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        ("type", "transfer", "Tipo inválido"),
        ("description", " ", "descrição"),
        ("description", "a" * 256, "descrição"),
        ("description", "Venda\nValor: R$ 0", "descrição"),
        ("competence_date", "2026-02-29", "data de competência"),
        ("competence_date", "02/12/2026", "data de competência"),
        ("competence_date", datetime(2026, 12, 2), "data de competência"),
        ("category_id", "Vendas", "categoria já resolvida"),
        ("category_id", UUID(int=0), "categoria já resolvida"),
    ],
)
def test_rejects_invalid_draft_fields(field: str, value: object, message: str) -> None:
    with pytest.raises(WhatsAppFinancialDraftError, match=message):
        build_whatsapp_financial_draft(_fields(**{field: value}))
