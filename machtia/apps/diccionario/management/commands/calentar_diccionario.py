"""
Pre-carga palabras en la caché del diccionario (p. ej. el vocabulario de las lecciones).

Uso: python manage.py calentar_diccionario coffee tea water
"""
from django.core.management.base import BaseCommand

from apps.diccionario.reglas import limpiar_palabra
from apps.diccionario.servicio import ServicioNoDisponible, buscar


class Command(BaseCommand):
    help = 'Pre-carga palabras en la caché del diccionario'

    def add_arguments(self, parser):
        parser.add_argument('palabras', nargs='+')

    def handle(self, *args, palabras, **options):
        # One line per word; a failure never stops the rest of the batch
        for texto in palabras:
            palabra = limpiar_palabra(texto)
            if palabra is None:
                self.stdout.write(f'inválida {texto}')
                continue
            try:
                card = buscar(palabra)
            except ServicioNoDisponible:
                self.stdout.write(f'sin servicio {palabra}')
                continue
            self.stdout.write(f'ok {palabra}' if card is not None else f'no encontrada {palabra}')
