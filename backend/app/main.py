import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.api.v1.api import api_router
from app.middleware.rate_limit import RateLimitMiddleware

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Berkas unggahan mode filesystem dilayani di `/uploads/...` (lihat
# app/core/file_upload.py). Tanpa mount ini URL `/uploads/...` yang dikembalikan
# save_upload_file berujung 404. Saat Supabase aktif, URL-nya absolut ke
# Supabase, jadi mount hanya relevan untuk fallback lokal/testing.
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


class CachedStaticFiles(StaticFiles):
    """StaticFiles dengan cache jangka panjang untuk file bernama unik."""

    def file_response(self, full_path, stat_result, scope, status_code=200):
        response = super().file_response(full_path, stat_result, scope, status_code)
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        return response


app.mount("/uploads", CachedStaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Rate limit dipasang sebelum CORS: middleware terakhir yang ditambah = terluar,
# jadi CORS harus paling akhir supaya header tetap menempel pada respons 429.
app.add_middleware(RateLimitMiddleware)

# Kompresi respons JSON besar (mis. daftar 1200 ruang publik) agar transfer
# lebih ringan. Minimum 1 KB supaya respons kecil tidak kena overhead.
if settings.ENABLE_GZIP:
    app.add_middleware(GZipMiddleware, minimum_size=1024)

# Set all CORS enabled origins
_origins = [
    settings.FRONTEND_PUBLIC_URL,
    settings.FRONTEND_ADMIN_URL,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    import logging
    from fastapi.responses import JSONResponse
    logging.exception("Unhandled error pada %s %s: %s", request.method, request.url, exc)
    response = JSONResponse(
        status_code=500,
        content={"detail": f"Terjadi kesalahan di server: {str(exc)}"},
    )
    origin = request.headers.get("origin")
    if origin:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
    return response


@app.get("/health")
def health_check():
    return {"status": "ok", "message": "API is running"}

app.include_router(api_router, prefix=settings.API_V1_STR)

