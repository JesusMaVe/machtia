"""Tests de las reglas de hábitos (puras, sin base de datos)."""
import unittest
from datetime import date
from types import SimpleNamespace

from apps.progreso.habitos import (
    LECCIONES,
    MANUAL,
    MAX_HABITOS,
    dias_cubiertos,
    habito_hecho,
    semana,
    todos_hechos,
    validar_habitos,
)


def habito(id, tipo=MANUAL, meta=0):
    return SimpleNamespace(id=id, tipo=tipo, metaLecciones=meta)


class HechosTests(unittest.TestCase):
    def test_manual_se_cumple_al_marcarlo(self):
        self.assertFalse(habito_hecho(habito('a'), {}, 0))
        self.assertTrue(habito_hecho(habito('a'), {'a': '08:12'}, 0))

    def test_lecciones_se_cumple_al_llegar_a_la_meta(self):
        h = habito('l', LECCIONES, 2)
        self.assertFalse(habito_hecho(h, {}, 1))
        self.assertTrue(habito_hecho(h, {}, 2))
        # Marcarlo a mano no cuenta
        self.assertFalse(habito_hecho(h, {'l': 'x'}, 0))

    def test_todos_hechos(self):
        habitos = [habito('a'), habito('l', LECCIONES, 1)]
        self.assertFalse(todos_hechos(habitos, {'a': 'x'}, 0))
        self.assertFalse(todos_hechos(habitos, {}, 1))
        self.assertTrue(todos_hechos(habitos, {'a': 'x'}, 1))

    def test_sin_habitos_no_cuenta(self):
        self.assertFalse(todos_hechos([], {}, 5))


class ValidarTests(unittest.TestCase):
    def test_conserva_ids_existentes_y_crea_nuevos(self):
        limpios = validar_habitos(
            [{'id': 'a', 'titulo': ' Read '}, {'id': 'inventado', 'titulo': 'Write'}], {'a'}
        )
        self.assertEqual(limpios[0], {'id': 'a', 'titulo': 'Read', 'detalle': '', 'tipo': MANUAL, 'metaLecciones': 0})
        self.assertNotEqual(limpios[1]['id'], 'inventado')

    def test_ids_repetidos_se_separan(self):
        limpios = validar_habitos([{'id': 'a', 'titulo': 'x'}, {'id': 'a', 'titulo': 'y'}], {'a'})
        self.assertNotEqual(limpios[0]['id'], limpios[1]['id'])

    def test_rechaza_listas_invalidas(self):
        casos = [
            [],
            [{'titulo': f'h{i}'} for i in range(MAX_HABITOS + 1)],
            [{'titulo': '   '}],
            [{'titulo': 'x' * 61}],
            [{'titulo': 'x', 'detalle': 'y' * 81}],
            [{'titulo': 'x', 'tipo': 'otro'}],
            [{'titulo': 'x', 'tipo': LECCIONES, 'meta': 0}],
            [{'titulo': 'x', 'tipo': LECCIONES}, {'titulo': 'y', 'tipo': LECCIONES}],
            'no es lista',
        ]
        for datos in casos:
            with self.subTest(datos=datos), self.assertRaises(ValueError):
                validar_habitos(datos, set())

    def test_lecciones_lleva_meta(self):
        [h] = validar_habitos([{'titulo': 'Lessons', 'tipo': LECCIONES, 'meta': '3'}], set())
        self.assertEqual(h['metaLecciones'], 3)


class SemanaTests(unittest.TestCase):
    def test_estados(self):
        hoy = date(2026, 12, 15)
        dias = semana(hoy, [date(2026, 12, 9), date(2026, 12, 15)], [date(2026, 12, 11)])
        self.assertEqual(len(dias), 7)
        self.assertEqual(dias[0], {'fecha': '2026-12-09', 'estado': 'hecho'})
        self.assertEqual(dias[1]['estado'], 'perdido')
        self.assertEqual(dias[2]['estado'], 'congelado')
        self.assertEqual(dias[6], {'fecha': '2026-12-15', 'estado': 'hecho'})

    def test_hoy_pendiente(self):
        self.assertEqual(semana(date(2026, 12, 15), [], [])[6]['estado'], 'hoy')

    def test_dias_cubiertos(self):
        self.assertEqual(dias_cubiertos(date(2026, 12, 12), date(2026, 12, 15)),
                         [date(2026, 12, 13), date(2026, 12, 14)])
        self.assertEqual(dias_cubiertos(date(2026, 12, 14), date(2026, 12, 15)), [])


if __name__ == '__main__':
    unittest.main()
