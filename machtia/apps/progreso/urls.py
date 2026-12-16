"""
URLs para el módulo de progreso
"""
from django.urls import path
from . import views

urlpatterns = [
    path('hoy/', views.obtener_hoy, name='obtener_hoy'),
    path('habitos/', views.guardar_habitos, name='guardar_habitos'),
    path('habitos/<str:habito_id>/marcar/', views.marcar_habito, name='marcar_habito'),
]
