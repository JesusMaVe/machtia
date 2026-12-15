"""
Modelos de progreso usando Mongoengine (ODM para MongoDB)
"""
from mongoengine import Document, EmbeddedDocument, StringField, IntField, ListField, DateTimeField, EmbeddedDocumentField, BooleanField, DictField
from datetime import datetime, timedelta

from mongoengine.connection import get_db

from .caparazon import EstadoCaparazon, registrar_dia
from .habitos import (
    DIAS_GUARDADOS, HABITOS_INICIALES, LECCIONES, MANUAL, MAX_DETALLE, MAX_TITULO,
    dias_cubiertos, nuevo_id, todos_hechos, validar_habitos,
)


class ActividadDiaria(EmbeddedDocument):
    """
    Documento embebido que representa la actividad de un día específico.

    Campos:
        fecha (datetime): Fecha del día
        leccionesCompletadas (int): Número de lecciones completadas ese día
        tominsGanados (int): Tomins ganados ese día
        tiempoEstudio (int): Minutos de estudio ese día (estimado)
    """
    fecha = DateTimeField(required=True)
    leccionesCompletadas = IntField(default=0)
    tominsGanados = IntField(default=0)
    tiempoEstudio = IntField(default=0)  # en minutos

    def __str__(self) -> str:
        return f"{self.fecha.strftime('%Y-%m-%d')}: {self.leccionesCompletadas} lecciones"


