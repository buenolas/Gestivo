"""Prepare a financial proposal from structured input without performing I/O."""

import re
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from decimal import Context
from decimal import Decimal
from decimal import localcontext
from typing import Literal
from uuid import UUID

DraftType = Literal["income", "expense"]

_FIELDS = ("type", "amount", "description", "competence_date", "category_id")
_CENT = Decimal("0.01")
_MAX_AMOUNT = Decimal("999999999999.99")  # Matches Numeric(14, 2).
_AMOUNT_TEXT = re.compile(r"[0-9]{1,12}(?:\.[0-9]{1,2})?")
_DATE_TEXT = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
_BRL_SEPARATORS = str.maketrans(",.", ".,")


class WhatsAppFinancialDraftError(ValueError):
    """The extracted fields cannot form a financial proposal."""


@dataclass(frozen=True, slots=True)
class WhatsAppFinancialDraft:
    type: DraftType
    amount: Decimal
    description: str
    competence_date: date
    category_id: UUID

    def summary_pt_br(self) -> str:
        label = "Receita" if self.type == "income" else "Despesa"
        amount = format(self.amount, ",.2f").translate(_BRL_SEPARATORS)
        day = self.competence_date
        return (
            f"Proposta de lançamento: {label}\n"
            f"Valor: R$ {amount}\n"
            f"Descrição: {self.description}\n"
            f"Data de competência: {day.day:02d}/{day.month:02d}/{day.year:04d}\n"
            f"Categoria (ID): {self.category_id}\n"
            "Nenhum lançamento foi gravado."
        )


def build_whatsapp_financial_draft(fields: Mapping[str, object]) -> WhatsAppFinancialDraft:
    """Build a proposal; the caller must resolve the category in trusted company scope.

    This service only validates the category identifier's shape. It does not look
    up ownership, accept a company from the extracted fields, or record anything.
    """
    if not isinstance(fields, Mapping):
        raise WhatsAppFinancialDraftError("Informe os campos extraídos em um objeto.")
    if fields.keys() - _FIELDS:
        raise WhatsAppFinancialDraftError("A proposta contém campos não permitidos.")

    missing = [field for field in _FIELDS if field not in fields or fields[field] is None]
    if missing:
        raise WhatsAppFinancialDraftError(f"Campos obrigatórios ausentes: {', '.join(missing)}.")

    transaction_type = fields["type"]
    if not isinstance(transaction_type, str) or transaction_type not in ("income", "expense"):
        raise WhatsAppFinancialDraftError("Tipo inválido: informe income (receita) ou expense (despesa).")
    draft_type: DraftType = "income" if transaction_type == "income" else "expense"

    raw_description = fields["description"]
    if not isinstance(raw_description, str):
        raise WhatsAppFinancialDraftError("Informe uma descrição de 2 a 255 caracteres em uma linha.")
    description = raw_description.strip()
    if not 2 <= len(description) <= 255 or not description.isprintable():
        raise WhatsAppFinancialDraftError("Informe uma descrição de 2 a 255 caracteres em uma linha.")

    return WhatsAppFinancialDraft(
        type=draft_type,
        amount=_parse_amount(fields["amount"]),
        description=description,
        competence_date=_parse_date(fields["competence_date"]),
        category_id=_parse_category_id(fields["category_id"]),
    )


def _parse_amount(value: object) -> Decimal:
    error = "Informe um valor positivo, com até 12 dígitos inteiros e 2 casas decimais."
    if isinstance(value, Decimal):
        amount = value
    elif isinstance(value, str) and _AMOUNT_TEXT.fullmatch(value):
        amount = Decimal(value)
    else:
        raise WhatsAppFinancialDraftError(error)
    if (
        not amount.is_finite()
        or not 0 < amount <= _MAX_AMOUNT
        or amount.as_tuple().exponent < -2
    ):
        raise WhatsAppFinancialDraftError(error)
    with localcontext(Context(prec=14)):
        return amount.quantize(_CENT)


def _parse_date(value: object) -> date:
    if type(value) is date:
        return value
    if isinstance(value, str) and _DATE_TEXT.fullmatch(value):
        try:
            return date.fromisoformat(value)
        except ValueError:
            pass
    raise WhatsAppFinancialDraftError("Informe uma data de competência válida no formato AAAA-MM-DD.")


def _parse_category_id(value: object) -> UUID:
    if isinstance(value, UUID) and value.int:
        return value
    if isinstance(value, str) and len(value) == 36:
        try:
            identifier = UUID(value)
        except ValueError:
            pass
        else:
            if identifier.int and str(identifier) == value.lower():
                return identifier
    raise WhatsAppFinancialDraftError("Informe o identificador de uma categoria já resolvida.")
