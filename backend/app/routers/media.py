from fastapi import APIRouter

router = APIRouter(prefix="/media", tags=["media"])


@router.post("/presign")
async def presign_upload(filename: str):
    return {"upload_url": f"/local-media/{filename}", "public_url": f"/local-media/{filename}", "provider": "local-stub"}
