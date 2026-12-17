import unittest
from datetime import datetime, timedelta, timezone
from unittest import mock

import requests

from apps.diccionario import servicio
from apps.diccionario.reglas import normalizar
from apps.diccionario.servicio import ServicioNoDisponible, buscar, consultar_api

URL = "https://api.dictionaryapi.dev/api/v2/entries/en/coffee"
AHORA = datetime(2026, 12, 17, tzinfo=timezone.utc)
RAW = [
    {
        "word": "coffee",
        "phonetic": "/ˈkɒfi/",
        "phonetics": [{"audio": "https://x/coffee-us.mp3", "license": {"name": "BY-SA 3.0", "url": "u"}}],
        "meanings": [{"partOfSpeech": "noun", "definitions": [{"definition": "A drink."}], "synonyms": []}],
    }
]


def respuesta(status=200, json=None, json_error=False):
    r = mock.Mock(status_code=status)
    if json_error:
        r.json.side_effect = ValueError("bad json")
    else:
        r.json.return_value = json
    return r


@mock.patch("apps.diccionario.servicio.requests.get")
class ConsultarApiTest(unittest.TestCase):
    def test_200_devuelve_la_lista(self, get):
        get.return_value = respuesta(json=RAW)
        self.assertEqual(consultar_api("coffee"), RAW)
        get.assert_called_once_with(URL, timeout=5)

    def test_404_es_none(self, get):
        get.return_value = respuesta(status=404, json={"title": "No Definitions Found"})
        self.assertIsNone(consultar_api("coffee"))

    def test_500_no_disponible(self, get):
        get.return_value = respuesta(status=500)
        with self.assertRaises(ServicioNoDisponible):
            consultar_api("coffee")

    def test_timeout_no_disponible(self, get):
        get.side_effect = requests.Timeout()
        with self.assertRaises(ServicioNoDisponible):
            consultar_api("coffee")

    def test_error_de_conexion_no_disponible(self, get):
        get.side_effect = requests.ConnectionError()
        with self.assertRaises(ServicioNoDisponible):
            consultar_api("coffee")

    def test_json_inesperado_no_disponible(self, get):
        for r in [respuesta(json={}), respuesta(json=[]), respuesta(json_error=True)]:
            with self.subTest(r=r):
                get.return_value = r
                with self.assertRaises(ServicioNoDisponible):
                    consultar_api("coffee")


@mock.patch("apps.diccionario.servicio.requests.get")
@mock.patch("apps.diccionario.servicio.EntradaDiccionario")
class BuscarTest(unittest.TestCase):
    def cache(self, modelo, entrada):
        consulta = mock.Mock()
        consulta.first.return_value = entrada
        modelo.objects.return_value = consulta
        return consulta

    def test_cache_encontrada(self, modelo, get):
        datos = {"palabra": "coffee"}
        self.cache(modelo, mock.Mock(encontrada=True, datos=datos, actualizada=AHORA - timedelta(days=900)))
        self.assertEqual(buscar("coffee", AHORA), datos)
        get.assert_not_called()

    def test_cache_no_encontrada_reciente(self, modelo, get):
        self.cache(modelo, mock.Mock(encontrada=False, datos={}, actualizada=AHORA - timedelta(days=2)))
        self.assertIsNone(buscar("coffee", AHORA))
        get.assert_not_called()

    def test_cache_no_encontrada_vieja_consulta_otra_vez(self, modelo, get):
        self.cache(modelo, mock.Mock(encontrada=False, datos={}, actualizada=AHORA - timedelta(days=8)))
        get.return_value = respuesta(json=RAW)
        self.assertEqual(buscar("coffee", AHORA), normalizar(RAW))
        get.assert_called_once()

    def test_fallo_guarda_la_tarjeta_con_upsert(self, modelo, get):
        consulta = self.cache(modelo, None)
        get.return_value = respuesta(json=RAW)
        card = buscar("coffee", AHORA)
        self.assertEqual(card, normalizar(RAW))
        modelo.objects.assert_called_with(palabra="coffee")
        consulta.update_one.assert_called_once_with(
            upsert=True, set__encontrada=True, set__datos=card, set__actualizada=AHORA
        )

    def test_fallo_y_404_guarda_no_encontrada(self, modelo, get):
        consulta = self.cache(modelo, None)
        get.return_value = respuesta(status=404)
        self.assertIsNone(buscar("coffee", AHORA))
        consulta.update_one.assert_called_once_with(
            upsert=True, set__encontrada=False, set__datos={}, set__actualizada=AHORA
        )

    def test_fallo_y_api_caida_no_guarda(self, modelo, get):
        consulta = self.cache(modelo, None)
        get.side_effect = requests.Timeout()
        with self.assertRaises(ServicioNoDisponible):
            buscar("coffee", AHORA)
        consulta.update_one.assert_not_called()

    def test_fechas_sin_zona_de_mongo(self, modelo, get):
        # Mongo returns naive UTC datetimes; comparing them to an aware "now" must not crash
        self.cache(modelo, mock.Mock(encontrada=False, datos={}, actualizada=datetime(2026, 12, 15)))
        self.assertIsNone(buscar("coffee", AHORA))



@mock.patch("apps.diccionario.views.buscar")
class VistaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import os

        import django

        os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
        django.setup()

    def responder(self, palabra):
        from apps.diccionario.views import _respuesta_palabra

        return _respuesta_palabra(palabra)

    def test_200_con_palabra_limpia(self, buscar_mock):
        buscar_mock.return_value = {"palabra": "coffee"}
        r = self.responder("  Coffee ")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data, {"palabra": "coffee"})
        buscar_mock.assert_called_once_with("coffee")

    def test_400_sin_llamar_afuera(self, buscar_mock):
        r = self.responder("../admin")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data["message"], "Solo se pueden buscar palabras sueltas en inglés")
        buscar_mock.assert_not_called()

    def test_404(self, buscar_mock):
        buscar_mock.return_value = None
        r = self.responder("qwzx")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.data, {"status": "error", "message": "Esa palabra no está en el diccionario"})

    def test_503(self, buscar_mock):
        buscar_mock.side_effect = ServicioNoDisponible()
        r = self.responder("coffee")
        self.assertEqual(r.status_code, 503)
        self.assertEqual(r.data["message"], "El diccionario no está disponible, intenta de nuevo")



@mock.patch("apps.diccionario.management.commands.calentar_diccionario.buscar")
class CalentarTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import os

        import django

        os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
        django.setup()

    def test_sigue_aunque_fallen_algunas(self, buscar_mock):
        from io import StringIO

        from django.core.management import call_command

        def falso_buscar(palabra):
            if palabra == "latte":
                raise ServicioNoDisponible()
            return {"palabra": "coffee"} if palabra == "coffee" else None

        buscar_mock.side_effect = falso_buscar
        out = StringIO()
        call_command("calentar_diccionario", "Coffee", "qwzx", "a b", "latte", stdout=out)
        self.assertEqual(
            out.getvalue().splitlines(),
            ["ok coffee", "no encontrada qwzx", "inválida a b", "sin servicio latte"],
        )
        self.assertEqual(buscar_mock.call_count, 3)


if __name__ == "__main__":
    unittest.main()
