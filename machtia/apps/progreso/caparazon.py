"""
Reglas del caparazón de Shellingo (puras: sin base de datos).

- Cada día que el usuario aprende, su racha y su caparazón crecen un día.
- Cada 7 días seguidos de racha gana un congelador.
- Si falta días, cada congelador cubre uno de esos días y la racha sigue.
- Si los congeladores no alcanzan, se gastan, la racha vuelve a empezar y el
  caparazón baja uno (al inicio del caparazón anterior).
- Las decoraciones del terrario se desbloquean para siempre según la racha
  más larga alcanzada.
"""
from dataclasses import dataclass, replace

# (caparazón, día de crecimiento en que se consigue), en orden
CAPARAZONES = (
    ("classic", 0),
    ("air", 7),
    ("ice", 21),
    ("fire", 50),
    ("galactic", 100),
)

DIAS_POR_CONGELADOR = 7

# (decoración, racha máxima necesaria), en orden
DECORACIONES = (
    ("lantern", 3),
    ("crystal", 14),
    ("cottage", 30),
    ("arch", 75),
)


@dataclass(frozen=True)
class EstadoCaparazon:
    racha: int = 0
    dias_caparazon: int = 0
    congeladores: int = 0


def _indice_caparazon(dias_caparazon: int) -> int:
    return max(i for i, (_, desde) in enumerate(CAPARAZONES) if dias_caparazon >= desde)


def racha_sigue_viva(dias_perdidos: int, congeladores: int) -> bool:
    """La racha sobrevive si hay un congelador para cada día perdido."""
    return dias_perdidos <= congeladores


def registrar_dia(estado: EstadoCaparazon, dias_perdidos: int) -> tuple[EstadoCaparazon, dict]:
    """
    Aplica un día de aprendizaje.

    Args:
        estado: estado antes de hoy
        dias_perdidos: días completos sin aprender entre la última actividad y hoy

    Returns:
        (nuevo estado, info del cambio)
    """
    dias_perdidos = max(0, dias_perdidos)
    info = {'rachaRota': False, 'congeladoresUsados': 0, 'caparazonPerdido': None, 'congeladorGanado': False}

    if racha_sigue_viva(dias_perdidos, estado.congeladores):
        info['congeladoresUsados'] = dias_perdidos
        nuevo = replace(
            estado,
            racha=estado.racha + 1,
            dias_caparazon=estado.dias_caparazon + 1,
            congeladores=estado.congeladores - dias_perdidos,
        )
    else:
        # Se rompió la racha: el caparazón baja uno y hoy cuenta como día 1
        indice = _indice_caparazon(estado.dias_caparazon)
        anterior = CAPARAZONES[max(0, indice - 1)]
        info['rachaRota'] = True
        info['congeladoresUsados'] = estado.congeladores
        info['caparazonPerdido'] = CAPARAZONES[indice][0] if indice > 0 else None
        nuevo = EstadoCaparazon(racha=1, dias_caparazon=anterior[1] + 1, congeladores=0)

    if nuevo.racha % DIAS_POR_CONGELADOR == 0:
        nuevo = replace(nuevo, congeladores=nuevo.congeladores + 1)
        info['congeladorGanado'] = True

    return nuevo, info


def estado_al_dia(estado: EstadoCaparazon, dias_perdidos: int) -> EstadoCaparazon:
    """
    Lo que el usuario ve hoy, antes de aprender: si la racha ya se rompió,
    el caparazón ya bajó (se guarda la próxima vez que aprenda).
    """
    if racha_sigue_viva(max(0, dias_perdidos), estado.congeladores):
        return estado
    indice = _indice_caparazon(estado.dias_caparazon)
    return EstadoCaparazon(racha=0, dias_caparazon=CAPARAZONES[max(0, indice - 1)][1], congeladores=0)


def resumen_caparazon(dias_caparazon: int) -> dict:
    """Caparazón actual y avance (0..1) hacia el siguiente."""
    indice = _indice_caparazon(dias_caparazon)
    actual, desde = CAPARAZONES[indice]
    if indice + 1 == len(CAPARAZONES):
        return {'actual': actual, 'siguiente': None, 'diasParaSiguiente': None, 'progreso': 1.0}
    siguiente, hasta = CAPARAZONES[indice + 1]
    return {
        'actual': actual,
        'siguiente': siguiente,
        'diasParaSiguiente': hasta - dias_caparazon,
        'progreso': (dias_caparazon - desde) / (hasta - desde),
    }


def decoraciones(racha_maxima: int) -> list[dict]:
    return [
        {'id': decoracion, 'desdeDia': dia, 'desbloqueada': racha_maxima >= dia}
        for decoracion, dia in DECORACIONES
    ]
