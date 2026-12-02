from datetime import UTC
from datetime import datetime
from datetime import timedelta
from decimal import Decimal
import os
from uuid import uuid4

import pytest
from fastapi import HTTPException

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://test:test@localhost:5432/test",
)
os.environ.setdefault("JWT_SECRET_KEY", "x" * 32)

from app.api import deps
from app.models.company import Company
from app.models.company import SubscriptionStatus
from app.models.plan import BillingCycle
from app.models.plan import Plan
from app.models.user import User
from app.models.user import UserRole
from app.services.plan import FIXED_PLANS
from app.services import stripe_billing


def _company() -> Company:
    return Company(
        id=uuid4(),
        name="Empresa de teste",
        subscription_status=SubscriptionStatus.active,
        trial_ends_at=datetime.now(UTC),
        subscription_valid_until=datetime.now(UTC),
        is_platform_company=False,
    )


def _plan(slug: str, feature_codes: list[str]) -> Plan:
    return Plan(
        id=uuid4(),
        name=slug,
        slug=slug,
        billing_cycle=BillingCycle.monthly,
        duration_months=1,
        price=Decimal("10.00"),
        feature_codes=feature_codes,
        ai_daily_limit=0,
        is_active=True,
    )


class CompanyDb:
    def __init__(self, company: Company) -> None:
        self.company = company

    def get(self, model, object_id):
        if model is Company and object_id == self.company.id:
            return self.company
        return None


def test_fixed_plan_catalog_matches_assistant_and_core_entitlements() -> None:
    plans = {item["slug"]: item for item in FIXED_PLANS}

    assert [item["name"] for item in FIXED_PLANS] == ["Básico", "Intermediário", "Avançado", "Pro"]
    assert plans["basic"]["ai_daily_limit"] == 0
    assert "assistant" not in plans["basic"]["feature_codes"]
    assert plans["intermediate"]["ai_daily_limit"] == 2
    assert plans["advanced"]["ai_daily_limit"] == 10
    assert plans["pro"]["ai_daily_limit"] is None
    assert "assistant" in plans["intermediate"]["feature_codes"]
    assert "transactions" in plans["basic"]["feature_codes"]


def test_plan_feature_dependency_allows_included_resource_and_rejects_other_plan(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    company = _company()
    user = User(
        id=uuid4(),
        company_id=company.id,
        name="Admin",
        email="admin@example.com",
        password_hash="hash",
        role=UserRole.company_admin,
        is_active=True,
    )
    db = CompanyDb(company)
    basic = _plan("basic", ["transactions"])
    monkeypatch.setattr(deps, "get_company_plan", lambda _db, _company: basic)
    guard = deps.require_plan_feature("transactions")

    assert guard(current_user=user, db=db) == user

    denied_guard = deps.require_plan_feature("assistant")
    with pytest.raises(HTTPException) as exc_info:
        denied_guard(current_user=user, db=db)

    assert exc_info.value.status_code == 403


def test_active_subscription_can_prepare_a_stripe_downgrade(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    company = _company()
    company.stripe_customer_id = "cus_gestivo"
    company.stripe_subscription_id = "sub_gestivo"
    company.subscription_valid_until = datetime.now(UTC) + timedelta(days=30)

    target_plan = _plan("intermediate", ["transactions", "assistant"])
    target_plan.price = Decimal("21.90")

    class BillingDb:
        def scalar(self, _statement):
            return target_plan

    captured_session: dict = {}

    class FakeStripeClient:
        def __init__(self, _secret_key: str) -> None:
            self.v1 = type("V1", (), {})()
            self.v1.subscriptions = type(
                "Subscriptions",
                (),
                {
                    "retrieve": lambda _self, _subscription_id, options: {
                        "customer": "cus_gestivo",
                        "status": "active",
                        "items": {
                            "data": [{"id": "si_gestivo", "price": "price_advanced", "quantity": 1}]
                        },
                    }
                },
            )()
            self.v1.prices = type(
                "Prices",
                (),
                {
                    "retrieve": lambda _self, _price_id, options: {
                        "active": True,
                        "currency": "brl",
                        "recurring": {"interval": "month", "interval_count": 1},
                        "unit_amount": 2190,
                    }
                },
            )()
            self.v1.billing_portal = type("BillingPortal", (), {})()
            self.v1.billing_portal.sessions = type(
                "PortalSessions",
                (),
                {
                    "create": lambda _self, params, options: (
                        captured_session.update(params)
                        or {"url": "https://billing.stripe.test/session"}
                    )
                },
            )()

    price_ids = {
        "basic": "price_basic",
        "intermediate": "price_intermediate",
        "advanced": "price_advanced",
        "pro": "price_pro",
    }
    monkeypatch.setattr(stripe_billing, "_configured_api_key", lambda: "sk_test_local")
    monkeypatch.setattr(stripe_billing, "StripeClient", FakeStripeClient)
    monkeypatch.setattr(
        type(stripe_billing.settings),
        "stripe_price_id_for_plan",
        lambda _settings, slug: price_ids[slug],
    )

    url = stripe_billing.create_subscription_change_session(
        BillingDb(), company, "intermediate"
    )

    assert url == "https://billing.stripe.test/session"
    assert captured_session["flow_data"]["subscription_update_confirm"]["items"] == [
        {"id": "si_gestivo", "quantity": 1, "price": "price_intermediate"}
    ]
