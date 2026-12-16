"""
Modelos de progreso usando Mongoengine (ODM para MongoDB)
"""
from mongoengine import Document, EmbeddedDocument, StringField, IntField, ListField, DateTimeField, EmbeddedDocumentField, DictField
from datetime import datetime

from mongoengine.connection import get_db

from .caparazon import EstadoCaparazon, registrar_dia
from .habitos import (
    DIAS_GUARDADOS, HABITOS_INICIALES, LECCIONES, MANUAL, MAX_DETALLE, MAX_TITULO,
    dias_cubiertos, nuevo_id, todos_hechos, validar_habitos,
)


def _recientes(fechas: list) -> list:
    """Fechas sin repetir, ordenadas, solo las últimas DIAS_GUARDADOS."""
    return sorted(set(fechas))[-DIAS_GUARDADOS:]


class Racha(Document):
    """
    Modelo de Racha (Streak) para tracking de días consecutivos de estudio.

    Campos:
        usuario_id (str): ID del usuario (referencia a Usuario)
        rachaActual (int): Días consecutivos actuales
        rachaMaxima (int): Racha más larga alcanzada
        ultimaActividad (datetime): Última vez que estudió
    """
    # Referencia al usuario (usamos ObjectId como string)
    usuario_id = StringField(required=True, unique=True)

    # Racha
    rachaActual = IntField(default=0, min_value=0)
    rachaMaxima = IntField(default=0, min_value=0)
    ultimaActividad = DateTimeField(default=None)

    # Caparazón: días de crecimiento (baja un caparazón al romper la racha)
    # None = documento anterior a Shellingo; se inicia con rachaActual
    diasCaparazon = IntField(default=None, min_value=0, null=True)
    congeladores = IntField(default=0, min_value=0)

    # Días recientes que contaron para la racha y días cubiertos por un congelador
    # (para la tira semanal; se guardan solo los últimos DIAS_GUARDADOS)
    diasRacha = ListField(DateTimeField(), default=list)
    diasCongelados = ListField(DateTimeField(), default=list)

    # Timestamps
    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    # Configuración de la colección MongoDB
    meta = {
        'collection': 'rachas',
        'indexes': ['usuario_id', 'ultimaActividad']
    }

    def __str__(self) -> str:
        return f"Racha de usuario {self.usuario_id}: {self.rachaActual} días"

    @classmethod
    def de_usuario(cls, usuario_id: str) -> 'Racha':
        """
        Obtiene la racha del usuario (o la crea).

        Se reconstruye desde el documento crudo porque hay documentos antiguos
        con campos que el modelo ya no declara.
        """
        datos = get_db().rachas.find_one({'usuario_id': usuario_id})
        if not datos:
            racha = cls(usuario_id=usuario_id)
            racha.save()
            return racha

        racha = cls(**{k: v for k, v in datos.items() if k in cls._fields and k != 'id'})
        racha.id = datos['_id']
        return racha

    def estado_caparazon(self) -> EstadoCaparazon:
        # Documentos anteriores a Shellingo: el caparazón arranca con la racha
        dias = self.rachaActual if self.diasCaparazon is None else self.diasCaparazon
        return EstadoCaparazon(self.rachaActual, dias, self.congeladores)

    def dias_perdidos(self, hoy) -> int:
        """Días completos sin aprender entre la última actividad y hoy."""
        return (hoy - self.ultimaActividad.date()).days - 1 if self.ultimaActividad else 0

    def actualizar_racha(self) -> dict:
        """
        Registra el día de aprendizaje de hoy en la racha y el caparazón.

        Las reglas (congeladores, bajar de caparazón) están en caparazon.py.

        Returns:
            dict: Info sobre la actualización (rachaAnterior, rachaActual, etc.)
        """
        ahora = datetime.utcnow()
        hoy = ahora.date()
        racha_anterior = self.rachaActual
        primera_vez = self.ultimaActividad is None

        if self.ultimaActividad and self.ultimaActividad.date() >= hoy:
            return {
                'rachaAnterior': racha_anterior,
                'rachaActual': self.rachaActual,
                'incremento': False,
                'mensaje': 'Ya estudiaste hoy'
            }

        estado, info = registrar_dia(self.estado_caparazon(), self.dias_perdidos(hoy))

        perdida = info['rachaRota']
        if self.ultimaActividad and not perdida and info['congeladoresUsados']:
            cubiertos = dias_cubiertos(self.ultimaActividad.date(), hoy)
            self.diasCongelados = _recientes(
                self.diasCongelados + [datetime.combine(d, datetime.min.time()) for d in cubiertos]
            )
        self.diasRacha = _recientes(self.diasRacha + [datetime.combine(hoy, datetime.min.time())])
        self.rachaActual = estado.racha
        self.diasCaparazon = estado.dias_caparazon
        self.congeladores = estado.congeladores
        self.rachaMaxima = max(self.rachaMaxima, self.rachaActual)
        self.ultimaActividad = ahora
        self.updatedAt = ahora
        self.save()

        return {
            'rachaAnterior': racha_anterior,
            'rachaActual': self.rachaActual,
            'incremento': not perdida,
            'nuevo': primera_vez,
            'perdida': perdida,
            **info,
        }


