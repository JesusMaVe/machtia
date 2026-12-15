"""
Vistas (endpoints) para el módulo de progreso
"""
import logging

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from apps.autenticacion.utils import require_auth
from .models import PlanHabitos, Racha

logger = logging.getLogger(__name__)
from .serializers import (
    serializar_racha_frontend,
    serializar_estadisticas_frontend,
    serializar_logros_disponibles_frontend,
    serializar_hoy,
)
from datetime import datetime, timedelta


def serializar_actividad(actividad) -> dict:
    """
    Serializa un objeto ActividadDiaria embebido a diccionario.

    Args:
        actividad (ActividadDiaria): Instancia de ActividadDiaria (EmbeddedDocument)

    Returns:
        dict: Actividad serializada
    """
    return {
        'fecha': actividad.fecha.strftime('%Y-%m-%d'),
        'leccionesCompletadas': actividad.leccionesCompletadas,
        'tominsGanados': actividad.tominsGanados,
        'tiempoEstudio': actividad.tiempoEstudio
    }


def serializar_logro(logro) -> dict:
    """
    Serializa un objeto Logro embebido a diccionario.

    Args:
        logro (Logro): Instancia de Logro (EmbeddedDocument)

    Returns:
        dict: Logro serializado
    """
    return {
        'id': logro.id,
        'nombre': logro.nombre,
        'descripcion': logro.descripcion,
        'icono': logro.icono,
        'fechaDesbloqueo': logro.fechaDesbloqueo.strftime('%Y-%m-%d %H:%M:%S')
    }


def obtener_o_crear_racha(usuario_id: str):
    """Obtiene la racha del usuario o la crea si no existe."""
    return Racha.de_usuario(usuario_id)


