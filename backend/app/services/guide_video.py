import json
from pathlib import Path
import re

from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account
from requests import RequestException

from app.core.config import settings


MAX_VIDEO_BYTES = 4_000_000
DRIVE_ID = re.compile(r"[A-Za-z0-9_-]{15,150}", re.ASCII)


class GuideVideoUnavailable(Exception):
    pass


def _validate_mp4(data: bytes) -> bytes:
    if not 12 <= len(data) <= MAX_VIDEO_BYTES or data[4:8] != b"ftyp":
        raise GuideVideoUnavailable()
    return data


def _read_local(lesson_number: int) -> bytes:
    with (Path(settings.guide_video_local_dir) / f"{lesson_number:02d}.mp4").open("rb") as file:
        return _validate_mp4(file.read(MAX_VIDEO_BYTES + 1))


def _read_private_drive(lesson_number: int) -> bytes:
    file_ids = json.loads(settings.guide_video_drive_ids_json or "{}")
    if not isinstance(file_ids, dict):
        raise GuideVideoUnavailable()
    file_id = file_ids.get(str(lesson_number))
    if not isinstance(file_id, str) or not DRIVE_ID.fullmatch(file_id):
        raise GuideVideoUnavailable()
    info = json.loads(settings.guide_video_google_credentials_json or "{}")
    if not isinstance(info, dict) or info.get("type") != "service_account":
        raise GuideVideoUnavailable()
    credentials = service_account.Credentials.from_service_account_info(
        info, scopes=["https://www.googleapis.com/auth/drive.readonly"]
    )
    with AuthorizedSession(credentials, max_refresh_attempts=1, refresh_timeout=8) as session:
        with session.get(
            f"https://www.googleapis.com/drive/v3/files/{file_id}",
            params={"alt": "media", "supportsAllDrives": "true"},
            timeout=(4, 12),
            allow_redirects=False,
            stream=True,
        ) as response:
            if response.status_code != 200:
                raise GuideVideoUnavailable()
            if response.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() not in {"video/mp4", "application/octet-stream"}:
                raise GuideVideoUnavailable()
            data = bytearray()
            for chunk in response.iter_content(chunk_size=64 * 1024):
                data.extend(chunk)
                if len(data) > MAX_VIDEO_BYTES:
                    raise GuideVideoUnavailable()
            return _validate_mp4(bytes(data))


def read_guide_video(lesson_number: int) -> bytes:
    if not 1 <= lesson_number <= 11:
        raise GuideVideoUnavailable()
    try:
        if settings.app_env == "local" and settings.guide_video_local_dir:
            return _read_local(lesson_number)
        return _read_private_drive(lesson_number)
    except (OSError, ValueError, TypeError, GoogleAuthError, RequestException):
        raise GuideVideoUnavailable() from None
