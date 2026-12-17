"""Pure dictionary rules: no Django or Mongo imports, so they test without a database."""

from __future__ import annotations

import re
from datetime import datetime, timedelta

DIAS_NO_ENCONTRADA = 7
MAX_SIGNIFICADOS = 3
MAX_DEFINICIONES = 3
MAX_SINONIMOS = 5

# Letters, apostrophes and hyphens only: blocks paths, spaces and accents before any outbound call
_PATRON = re.compile(r"^[a-z][a-z'-]{0,39}$")


def limpiar_palabra(texto: str) -> str | None:
    palabra = texto.strip().lower()
    return palabra if _PATRON.fullmatch(palabra) else None


def _elegir_audio(raw: list[dict]) -> dict | None:
    fonetica = [f for e in raw for f in e.get("phonetics", []) if f.get("audio")]
    us = next((f for f in fonetica if f["audio"].endswith("-us.mp3")), None)
    return us or (fonetica[0] if fonetica else None)


def _fonetica(raw: list[dict]) -> str | None:
    primera = raw[0] if raw else {}
    if primera.get("phonetic"):
        return primera["phonetic"]
    return next((f["text"] for e in raw for f in e.get("phonetics", []) if f.get("text")), None)


def normalizar(raw: list[dict]) -> dict:
    significados_raw = [m for e in raw for m in e.get("meanings", [])][:MAX_SIGNIFICADOS]

    sinonimos: list[str] = []
    for m in significados_raw:
        candidatos = list(m.get("synonyms", []))
        for d in m.get("definitions", []):
            candidatos.extend(d.get("synonyms", []))
        for s in candidatos:
            if s not in sinonimos:
                sinonimos.append(s)

    audio = _elegir_audio(raw)
    return {
        "palabra": raw[0]["word"] if raw else "",
        "fonetica": _fonetica(raw),
        "audio": audio["audio"] if audio else None,
        "audioLicencia": audio.get("license") if audio else None,
        "significados": [
            {
                "categoria": m.get("partOfSpeech", ""),
                "definiciones": [
                    {"definicion": d.get("definition", ""), "ejemplo": d.get("example")}
                    for d in m.get("definitions", [])[:MAX_DEFINICIONES]
                ],
            }
            for m in significados_raw
        ],
        "sinonimos": sinonimos[:MAX_SINONIMOS],
    }


def decidir_cache(encontrada: bool | None, actualizada: datetime | None, ahora: datetime) -> str:
    if encontrada is None:
        return "consultar"
    if encontrada:
        return "encontrada"
    if actualizada is not None and ahora - actualizada < timedelta(days=DIAS_NO_ENCONTRADA):
        return "no_encontrada"
    return "consultar"
