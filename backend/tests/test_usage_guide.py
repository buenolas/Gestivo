from datetime import UTC, datetime
import os
from uuid import uuid4

from fastapi import HTTPException
import pytest

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://test:test@localhost:5432/test")
os.environ.setdefault("JWT_SECRET_KEY", "x" * 32)

from app.api.deps import get_current_user
from app.api.usage_guide import get_guide_video, router
from app.core.config import settings
from app.models.user import User, UserRole
from app.services.guide_video import MAX_VIDEO_BYTES, GuideVideoUnavailable, read_guide_video


def fake_user(role=UserRole.user, verified=True, must_change=False):
    return User(id=uuid4(), company_id=uuid4(), role=role, is_active=True,
                email_verified_at=datetime.now(UTC) if verified else None,
                must_change_password=must_change)


@pytest.fixture
def guide(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "app_env", "local")
    monkeypatch.setattr(settings, "guide_video_local_dir", str(tmp_path))
    content = b"\x00\x00\x00\x18ftypmp42fixture"
    (tmp_path / "01.mp4").write_bytes(content)
    return content


def test_guide_route_uses_normal_authentication_dependency():
    route = next(r for r in router.routes if r.path == "/usage-guide/videos/{lesson_number}")
    assert any(dependency.call is get_current_user for dependency in route.dependant.dependencies)


@pytest.mark.parametrize("user", [
    fake_user(role=UserRole.platform_admin), fake_user(verified=False), fake_user(must_change=True)
])
def test_guide_denies_account_without_company_access(guide, user):
    with pytest.raises(HTTPException) as exc:
        get_guide_video(1, user)
    assert exc.value.status_code == 403


def test_verified_member_can_watch_without_billing_guard(guide):
    response = get_guide_video(1, fake_user())
    assert response.status_code == 200
    assert response.body == guide
    assert response.headers["content-type"] == "video/mp4"
    assert response.headers["cache-control"] == "private, no-store"


@pytest.mark.parametrize(("lesson", "status"), [(2, 503), (0, 404), (12, 404)])
def test_missing_or_unknown_video(guide, lesson, status):
    with pytest.raises(HTTPException) as exc:
        get_guide_video(lesson, fake_user())
    assert exc.value.status_code == status


def test_rejects_non_mp4_and_large_source(guide, tmp_path):
    path = tmp_path / "02.mp4"
    path.write_bytes(b"<html>not a video</html>")
    with pytest.raises(GuideVideoUnavailable):
        read_guide_video(2)
    path.write_bytes(b"\x00\x00\x00\x18ftypmp42" + bytes(MAX_VIDEO_BYTES))
    with pytest.raises(GuideVideoUnavailable):
        read_guide_video(2)
