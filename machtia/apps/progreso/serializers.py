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


def serializar_estadisticas_frontend(racha, usuario) -> dict:
    """
    Serializa las estadísticas al formato esperado por el frontend TypeScript.

    Frontend espera:
    {
      leccionesCompletadas: number;
      totalLecciones: number;
      tominsAcumulados: number;
      tominsGastados: number;
      horasEstudio: number;
      palabrasAprendidas: number;
      nivel: string;
      progreso: number; // 0-100
    }

    Args:
        racha: Instancia de Racha
        usuario: Instancia de Usuario

    Returns:
        dict: Estadísticas serializadas para frontend
    """
    from mongoengine.connection import get_db
    db = get_db()

    # Contar total de lecciones
    total_lecciones = db.lecciones.count_documents({})

    # Calcular progreso porcentual
    lecciones_completadas = len(usuario.leccionesCompletadas)
    progreso = round((lecciones_completadas / total_lecciones) * 100, 2) if total_lecciones > 0 else 0

    # Determinar nivel según progreso
    if progreso == 0:
        nivel = 'Principiante'
    elif progreso < 25:
        nivel = 'Aprendiz'
    elif progreso < 50:
        nivel = 'Intermedio'
    elif progreso < 75:
        nivel = 'Avanzado'
    elif progreso < 100:
        nivel = 'Experto'
    else:
        nivel = 'Maestro'

    # Calcular palabras aprendidas (cada lección tiene palabras)
    palabras_aprendidas = 0
    for leccion_id in usuario.leccionesCompletadas:
        leccion_data = db.lecciones.find_one({'_id': leccion_id})
        if leccion_data:
            palabras_aprendidas += len(leccion_data.get('palabras', []))

    # Tomins gastados = tomins ganados - tomins actuales
    tomins_gastados = racha.totalTominsGanados - usuario.tomin if racha.totalTominsGanados > usuario.tomin else 0

    return {
        'leccionesCompletadas': lecciones_completadas,
        'totalLecciones': total_lecciones,
        'tominsAcumulados': racha.totalTominsGanados,
        'tominsGastados': tomins_gastados,
        'horasEstudio': round(racha.totalTiempoEstudio / 60, 2),  # Convertir minutos a horas
        'palabrasAprendidas': palabras_aprendidas,
        'nivel': nivel,
        'progreso': progreso
    }


def serializar_logro_frontend(logro) -> dict:
    """
    Serializa un logro al formato esperado por el frontend TypeScript.

    Frontend espera:
    {
      id: string;
      nombre: string;
      descripcion: string;
      icono: string;
      requisito: string;
      desbloqueado: boolean;
      fechaDesbloqueo?: string;
    }

    Args:
        logro: Instancia de Logro (EmbeddedDocument)

    Returns:
        dict: Logro serializado para frontend
    """
    return {
        'id': logro.id,
        'nombre': logro.nombre,
        'descripcion': logro.descripcion,
        'icono': logro.icono,
        'requisito': logro.descripcion,  # Reutilizar descripción como requisito
        'desbloqueado': True,  # Si está en la lista, está desbloqueado
        'fechaDesbloqueo': logro.fechaDesbloqueo.strftime('%Y-%m-%dT%H:%M:%S.000Z') if logro.fechaDesbloqueo else None
    }


def serializar_logros_disponibles_frontend(racha) -> list:
    """
    Serializa todos los logros (desbloqueados y bloqueados) al formato del frontend.

    Args:
        racha: Instancia de Racha

    Returns:
        list: Lista de todos los logros con su estado
    """
    # Definir todos los logros disponibles (Beta - objetivos realistas)
    logros_disponibles = [
        {
            'id': 'primera_leccion',
            'nombre': 'Primera Lección',
            'descripcion': 'Completa tu primera lección',
            'icono': '🎯',
            'requisito': 'Completar 1 lección',
            'desbloqueado': False
        },
        {
            'id': 'estudiante_dedicado',
            'nombre': 'Estudiante Dedicado',
            'descripcion': 'Completa 5 lecciones',
            'icono': '📚',
            'requisito': 'Completar 5 lecciones',
            'desbloqueado': False
        },
        {
            'id': 'racha_3',
            'nombre': 'Racha de 3 Días',
            'descripcion': 'Estudia 3 días seguidos',
            'icono': '🔥',
            'requisito': 'Racha de 3 días',
            'desbloqueado': False
        },
        {
            'id': 'explorador',
            'nombre': 'Explorador',
            'descripcion': 'Completa lecciones de 2 temas diferentes',
            'icono': '🗺️',
            'requisito': 'Completar 2 temas diferentes',
            'desbloqueado': False
        },
        {
            'id': 'coleccionista',
            'nombre': 'Coleccionista',
            'descripcion': 'Acumula 50 tomins',
            'icono': '💰',
            'requisito': 'Acumular 50 tomins',
            'desbloqueado': False
        }
    ]

    # Marcar como desbloqueados los que el usuario tiene
    ids_desbloqueados = {logro.id for logro in racha.logrosDesbloqueados}

    for logro in logros_disponibles:
        if logro['id'] in ids_desbloqueados:
            logro['desbloqueado'] = True
            # Buscar fecha de desbloqueo
            for logro_desbloqueado in racha.logrosDesbloqueados:
                if logro_desbloqueado.id == logro['id']:
                    logro['fechaDesbloqueo'] = logro_desbloqueado.fechaDesbloqueo.strftime('%Y-%m-%dT%H:%M:%S.000Z')
                    break

    return logros_disponibles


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
