"""
Pruebas de las reglas del caparazón. No necesitan base de datos:
    python -m unittest apps.progreso.test_caparazon
"""
import unittest

from apps.progreso.caparazon import (
    EstadoCaparazon,
    decoraciones,
    estado_al_dia,
    registrar_dia,
    resumen_caparazon,
)


def aprender(estado, dias, dias_perdidos=0):
    """Aprende varios días seguidos; el primero tras `dias_perdidos` días sin aprender."""
    for i in range(dias):
        estado, _ = registrar_dia(estado, dias_perdidos if i == 0 else 0)
    return estado


class RegistrarDiaTests(unittest.TestCase):
    def test_cada_dia_crece_racha_y_caparazon(self):
        estado = aprender(EstadoCaparazon(), 5)
        self.assertEqual((estado.racha, estado.dias_caparazon), (5, 5))

    def test_gana_un_congelador_cada_7_dias(self):
        self.assertEqual(aprender(EstadoCaparazon(), 6).congeladores, 0)
        self.assertEqual(aprender(EstadoCaparazon(), 7).congeladores, 1)
        self.assertEqual(aprender(EstadoCaparazon(), 21).congeladores, 3)

    def test_congelador_cubre_un_dia_perdido(self):
        estado = aprender(EstadoCaparazon(), 7)  # 1 congelador
        estado, info = registrar_dia(estado, dias_perdidos=1)
        self.assertEqual((estado.racha, estado.congeladores), (8, 0))
        self.assertEqual(info['congeladoresUsados'], 1)
        self.assertFalse(info['rachaRota'])
        self.assertIsNone(info['caparazonPerdido'])

    def test_racha_rota_baja_un_caparazon(self):
        estado = aprender(EstadoCaparazon(), 60)  # fire, 8 congeladores
        estado, info = registrar_dia(estado, dias_perdidos=9)
        self.assertTrue(info['rachaRota'])
        self.assertEqual(info['caparazonPerdido'], 'fire')
        self.assertEqual(info['congeladoresUsados'], 8)
        self.assertEqual(estado, EstadoCaparazon(racha=1, dias_caparazon=22, congeladores=0))
        self.assertEqual(resumen_caparazon(estado.dias_caparazon)['actual'], 'ice')

    def test_solo_baja_un_caparazon_aunque_falte_mucho(self):
        estado = aprender(EstadoCaparazon(), 100)  # galactic
        estado, _ = registrar_dia(estado, dias_perdidos=300)
        self.assertEqual(resumen_caparazon(estado.dias_caparazon)['actual'], 'fire')

    def test_el_primer_caparazon_no_baja_mas(self):
        estado = aprender(EstadoCaparazon(), 4)
        estado, info = registrar_dia(estado, dias_perdidos=2)
        self.assertIsNone(info['caparazonPerdido'])
        self.assertEqual((estado.racha, estado.dias_caparazon), (1, 1))

    def test_vuelve_a_ganar_congeladores_tras_romper(self):
        estado = aprender(EstadoCaparazon(), 7, dias_perdidos=0)
        estado = aprender(estado, 7, dias_perdidos=5)
        self.assertEqual((estado.racha, estado.congeladores), (7, 1))


class EstadoAlDiaTests(unittest.TestCase):
    def test_racha_viva_no_cambia(self):
        estado = aprender(EstadoCaparazon(), 7)
        self.assertEqual(estado_al_dia(estado, 1), estado)

    def test_racha_rota_ya_muestra_el_caparazon_anterior(self):
        estado = aprender(EstadoCaparazon(), 60)
        visto = estado_al_dia(estado, 30)
        self.assertEqual(visto, EstadoCaparazon(racha=0, dias_caparazon=21, congeladores=0))
        # Al aprender, coincide con lo que se ve más un día
        guardado, _ = registrar_dia(estado, 30)
        self.assertEqual(guardado.dias_caparazon, visto.dias_caparazon + 1)


class ResumenTests(unittest.TestCase):
    def test_hitos_y_progreso(self):
        self.assertEqual(resumen_caparazon(0)['actual'], 'classic')
        self.assertEqual(resumen_caparazon(7)['actual'], 'air')
        self.assertEqual(resumen_caparazon(35), {
            'actual': 'ice', 'siguiente': 'fire', 'diasParaSiguiente': 15, 'progreso': 14 / 29,
        })
        self.assertEqual(resumen_caparazon(250)['siguiente'], None)

    def test_decoraciones_por_racha_maxima(self):
        desbloqueadas = [d['id'] for d in decoraciones(30) if d['desbloqueada']]
        self.assertEqual(desbloqueadas, ['lantern', 'crystal', 'cottage'])


if __name__ == '__main__':
    unittest.main()