class Habito(EmbeddedDocument):
    """Un hábito diario del usuario (reglas en habitos.py)."""
    id = StringField(required=True)
    titulo = StringField(required=True, max_length=MAX_TITULO)
    detalle = StringField(default='', max_length=MAX_DETALLE)
    tipo = StringField(required=True, choices=(MANUAL, LECCIONES))
    # lecciones necesarias (solo tipo 'lecciones'); 'meta' está reservado en mongoengine
    metaLecciones = IntField(default=0, min_value=0)


class DiaHabitos(EmbeddedDocument):
    """Lo que el usuario hizo un día: hábitos marcados (id -> hora) y lecciones completadas."""
    fecha = DateTimeField(required=True)
    completados = DictField(default=dict)
    lecciones = IntField(default=0, min_value=0)


class PlanHabitos(Document):
    """
    Hábitos diarios de un usuario. Cuando todos los de hoy están hechos,
    se registra el día en la racha (Racha.actualizar_racha).
    """
    usuario_id = StringField(required=True, unique=True)
    habitos = ListField(EmbeddedDocumentField(Habito), default=list)
    dias = ListField(EmbeddedDocumentField(DiaHabitos), default=list)

    meta = {'collection': 'habitos'}

    @classmethod
    def de_usuario(cls, usuario_id: str) -> 'PlanHabitos':
        plan = cls.objects(usuario_id=usuario_id).first()
        if not plan:
            plan = cls(
                usuario_id=usuario_id,
                habitos=[Habito(id=nuevo_id(), **h) for h in HABITOS_INICIALES],
            )
            plan.save()
        return plan

    def dia(self, hoy) -> DiaHabitos:
        """El registro de hoy (se crea si no existe; se guardan solo los últimos días)."""
        fecha = datetime.combine(hoy, datetime.min.time())
        for dia in self.dias:
            if dia.fecha == fecha:
                return dia
        nuevo = DiaHabitos(fecha=fecha)
        self.dias = sorted(self.dias + [nuevo], key=lambda d: d.fecha)[-DIAS_GUARDADOS:]
        return nuevo

    def todos_hechos(self, hoy) -> bool:
        dia = self.dia(hoy)
        return todos_hechos(self.habitos, dia.completados, dia.lecciones)

    def marcar(self, habito_id: str, hecho: bool, racha: Racha) -> None:
        """Marca o desmarca un hábito manual de hoy. Lanza ValueError si no se puede."""
        habito = next((h for h in self.habitos if h.id == habito_id), None)
        if habito is None:
            raise LookupError('Habit not found.')
        if habito.tipo != MANUAL:
            raise ValueError('This habit completes itself when you finish lessons.')

        dia = self.dia(datetime.utcnow().date())
        if hecho:
            dia.completados.setdefault(habito_id, datetime.utcnow().isoformat() + 'Z')
        else:
            dia.completados.pop(habito_id, None)
        self._guardar_y_registrar(racha)

    def sumar_leccion(self, racha: Racha) -> None:
        """Una lección completada hoy cuenta para el hábito de lecciones."""
        dia = self.dia(datetime.utcnow().date())
        dia.lecciones += 1
        habito = next((h for h in self.habitos if h.tipo == LECCIONES), None)
        if habito and dia.lecciones >= habito.metaLecciones:
            dia.completados.setdefault(habito.id, datetime.utcnow().isoformat() + 'Z')
        self._guardar_y_registrar(racha)

    def reemplazar(self, datos, racha: Racha) -> None:
        """Reemplaza los hábitos por los editados. Lanza ValueError si no son válidos."""
        limpios = validar_habitos(datos, {h.id for h in self.habitos})
        self.habitos = [Habito(**h) for h in limpios]
        dia = self.dia(datetime.utcnow().date())
        ids = {h.id for h in self.habitos}
        dia.completados = {k: v for k, v in dia.completados.items() if k in ids}
        self._guardar_y_registrar(racha)

    def _guardar_y_registrar(self, racha: Racha) -> None:
        self.save()
        # actualizar_racha ya ignora el segundo registro del mismo día
        if self.todos_hechos(datetime.utcnow().date()):
            racha.actualizar_racha()
