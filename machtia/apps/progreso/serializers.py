"""
Serializadores para el módulo de progreso.
Mapean los datos del backend a formato esperado por el frontend TypeScript.
"""
from datetime import datetime, timedelta

from .caparazon import decoraciones, estado_al_dia, racha_sigue_viva, resumen_caparazon
from .habitos import habito_hecho, semana


def serializar_racha_frontend(racha) -> dict:
    """
    Serializa la racha y el caparazón al formato esperado por el frontend.

    Frontend espera:
    {
      diasActuales: number;
      diasMaximos: number;
      estado: 'nueva' | 'activa' | 'en_riesgo' | 'perdida';
      ultimaActividad: string;
      proximaExpiracion?: string;
      congeladores: number;
      caparazon: { actual, siguiente, diasParaSiguiente, progreso, diasCrecimiento };
      decoraciones: { id, desdeDia, desbloqueada }[];
    }
    """
    hoy = datetime.utcnow().date()
    estado_guardado = racha.estado_caparazon()
    estado = 'nueva'
    proxima_expiracion = None

    if racha.ultimaActividad:
        ultima = racha.ultimaActividad.date()
        if not racha_sigue_viva(racha.dias_perdidos(hoy), estado_guardado.congeladores):
            estado = 'perdida'
        else:
            estado = 'activa' if ultima == hoy else 'en_riesgo'
            # Cada congelador alarga un día el plazo para volver a aprender
            proxima_expiracion = (
                ultima + timedelta(days=2 + estado_guardado.congeladores)
            ).strftime('%Y-%m-%d')

    # Si la racha ya se rompió, se muestra el caparazón que le queda
    visible = estado_al_dia(estado_guardado, racha.dias_perdidos(hoy))

    return {
        'diasActuales': visible.racha,
        'diasMaximos': racha.rachaMaxima,
        'estado': estado,
        'ultimaActividad': racha.ultimaActividad.strftime('%Y-%m-%dT%H:%M:%S.000Z') if racha.ultimaActividad else None,
        'proximaExpiracion': proxima_expiracion,
        'congeladores': visible.congeladores,
        'caparazon': {**resumen_caparazon(visible.dias_caparazon), 'diasCrecimiento': visible.dias_caparazon},
        'decoraciones': decoraciones(racha.rachaMaxima),
    }


def serializar_hoy(plan, racha) -> dict:
    """
    El día de hoy para la página Today:

      habitos: { id, titulo, detalle, tipo, meta, hecho, hechoA }[];
      racha: (serializar_racha_frontend);
      semana: { fecha, estado: 'hecho' | 'congelado' | 'perdido' | 'hoy' }[]  (7 días, hoy al final);
      leccionesHoy: number;
    """
    hoy = datetime.utcnow().date()
    dia = plan.dia(hoy)
    habitos = []
    for h in plan.habitos:
        hecho = habito_hecho(h, dia.completados, dia.lecciones)
        habitos.append({
            'id': h.id,
            'titulo': h.titulo,
            'detalle': h.detalle,
            'tipo': h.tipo,
            'meta': h.metaLecciones,
            'hecho': hecho,
            'hechoA': dia.completados.get(h.id) if hecho else None,
        })
    return {
        'habitos': habitos,
        'racha': serializar_racha_frontend(racha),
        'semana': semana(
            hoy,
            [d.date() for d in racha.diasRacha],
            [d.date() for d in racha.diasCongelados],
        ),
        'leccionesHoy': dia.lecciones,
    }
