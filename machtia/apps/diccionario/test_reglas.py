import unittest
from datetime import datetime, timedelta, timezone

from apps.diccionario.reglas import decidir_cache, limpiar_palabra, normalizar

LIC = {"name": "BY-SA 3.0", "url": "u"}


def entrada(word="coffee", phonetic=None, phonetics=None, meanings=None):
    e = {"word": word, "phonetics": phonetics or [], "meanings": meanings or []}
    if phonetic is not None:
        e["phonetic"] = phonetic
    return e


def significado(pos, defs, synonyms=None):
    return {"partOfSpeech": pos, "definitions": defs, "synonyms": synonyms or []}


class LimpiarPalabraTest(unittest.TestCase):
    def test_normaliza(self):
        self.assertEqual(limpiar_palabra("  Coffee "), "coffee")
        self.assertEqual(limpiar_palabra("COFFEE"), "coffee")
        self.assertEqual(limpiar_palabra("don't"), "don't")
        self.assertEqual(limpiar_palabra("well-known"), "well-known")
        self.assertEqual(limpiar_palabra("a" * 40), "a" * 40)

    def test_rechaza(self):
        for malo in ["", " ", "a b", "café", "../admin", "1st", "-ok", "a" * 41]:
            with self.subTest(malo=malo):
                self.assertIsNone(limpiar_palabra(malo))


class NormalizarTest(unittest.TestCase):
    def test_audio_prefiere_us(self):
        raw = [
            entrada(phonetics=[{"audio": ""}, {"audio": "https://x/coffee-uk.mp3", "license": {"name": "uk"}}]),
            entrada(phonetics=[{"audio": "https://x/coffee-us.mp3", "license": LIC}]),
        ]
        card = normalizar(raw)
        self.assertTrue(card["audio"].endswith("-us.mp3"))
        self.assertEqual(card["audioLicencia"], LIC)
        self.assertEqual(set(card), {"palabra", "fonetica", "audio", "audioLicencia", "significados", "sinonimos"})

    def test_audio_sin_us_usa_el_primero_no_vacio(self):
        raw = [entrada(phonetics=[{"audio": ""}, {"audio": "https://x/coffee-uk.mp3"}])]
        card = normalizar(raw)
        self.assertEqual(card["audio"], "https://x/coffee-uk.mp3")
        self.assertIsNone(card["audioLicencia"])

    def test_sin_audio(self):
        card = normalizar([entrada(phonetics=[{"audio": ""}, {"text": "/x/"}])])
        self.assertIsNone(card["audio"])
        self.assertIsNone(card["audioLicencia"])

    def test_fonetica(self):
        self.assertEqual(normalizar([entrada(phonetic="/ˈkɒfi/", phonetics=[{"text": "/otra/"}])])["fonetica"], "/ˈkɒfi/")
        self.assertEqual(normalizar([entrada(phonetics=[{"text": ""}, {"text": "/k/"}])])["fonetica"], "/k/")
        self.assertIsNone(normalizar([entrada()])["fonetica"])

    def test_palabra_es_la_de_la_primera_entrada(self):
        self.assertEqual(normalizar([entrada(word="coffee"), entrada(word="other")])["palabra"], "coffee")

    def test_limites(self):
        defs = [{"definition": f"d{i}"} for i in range(5)]
        raw = [entrada(meanings=[significado(f"p{i}", defs) for i in range(5)])]
        card = normalizar(raw)
        self.assertEqual(len(card["significados"]), 3)
        for s in card["significados"]:
            self.assertEqual(len(s["definiciones"]), 3)

    def test_significados_de_todas_las_entradas_en_orden(self):
        raw = [
            entrada(meanings=[significado("noun", [{"definition": "a"}])]),
            entrada(meanings=[significado("verb", [{"definition": "b"}]), significado("adj", [{"definition": "c"}])]),
        ]
        self.assertEqual([s["categoria"] for s in normalizar(raw)["significados"]], ["noun", "verb", "adj"])

    def test_ejemplo_ausente(self):
        defs = [{"definition": "drink", "example": "a cup"}, {"definition": "bean"}]
        card = normalizar([entrada(meanings=[significado("noun", defs)])])
        self.assertEqual(
            card["significados"][0]["definiciones"],
            [{"definicion": "drink", "ejemplo": "a cup"}, {"definicion": "bean", "ejemplo": None}],
        )

    def test_sinonimos(self):
        raw = [entrada(meanings=[
            significado("noun", [{"definition": "x", "synonyms": ["java", "brew"]}], synonyms=["joe", "java"]),
            significado("verb", [{"definition": "y", "synonyms": ["a", "b", "c"]}]),
        ])]
        self.assertEqual(normalizar(raw)["sinonimos"], ["joe", "java", "brew", "a", "b"])


class DecidirCacheTest(unittest.TestCase):
    ahora = datetime(2026, 12, 17, tzinfo=timezone.utc)

    def test_decisiones(self):
        a = self.ahora
        self.assertEqual(decidir_cache(None, None, a), "consultar")
        self.assertEqual(decidir_cache(True, a - timedelta(days=900), a), "encontrada")
        self.assertEqual(decidir_cache(False, a - timedelta(days=6), a), "no_encontrada")
        self.assertEqual(decidir_cache(False, a - timedelta(days=7), a), "consultar")


if __name__ == "__main__":
    unittest.main()
