"""
Reglas de los hábitos diarios de Shellingo (puras: sin base de datos).

- Cada usuario tiene de 1 a MAX_HABITOS hábitos y los puede editar.
- Los hábitos 'manual' se marcan a mano; el hábito 'lecciones' (como mucho
  uno) se cumple solo al completar `meta` lecciones en el día.
- La racha avanza el día en que TODOS los hábitos están hechos.
"""
import uuid
from datetime import date, timedelta

MANUAL = 'manual'
LECCIONES = 'lecciones'
MAX_HABITOS = 6
MAX_TITULO = 60
MAX_DETALLE = 80
MAX_META = 10
DIAS_GUARDADOS = 14

HABITOS_INICIALES = (
    {'titulo': 'Learn 5 new words', 'detalle': 'Flashcards or a word list', 'tipo': MANUAL, 'metaLecciones': 0},
    {'titulo': 'Finish 1 lesson', 'detalle': '', 'tipo': LECCIONES, 'metaLecciones': 1},
    {'titulo': 'Listen for 10 minutes', 'detalle': 'Podcast, song or video', 'tipo': MANUAL, 'metaLecciones': 0},
    {'titulo': 'Say 3 sentences out loud', 'detalle': 'Your snail is listening', 'tipo': MANUAL, 'metaLecciones': 0},
)


def nuevo_id() -> str:
    return uuid.uuid4().hex[:10]


def habito_hecho(habito, completados: dict, lecciones: int) -> bool:
    """`habito` necesita .id, .tipo y .metaLecciones; `completados` mapea id -> hora."""
    if habito.tipo == LECCIONES:
        return lecciones >= habito.metaLecciones
    return habito.id in completados


def todos_hechos(habitos, completados: dict, lecciones: int) -> bool:
    return bool(habitos) and all(habito_hecho(h, completados, lecciones) for h in habitos)


def validar_habitos(datos, ids_actuales) -> list[dict]:
    """
    Valida la lista enviada por el usuario al editar sus hábitos.

    Conserva los ids que ya existían y crea ids nuevos para el resto.
    Lanza ValueError con un mensaje para el usuario si algo no es válido.
    """
    if not isinstance(datos, list) or not 1 <= len(datos) <= MAX_HABITOS:
        raise ValueError(f'You need between 1 and {MAX_HABITOS} habits.')

    limpios = []
    for item in datos:
        if not isinstance(item, dict):
            raise ValueError('Each habit must be an object.')
        titulo = str(item.get('titulo') or '').strip()
        detalle = str(item.get('detalle') or '').strip()
        tipo = item.get('tipo', MANUAL)
        if not titulo:
            raise ValueError('Every habit needs a name.')
        if len(titulo) > MAX_TITULO:
            raise ValueError(f'Habit names can be at most {MAX_TITULO} characters.')
        if len(detalle) > MAX_DETALLE:
            raise ValueError(f'Habit details can be at most {MAX_DETALLE} characters.')
        if tipo not in (MANUAL, LECCIONES):
            raise ValueError('Unknown habit type.')

        meta = 0
        if tipo == LECCIONES:
            try:
                meta = int(item.get('meta', 1))
            except (TypeError, ValueError):
                raise ValueError('Lesson goal must be a number.')
            if not 1 <= meta <= MAX_META:
                raise ValueError(f'Lesson goal must be between 1 and {MAX_META}.')

        habito_id = item.get('id')
        if habito_id not in ids_actuales or any(h['id'] == habito_id for h in limpios):
            habito_id = nuevo_id()
        limpios.append({'id': habito_id, 'titulo': titulo, 'detalle': detalle, 'tipo': tipo, 'metaLecciones': meta})

    if sum(1 for h in limpios if h['tipo'] == LECCIONES) > 1:
        raise ValueError('Only one lesson habit is allowed.')
    return limpios


def dias_cubiertos(ultima: date, hoy: date) -> list[date]:
    """Días sin aprender entre la última actividad y hoy (los que cubre un congelador)."""
    return [ultima + timedelta(days=i) for i in range(1, (hoy - ultima).days)]


def semana(hoy: date, dias_racha, dias_congelados) -> list[dict]:
    """Los últimos 7 días (el último es hoy) con su estado para la tira semanal."""
    racha, congelados = set(dias_racha), set(dias_congelados)
    resultado = []
    for i in range(6, -1, -1):
        dia = hoy - timedelta(days=i)
        if dia in racha:
            estado = 'hecho'
        elif dia in congelados:
            estado = 'congelado'
        elif dia == hoy:
            estado = 'hoy'
        else:
            estado = 'perdido'
        resultado.append({'fecha': dia.isoformat(), 'estado': estado})
    return resultado
