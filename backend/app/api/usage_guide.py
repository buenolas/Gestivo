from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response

from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.services.guide_video import GuideVideoUnavailable, read_guide_video


router = APIRouter(prefix="/usage-guide", tags=["usage-guide"])


@router.get("/videos/{lesson_number}")
def get_guide_video(
    lesson_number: int, current_user: User = Depends(get_current_user)
) -> Response:
    if (
        current_user.role == UserRole.platform_admin
        or current_user.company_id is None
        or current_user.email_verified_at is None
        or current_user.must_change_password
    ):
        raise HTTPException(status_code=403, detail="Entre com uma conta de empresa verificada.")

    if not 1 <= lesson_number <= 11:
        raise HTTPException(status_code=404, detail="Aula não encontrada.")

    try:
        video = read_guide_video(lesson_number)
    except GuideVideoUnavailable:
        raise HTTPException(status_code=503, detail="Vídeo indisponível no momento.") from None

    return Response(
        content=video,
        media_type="video/mp4",
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )
