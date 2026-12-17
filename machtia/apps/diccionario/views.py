"""
Vistas del diccionario: una tarjeta de palabra en inglés, cacheada en Mongo.
"""
import logging

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.autenticacion.rate_limit_decorators import rate_limit_api
from apps.autenticacion.utils import require_auth

from .reglas import limpiar_palabra
from .servicio import ServicioNoDisponible, buscar

logger = logging.getLogger(__name__)


def _error(mensaje, codigo):
    return Response({'status': 'error', 'message': mensaje}, status=codigo)


def _respuesta_palabra(palabra):
    limpia = limpiar_palabra(palabra)
    if limpia is None:
        # Rejected before any outbound call
        return _error('Solo se pueden buscar palabras sueltas en inglés', status.HTTP_400_BAD_REQUEST)
    try:
        card = buscar(limpia)
    except ServicioNoDisponible:
        logger.warning('Free Dictionary no disponible para %r', limpia)
        return _error('El diccionario no está disponible, intenta de nuevo', status.HTTP_503_SERVICE_UNAVAILABLE)
    if card is None:
        return _error('Esa palabra no está en el diccionario', status.HTTP_404_NOT_FOUND)
    return Response(card)


@api_view(['GET'])
@require_auth
@rate_limit_api
def obtener_palabra(request, palabra):
    return _respuesta_palabra(palabra)
