"""Mongo cache for Free Dictionary lookups: one document per word, found or not."""
from mongoengine import BooleanField, DateTimeField, DictField, Document, StringField


class EntradaDiccionario(Document):
    palabra = StringField(required=True, unique=True)
    encontrada = BooleanField()
    datos = DictField()
    actualizada = DateTimeField()  # UTC

    meta = {'collection': 'diccionario'}