class Logro(EmbeddedDocument):
    """
    Documento embebido que representa un logro/achievement desbloqueado.

    Campos:
        id (str): ID único del logro
        nombre (str): Nombre del logro
        descripcion (str): Descripción del logro
        icono (str): Emoji o URL del icono
        fechaDesbloqueo (datetime): Cuándo se desbloqueó
    """
    id = StringField(required=True)
    nombre = StringField(required=True)
    descripcion = StringField(required=True)
    icono = StringField(default="🏆")
    fechaDesbloqueo = DateTimeField(default=datetime.utcnow)

    def __str__(self) -> str:
        return f"{self.icono} {self.nombre}"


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
        diasActivos (list): Lista de actividades diarias
        logrosDesbloqueados (list): Lista de logros obtenidos
        totalLeccionesCompletadas (int): Total histórico de lecciones
        totalTominsGanados (int): Total histórico de tomins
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

    # Historial de actividad diaria
    diasActivos = ListField(EmbeddedDocumentField(ActividadDiaria), default=list)

    # Logros
    logrosDesbloqueados = ListField(EmbeddedDocumentField(Logro), default=list)

    # Estadísticas totales
    totalLeccionesCompletadas = IntField(default=0, min_value=0)
    totalTominsGanados = IntField(default=0, min_value=0)
    totalTiempoEstudio = IntField(default=0, min_value=0)  # en minutos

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

        campos = {k: v for k, v in datos.items() if k in cls._fields and k not in ('id', 'diasActivos', 'logrosDesbloqueados')}
        racha = cls(
            **campos,
            diasActivos=[ActividadDiaria(**d) for d in datos.get('diasActivos', [])],
            logrosDesbloqueados=[Logro(**l) for l in datos.get('logrosDesbloqueados', [])],
        )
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

    def registrar_actividad(self, lecciones_completadas: int = 1, tomins_ganados: int = 5, tiempo_estudio: int = 10):
        """
        Registra la actividad del día de hoy.

        Args:
            lecciones_completadas (int): Número de lecciones completadas hoy
            tomins_ganados (int): Tomins ganados hoy
            tiempo_estudio (int): Minutos de estudio (estimado)
        """
        hoy = datetime.utcnow().date()

        # Buscar si ya existe actividad de hoy
        actividad_hoy = None
        for actividad in self.diasActivos:
            if actividad.fecha.date() == hoy:
                actividad_hoy = actividad
                break

        # Si ya existe, actualizar
        if actividad_hoy:
            actividad_hoy.leccionesCompletadas += lecciones_completadas
            actividad_hoy.tominsGanados += tomins_ganados
            actividad_hoy.tiempoEstudio += tiempo_estudio
        else:
            # Crear nueva actividad
            nueva_actividad = ActividadDiaria(
                fecha=datetime.utcnow(),
                leccionesCompletadas=lecciones_completadas,
                tominsGanados=tomins_ganados,
                tiempoEstudio=tiempo_estudio
            )
            self.diasActivos.append(nueva_actividad)

        # Actualizar totales
        self.totalLeccionesCompletadas += lecciones_completadas
        self.totalTominsGanados += tomins_ganados
        self.totalTiempoEstudio += tiempo_estudio
        self.updatedAt = datetime.utcnow()

        self.save()

    def desbloquear_logro(self, logro_id: str, nombre: str, descripcion: str, icono: str = "🏆"):
        """
        Desbloquea un logro si no lo tiene ya.

        Args:
            logro_id (str): ID único del logro
            nombre (str): Nombre del logro
            descripcion (str): Descripción
            icono (str): Emoji o URL del icono

        Returns:
            bool: True si se desbloqueó (nuevo), False si ya lo tenía
        """
        # Verificar si ya tiene el logro
        for logro in self.logrosDesbloqueados:
            if logro.id == logro_id:
                return False

        # Desbloquear nuevo logro
        nuevo_logro = Logro(
            id=logro_id,
            nombre=nombre,
            descripcion=descripcion,
            icono=icono,
            fechaDesbloqueo=datetime.utcnow()
        )

        self.logrosDesbloqueados.append(nuevo_logro)
        self.updatedAt = datetime.utcnow()
        self.save()

        return True

    def verificar_logros_automaticos(self):
        """
        Verifica y desbloquea logros basados en estadísticas automáticamente.

        Logros disponibles (Beta - objetivos realistas):
        - primera_leccion: Completar primera lección
        - estudiante_dedicado: Completar 5 lecciones
        - racha_3: Mantener racha de 3 días
        - explorador: Completar lecciones de 2 temas diferentes
        - coleccionista: Acumular 50 tomins

        Returns:
            list: Lista de logros desbloqueados en esta verificación
        """
        logros_nuevos = []

        # Primera lección
        if self.totalLeccionesCompletadas >= 1:
            if self.desbloquear_logro(
                'primera_leccion',
                'Primera Lección',
                'Completa tu primera lección',
                '🎯'
            ):
                logros_nuevos.append('primera_leccion')

        # Estudiante dedicado - 5 lecciones
        if self.totalLeccionesCompletadas >= 5:
            if self.desbloquear_logro(
                'estudiante_dedicado',
                'Estudiante Dedicado',
                'Completa 5 lecciones',
                '📚'
            ):
                logros_nuevos.append('estudiante_dedicado')

        # Racha de 3 días
        if self.rachaActual >= 3:
            if self.desbloquear_logro(
                'racha_3',
                'Racha de 3 Días',
                'Estudia 3 días seguidos',
                '🔥'
            ):
                logros_nuevos.append('racha_3')

        # Explorador - completar lecciones de 2 temas diferentes
        # Verificar temas únicos de las lecciones completadas
        from mongoengine.connection import get_db
        db = get_db()

        # Obtener usuario para acceder a leccionesCompletadas
        usuario_data = db.usuarios.find_one({'_id': self.usuario_id})
        if usuario_data:
            temas_unicos = set()
            for leccion_id in usuario_data.get('leccionesCompletadas', []):
                leccion_data = db.lecciones.find_one({'_id': leccion_id})
                if leccion_data and 'tema' in leccion_data:
                    temas_unicos.add(leccion_data['tema'])

            if len(temas_unicos) >= 2:
                if self.desbloquear_logro(
                    'explorador',
                    'Explorador',
                    'Completa lecciones de 2 temas diferentes',
                    '🗺️'
                ):
                    logros_nuevos.append('explorador')

        # Coleccionista - 50 tomins
        if self.totalTominsGanados >= 50:
            if self.desbloquear_logro(
                'coleccionista',
                'Coleccionista',
                'Acumula 50 tomins',
                '💰'
            ):
                logros_nuevos.append('coleccionista')

        return logros_nuevos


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
