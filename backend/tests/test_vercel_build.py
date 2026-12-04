from collections.abc import Callable
from unittest.mock import Mock

import pytest
from sqlalchemy.engine import make_url

from app.scripts import vercel_build


@pytest.fixture
def production_env(monkeypatch: pytest.MonkeyPatch) -> Callable[[], None]:
    def set_environment() -> None:
        for name, value in {
            "VERCEL_ENV": "production",
            "APP_ENV": "production",
            "APP_DEBUG": "false",
            "DATABASE_URL": "postgresql://test:fake@database.example.test/gestivo?sslmode=verify-full",
            "JWT_SECRET_KEY": "j" * 32,
            "CRON_SECRET": "c" * 32,
            "BACKEND_CORS_ORIGINS": "https://gestivo.example.test",
            "FRONTEND_URL": "https://gestivo.example.test",
            "STRIPE_SECRET_KEY": "sk_live_fake-for-tests",
            "STRIPE_WEBHOOK_SECRET": "whsec_fake-for-tests",
            **{key: "price_fake-for-tests" for key in vercel_build.PRICE_VARIABLES},
        }.items():
            monkeypatch.setenv(name, value)
        monkeypatch.delenv("MIGRATION_DATABASE_URL", raising=False)
        monkeypatch.setattr(vercel_build.socket, "getaddrinfo", Mock(return_value=[
            (None, None, None, None, ("192.0.2.8", 5432))
        ]))
    return set_environment


def test_production_migrates_using_only_build_environment(
    monkeypatch: pytest.MonkeyPatch,
    production_env: Callable[[], None],
) -> None:
    production_env()
    run = Mock()
    monkeypatch.setattr(vercel_build.subprocess, "run", run)

    vercel_build.main()

    assert run.call_count == 2
    assert run.call_args_list[0].args[0][2:] == ["alembic", "upgrade", "head"]
    assert run.call_args_list[1].args[0][2:] == ["app.scripts.check_alembic_head"]
    for call in run.call_args_list:
        assert call.kwargs["check"] is True
        child = call.kwargs["env"]
        url = make_url(child["DATABASE_URL"])
        assert url.host == "database.example.test"
        assert url.query["hostaddr"] == "192.0.2.8"
        assert url.query["sslmode"] == "verify-full"
    assert "hostaddr" not in vercel_build.os.environ["DATABASE_URL"]


@pytest.mark.parametrize("invalid", ["JWT_SECRET_KEY", "CRON_SECRET", "STRIPE_SECRET_KEY"])
def test_validation_fails_before_dns_or_migration(
    monkeypatch: pytest.MonkeyPatch,
    production_env: Callable[[], None],
    invalid: str,
) -> None:
    production_env()
    monkeypatch.delenv(invalid)
    run = Mock()
    monkeypatch.setattr(vercel_build.subprocess, "run", run)

    with pytest.raises(RuntimeError, match=invalid):
        vercel_build.main()

    run.assert_not_called()
    vercel_build.socket.getaddrinfo.assert_not_called()


def test_preview_never_runs_migrations(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VERCEL_ENV", "preview")
    monkeypatch.delenv("GESTIVO_EXPECT_PRODUCTION", raising=False)
    run = Mock()
    monkeypatch.setattr(vercel_build.subprocess, "run", run)

    vercel_build.main()

    run.assert_not_called()


def test_prod_workflow_cannot_silently_skip_validation(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GESTIVO_EXPECT_PRODUCTION", "1")
    monkeypatch.delenv("VERCEL_ENV", raising=False)
    run = Mock()
    monkeypatch.setattr(vercel_build.subprocess, "run", run)

    with pytest.raises(RuntimeError, match="VERCEL_ENV"):
        vercel_build.main()

    run.assert_not_called()
