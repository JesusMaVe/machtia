"""
Vistas (endpoints) para el módulo de progreso: el día de hoy (hábitos, racha y caparazón).
"""
import logging

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from apps.autenticacion.utils import require_auth
from .models import PlanHabitos, Racha
from .serializers import serializar_hoy

logger = logging.getLogger(__name__)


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
