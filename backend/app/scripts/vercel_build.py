"""Apply and verify database migrations during production Vercel builds."""

import os
import socket
import subprocess
import sys
from collections.abc import Mapping

from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

from app.db.migration_url import get_migration_database_url

PRICE_VARIABLES = (
    "STRIPE_PRICE_ID_BASIC",
    "STRIPE_PRICE_ID_INTERMEDIATE",
    "STRIPE_PRICE_ID_ADVANCED",
    "STRIPE_PRICE_ID_PRO",
)
REQUIRED_PRODUCTION_VARIABLES = (
    "APP_ENV",
    "APP_DEBUG",
    "DATABASE_URL",
    "JWT_SECRET_KEY",
    "CRON_SECRET",
    "BACKEND_CORS_ORIGINS",
    "FRONTEND_URL",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    *PRICE_VARIABLES,
)

PRODUCTION_DEFAULTS = {
    "ACCESS_TOKEN_EXPIRE_MINUTES": "60",
    "EMAIL_DELIVERY_MODE": "mock",
    "EMAIL_VERIFICATION_TOKEN_EXPIRE_MINUTES": "60",
    "PASSWORD_RESET_CODE_EXPIRE_MINUTES": "15",
    "PASSWORD_RESET_RESEND_INTERVAL_SECONDS": "60",
}


def main() -> None:
    if os.environ.get("VERCEL_ENV") != "production":
        if os.environ.get("GESTIVO_EXPECT_PRODUCTION") == "1":
            raise RuntimeError("The API production pipeline requires VERCEL_ENV=production.")
        print("Skipping production database migrations for this Vercel deployment.")
        return

    _validate_production_environment(os.environ)
    migration_env = os.environ.copy()
    for key, value in PRODUCTION_DEFAULTS.items():
        if not migration_env.get(key):
            migration_env[key] = value

    # The production URL resolver prioritises DATABASE_URL. Change it only
    # for these subprocesses so Alembic uses the resolved IPv4 connection.
    migration_env["DATABASE_URL"] = _ipv4_migration_url()
    for command in (
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        [sys.executable, "-m", "app.scripts.check_alembic_head"],
    ):
        subprocess.run(command, check=True, env=migration_env)


def _validate_production_environment(env: Mapping[str, str]) -> None:
    def value(name: str) -> str:
        return env.get(name, "").strip()

    missing = [name for name in REQUIRED_PRODUCTION_VARIABLES if not value(name)]
    if missing:
        raise RuntimeError("Missing production variables: " + ", ".join(missing))
    cors_origins = {origin.strip() for origin in value("BACKEND_CORS_ORIGINS").split(",")}
    for name, valid in (
        ("APP_ENV", value("APP_ENV").lower() == "production"),
        ("APP_DEBUG", value("APP_DEBUG").lower() in {"false", "0", "no"}),
        ("JWT_SECRET_KEY", len(value("JWT_SECRET_KEY")) >= 32),
        ("CRON_SECRET", len(value("CRON_SECRET")) >= 32),
        ("BACKEND_CORS_ORIGINS", "*" not in cors_origins),
        ("STRIPE_SECRET_KEY", value("STRIPE_SECRET_KEY").startswith(("sk_live_", "rk_live_"))),
        ("STRIPE_WEBHOOK_SECRET", value("STRIPE_WEBHOOK_SECRET").startswith("whsec_")),
        *((name, value(name).startswith("price_")) for name in PRICE_VARIABLES),
    ):
        if not valid:
            raise RuntimeError(f"Invalid production variable: {name}")


def _ipv4_migration_url() -> str:
    try:
        url = make_url(get_migration_database_url())
    except ArgumentError:
        raise RuntimeError("Invalid production variable: DATABASE_URL") from None
    if not url.host:
        raise RuntimeError("A database hostname is required for production migrations.")

    try:
        addresses = socket.getaddrinfo(
            url.host,
            url.port or 5432,
            family=socket.AF_INET,
            type=socket.SOCK_STREAM,
        )
    except socket.gaierror as exc:
        raise RuntimeError(
            "Could not resolve an IPv4 address for the production database."
        ) from exc

    if not addresses:
        raise RuntimeError(
            "Could not resolve an IPv4 address for the production database."
        )

    ipv4_address = addresses[0][4][0]
    query = dict(url.query)
    query["hostaddr"] = ipv4_address

    # Keep the hostname in the URL for TLS verification while fixing the
    # network address selected for libpq in environments without IPv6 egress.
    print("Configured production database migrations to connect over IPv4.")
    return url.set(query=query).render_as_string(hide_password=False)


if __name__ == "__main__":
    main()
