"""Token security regressions. Run: python -m unittest apps.autenticacion.test_tokens (no database needed)."""
import os
import unittest
from unittest import mock

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

import jwt  # noqa: E402
from django.test import RequestFactory, override_settings  # noqa: E402

from apps.autenticacion import utils, views  # noqa: E402
from apps.autenticacion.csrf_middleware import CSRFProtectionMiddleware  # noqa: E402

USER_ID = "65a1b2c3d4e5f6a7b8c9d0e1"
NO_REVOCADO = mock.patch(
    "apps.autenticacion.blacklist_models.TokenBlacklist.esta_revocado", return_value=False
)


class TipoDeTokenTests(unittest.TestCase):
    def setUp(self):
        NO_REVOCADO.start()
        self.addCleanup(NO_REVOCADO.stop)
        self.tokens = utils.generar_token(USER_ID)

    def test_access_token_es_aceptado(self):
        self.assertEqual(utils.verificar_token(self.tokens["access_token"])["user_id"], USER_ID)

    def test_refresh_token_no_sirve_como_access(self):
        with self.assertRaises(jwt.InvalidTokenError):
            utils.verificar_token(self.tokens["refresh_token"])

    def test_refresh_endpoint_acepta_refresh_token(self):
        payload = utils.verificar_token(self.tokens["refresh_token"], tipo="refresh")
        self.assertEqual(payload["user_id"], USER_ID)

    def test_refresh_endpoint_rechaza_access_token(self):
        with self.assertRaises(jwt.InvalidTokenError):
            utils.verificar_token(self.tokens["access_token"], tipo="refresh")


class LogoutRevocaCookiesTests(unittest.TestCase):
    def test_revoca_access_y_refresh_de_las_cookies(self):
        with NO_REVOCADO:
            tokens = utils.generar_token(USER_ID)
        request = RequestFactory().post("/api/auth/logout/")
        request.COOKIES["access_token"] = tokens["access_token"]
        request.COOKIES["refresh_token"] = tokens["refresh_token"]

        with NO_REVOCADO, mock.patch(
            "apps.autenticacion.blacklist_models.TokenBlacklist.agregar_token"
        ) as agregar, mock.patch(
            "apps.autenticacion.utils.obtener_usuario_desde_token", return_value=object()
        ):
            response = views.logout(request)

        self.assertEqual(response.status_code, 200)
        revocados = {c.kwargs["jti"] for c in agregar.call_args_list}
        self.assertEqual(revocados, {tokens["access_jti"], tokens["refresh_jti"]})


class RefreshDesdeCookieTests(unittest.TestCase):
    def test_lee_el_refresh_token_de_la_cookie_y_pone_cookie_nueva(self):
        with NO_REVOCADO:
            tokens = utils.generar_token(USER_ID)
        request = RequestFactory().post("/api/auth/refresh/", data={}, content_type="application/json")
        request.COOKIES["refresh_token"] = tokens["refresh_token"]

        with NO_REVOCADO, mock.patch("apps.autenticacion.views.log_security_event"):
            response = views.refresh_token(request)

        self.assertEqual(response.status_code, 200)
        self.assertIn("access_token", response.cookies)
        self.assertTrue(response.cookies["access_token"]["httponly"])
        # The token stays in the httpOnly cookie, never in the body
        self.assertNotIn("access_token", response.data)


class DebugPorDefectoTests(unittest.TestCase):
    def test_debug_es_falso_si_no_esta_definido(self):
        from config.settings import _leer_debug

        self.assertFalse(_leer_debug(None))
        self.assertFalse(_leer_debug("False"))
        self.assertTrue(_leer_debug("True"))


class CsrfTests(unittest.TestCase):
    def setUp(self):
        self.mw = CSRFProtectionMiddleware(get_response=lambda r: None)

    @override_settings(DEBUG=True)
    def test_post_sin_origen_se_bloquea_incluso_en_debug(self):
        request = RequestFactory().post("/api/progreso/hoy/")
        self.assertEqual(self.mw.process_request(request).status_code, 403)

    @override_settings(DEBUG=False, CORS_ALLOWED_ORIGINS=["https://app.example"])
    def test_origen_permitido_pasa(self):
        request = RequestFactory().post("/api/progreso/hoy/", HTTP_ORIGIN="https://app.example")
        self.assertIsNone(self.mw.process_request(request))

    @override_settings(DEBUG=False)
    def test_test_connection_ya_no_esta_exento(self):
        request = RequestFactory().post("/api/auth/test-connection/", HTTP_ORIGIN="https://evil.example")
        self.assertEqual(self.mw.process_request(request).status_code, 403)


class EndpointsDePruebaTests(unittest.TestCase):
    def test_solo_existen_en_debug(self):
        from apps.autenticacion.urls import rutas

        nombres = lambda debug: {p.name for p in rutas(debug)}  # noqa: E731
        self.assertNotIn("create_test_user", nombres(False))
        self.assertNotIn("test_connection", nombres(False))
        self.assertIn("create_test_user", nombres(True))


if __name__ == "__main__":
    unittest.main()
