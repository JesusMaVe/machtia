"""Word lookup: Mongo cache first, Free Dictionary API on a miss."""
from __future__ import annotations

from datetime import datetime, timezone

import requests

from .models import EntradaDiccionario
from .reglas import decidir_cache, normalizar

API_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/{palabra}'
TIMEOUT_SEGUNDOS = 5


class ServicioNoDisponible(Exception):
    """The outside dictionary could not answer (down, slow or unexpected reply)."""


def consultar_api(palabra: str) -> list[dict] | None:
    try:
        r = requests.get(API_URL.format(palabra=palabra), timeout=TIMEOUT_SEGUNDOS)
    except requests.RequestException as e:
        raise ServicioNoDisponible() from e
    if r.status_code == 404:
        return None
    if r.status_code != 200:
        raise ServicioNoDisponible()
    try:
        datos = r.json()
    except ValueError as e:
        raise ServicioNoDisponible() from e
    if not isinstance(datos, list) or not datos:
        raise ServicioNoDisponible()
    return datos


def _utc(fecha: datetime | None) -> datetime | None:
    # Mongo hands back naive datetimes that are already UTC
    if fecha is not None and fecha.tzinfo is None:
        return fecha.replace(tzinfo=timezone.utc)
    return fecha


def buscar(palabra: str, ahora: datetime | None = None) -> dict | None:
    """Expects a word already cleaned by reglas.limpiar_palabra."""
    ahora = ahora or datetime.now(timezone.utc)
    consulta = EntradaDiccionario.objects(palabra=palabra)
    entrada = consulta.first()
    decision = decidir_cache(
        entrada.encontrada if entrada else None,
        _utc(entrada.actualizada) if entrada else None,
        ahora,
    )
    if decision == 'encontrada':
        return entrada.datos
    if decision == 'no_encontrada':
        return None

    raw = consultar_api(palabra)
    card = normalizar(raw) if raw is not None else None
    # Upsert: two learners missing the same word at once must not hit the unique index
    consulta.update_one(
        upsert=True,
        set__encontrada=card is not None,
        set__datos=card or {},
        set__actualizada=ahora,
    )
    return card