@api_view(['GET'])
@require_auth
def obtener_estadisticas(request):
    """
    GET /api/progreso/estadisticas/

    Retorna estadísticas del usuario en formato compatible con frontend.

    Returns:
        Estadisticas: {leccionesCompletadas, totalLecciones, tominsAcumulados, tominsGastados, horasEstudio, palabrasAprendidas, nivel, progreso}

    Requiere autenticación.
    """
    try:
        usuario = request.user
        racha = obtener_o_crear_racha(str(usuario.id))

        return Response(serializar_estadisticas_frontend(racha, usuario))

    except Exception as e:
        return Response({
            'error': f'Error al obtener estadísticas: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@require_auth
def obtener_racha(request):
    """
    GET /api/progreso/racha/

    Retorna información de la racha del usuario en formato compatible con frontend.

    Returns:
        Racha: {diasActuales, diasMaximos, estado, ultimaActividad, proximaExpiracion?}

    Requiere autenticación.
    """
    try:
        usuario = request.user
        racha = obtener_o_crear_racha(str(usuario.id))

        return Response(serializar_racha_frontend(racha))

    except Exception as e:
        return Response({
            'error': f'Error al obtener racha: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@require_auth
def obtener_logros(request):
    """
    GET /api/progreso/logros/

    Retorna todos los logros (desbloqueados y bloqueados) en formato compatible con frontend.

    Returns:
        Logro[]: Lista de logros con estado desbloqueado/bloqueado

    Requiere autenticación.
    """
    try:
        usuario = request.user
        racha = obtener_o_crear_racha(str(usuario.id))

        return Response(serializar_logros_disponibles_frontend(racha))

    except Exception as e:
        return Response({
            'error': f'Error al obtener logros: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@require_auth
def obtener_actividad(request):
    """
    GET /api/progreso/actividad/

    Retorna el historial de actividad diaria del usuario autenticado.

    Query params:
        - dias: Cantidad de días hacia atrás (default: 30, max: 365)

    Requiere autenticación.
    """
    try:
        usuario = request.user
        racha = obtener_o_crear_racha(str(usuario.id))

        # Obtener parámetro de días
        try:
            dias = int(request.GET.get('dias', 30))
            if dias > 365:
                dias = 365
            elif dias < 1:
                dias = 30
        except ValueError:
            dias = 30

        # Calcular fecha límite
        hoy = datetime.utcnow().date()
        fecha_limite = hoy - timedelta(days=dias)

        # Filtrar actividades
        actividades_filtradas = []
        total_lecciones = 0
        total_tomins = 0
        total_tiempo = 0

        for actividad in racha.diasActivos:
            if actividad.fecha.date() >= fecha_limite:
                actividades_filtradas.append(serializar_actividad(actividad))
                total_lecciones += actividad.leccionesCompletadas
                total_tomins += actividad.tominsGanados
                total_tiempo += actividad.tiempoEstudio

        # Ordenar por fecha descendente (más reciente primero)
        actividades_filtradas.sort(key=lambda x: x['fecha'], reverse=True)

        # Calcular resumen
        dias_con_actividad = len(actividades_filtradas)
        promedio_lecciones = (total_lecciones / dias_con_actividad) if dias_con_actividad > 0 else 0
        promedio_tomins = (total_tomins / dias_con_actividad) if dias_con_actividad > 0 else 0
        promedio_tiempo = (total_tiempo / dias_con_actividad) if dias_con_actividad > 0 else 0

        return Response({
            'status': 'success',
            'actividad': {
                'diasMostrados': dias,
                'diasConActividad': dias_con_actividad,
                'historial': actividades_filtradas,
                'resumen': {
                    'totalLecciones': total_lecciones,
                    'totalTomins': total_tomins,
                    'totalTiempoMinutos': total_tiempo,
                    'totalTiempoHoras': round(total_tiempo / 60, 2),
                    'promedioLeccionesPorDia': round(promedio_lecciones, 2),
                    'promedioTominsPorDia': round(promedio_tomins, 2),
                    'promedioTiempoPorDia': round(promedio_tiempo, 2)
                }
            }
        })

    except Exception as e:
        return Response({
            'status': 'error',
            'message': f'Error al obtener actividad: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


def _respuesta_hoy(usuario_id: str, plan=None, racha=None) -> Response:
    racha = racha or Racha.de_usuario(usuario_id)
    plan = plan or PlanHabitos.de_usuario(usuario_id)
    return Response(serializar_hoy(plan, racha))


@api_view(['GET'])
@require_auth
def obtener_hoy(request):
    """
    GET /api/progreso/hoy/

    Retorna los hábitos de hoy, la racha con el caparazón y la última semana.
    """
    try:
        return _respuesta_hoy(str(request.user.id))
    except Exception:
        logger.exception('Error al obtener el día de hoy')
        return Response({'error': 'Error al obtener el día de hoy'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@require_auth
def marcar_habito(request, habito_id):
    """
    POST /api/progreso/habitos/<habito_id>/marcar/   body: {hecho: bool}

    Marca o desmarca un hábito manual de hoy. Retorna el día de hoy completo.
    """
    hecho = request.data.get('hecho')
    if not isinstance(hecho, bool):
        return Response({'error': '"hecho" must be true or false.'}, status=status.HTTP_400_BAD_REQUEST)
    usuario_id = str(request.user.id)
    try:
        racha = Racha.de_usuario(usuario_id)
        plan = PlanHabitos.de_usuario(usuario_id)
        plan.marcar(habito_id, hecho, racha)
        return _respuesta_hoy(usuario_id, plan, racha)
    except LookupError as e:
        return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)
    except ValueError as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception:
        logger.exception('Error al marcar el hábito')
        return Response({'error': 'Error al marcar el hábito'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['PUT'])
@require_auth
def guardar_habitos(request):
    """
    PUT /api/progreso/habitos/   body: {habitos: [{id?, titulo, detalle, tipo, meta?}]}

    Reemplaza los hábitos del usuario. Retorna el día de hoy completo.
    """
    usuario_id = str(request.user.id)
    try:
        racha = Racha.de_usuario(usuario_id)
        plan = PlanHabitos.de_usuario(usuario_id)
        plan.reemplazar(request.data.get('habitos'), racha)
        return _respuesta_hoy(usuario_id, plan, racha)
    except ValueError as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception:
        logger.exception('Error al guardar los hábitos')
        return Response({'error': 'Error al guardar los hábitos'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
