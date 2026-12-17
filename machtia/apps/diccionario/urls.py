"""
URLs para el módulo de diccionario
"""
from django.urls import path
from . import views

urlpatterns = [
    path('<str:palabra>/', views.obtener_palabra, name='obtener_palabra'),
]
