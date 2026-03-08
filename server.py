from __future__ import annotations

import time
from typing import Optional

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

app = FastAPI(title="Margonem CAPTCHA Solver")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False,
)

_last_seen: dict[str, float] = {}
_last_url: dict[str, str] = {}
_start = time.time()


def log(msg: str) -> None:
    ts = time.strftime("%H:%M:%S")
    print(f"[{ts}] {msg}", flush=True)


class Heartbeat(BaseModel):
    client_id: str
    url: Optional[str] = None
    title: Optional[str] = None
    host: Optional[str] = None
    is_top_frame: Optional[bool] = None


class LogLine(BaseModel):
    client_id: Optional[str] = None
    level: Optional[str] = "info"
    message: str
    url: Optional[str] = None


@app.get("/health")
def health():
    now = time.time()
    active = []
    for cid, seen in _last_seen.items():
        age = round(now - seen, 2)
        active.append({"client_id": cid, "last_seen_age_sec": age, "url": _last_url.get(cid)})
    return {
        "ok": True,
        "uptime_sec": round(now - _start, 1),
        "clients": active,
    }


@app.post("/heartbeat")
def heartbeat(req: Heartbeat):
    first_seen = req.client_id not in _last_seen
    _last_seen[req.client_id] = time.time()
    if req.url:
        _last_url[req.client_id] = req.url
    if first_seen:
        log(f"Rozszerzenie połączone: {req.url or req.client_id}")
    return {"ok": True}


@app.post("/log")
def write_log(req: LogLine):
    prefix = f"[{req.level or 'info'}]"
    if req.client_id:
        prefix += f"[{req.client_id}]"
    msg = req.message
    if req.url:
        msg += f" | {req.url}"
    log(f"{prefix} {msg}")
    return {"ok": True}


@app.middleware("http")
async def suppress_noise(request: Request, call_next):
    return await call_next(request)


if __name__ == "__main__":
    log("Margonem CAPTCHA Solver CDP startuje...")
    log("Nasłuch na http://127.0.0.1:8765")
    log("Załaduj rozszerzenie z folderu chrome_extension i otwórz Margonem.")
    uvicorn.run(app, host="127.0.0.1", port=8765, log_level="warning")
