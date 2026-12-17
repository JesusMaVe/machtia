"""
URLs de autenticación
"""
from django.conf import settings
from django.urls import path
from . import views

app_name = 'autenticacion'


def rutas(debug):
    urls = [
        # Endpoints de autenticación
        path('register/', views.register, name='register'),
        path('login/', views.login, name='login'),
        path('logout/', views.logout, name='logout'),
        path('refresh/', views.refresh_token, name='refresh_token'),

        # Endpoints de usuario
        path('me/', views.me, name='me'),
        path('me/update/', views.update_profile, name='update_profile'),
    ]
    if debug:
        # SEGURIDAD: Endpoints de prueba sin auth; solo existen en desarrollo
        urls += [
            path('test-connection/', views.test_connection, name='test_connection'),
            path('create-test-user/', views.create_test_user, name='create_test_user'),
        ]
    return urls


urlpatterns = rutas(settings.DEBUG)
