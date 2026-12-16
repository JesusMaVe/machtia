"""
Modelos de autenticación usando Mongoengine (ODM para MongoDB)
"""
from mongoengine import Document, StringField, IntField, ListField, DateTimeField, EmailField
from datetime import datetime
import bcrypt


class Usuario(Document):
    """
    Modelo de Usuario para la aplicación de aprendizaje de Náhuatl.

    Campos:
        email (str): Email único del usuario
        nombre (str): Nombre completo del usuario
        password (str): Contraseña hasheada con bcrypt
        leccionesCompletadas (list): Lista de IDs de lecciones completadas
        leccionActual (int): ID de la lección actual
        createdAt (datetime): Fecha de creación del usuario
    """

    # Campos requeridos
    email = EmailField(required=True, unique=True)
    nombre = StringField(required=True, max_length=100)
    password = StringField(required=True)

    # SEGURIDAD: Sistema de roles para control de acceso (RBAC)
    # - estudiante: Usuario normal, solo puede ver y completar lecciones
    # - profesor: Puede crear y editar lecciones/niveles
    # - admin: Acceso total (crear, editar, eliminar)
    rol = StringField(
        required=True,
        default='estudiante',
        choices=['estudiante', 'profesor', 'admin']
    )

    # Campos de progreso
    leccionesCompletadas = ListField(IntField(), default=list)
    leccionActual = IntField(default=1)

    # Progreso de niveles
    nivelesCompletados = ListField(IntField(), default=list)
    nivelActual = IntField(default=1)

    # Campos de tiempo
    createdAt = DateTimeField(default=datetime.utcnow)

    # Configuración de la colección MongoDB
    meta = {
        'collection': 'usuarios',
        'indexes': [
            'email',
            'leccionActual',
            'nivelActual'
        ]
    }

    @classmethod
    def desde_documento(cls, datos: dict) -> 'Usuario':
        """
        Reconstruye un Usuario desde el documento crudo de MongoDB.

        Ignora campos que el modelo ya no declara (p. ej. 'tomin' y 'vidas' en usuarios antiguos).
        """
        usuario = cls(**{k: v for k, v in datos.items() if k in cls._fields and k != 'id'})
        usuario.id = datos['_id']
        return usuario

    def __str__(self) -> str:
        """Representación en string del usuario"""
        return f"{self.nombre} ({self.email})"

    def set_password(self, raw_password: str) -> None:
        """
        Hashea y almacena la contraseña usando bcrypt.

        Args:
            raw_password (str): Contraseña en texto plano
        """
        hashed = bcrypt.hashpw(raw_password.encode('utf-8'), bcrypt.gensalt())
        self.password = hashed.decode('utf-8')

    def check_password(self, raw_password: str) -> bool:
        """
        Verifica si la contraseña proporcionada coincide con la almacenada.

        Args:
            raw_password (str): Contraseña en texto plano a verificar

        Returns:
            bool: True si la contraseña es correcta, False en caso contrario
        """
        return bcrypt.checkpw(
            raw_password.encode('utf-8'),
            self.password.encode('utf-8')
        )

    def completar_leccion(self, leccion_id: int) -> None:
        """
        Marca una lección como completada.

        Args:
            leccion_id (int): ID de la lección completada
        """
        if leccion_id not in self.leccionesCompletadas:
            self.leccionesCompletadas.append(leccion_id)

            # Avanzar a la siguiente lección si corresponde
            if leccion_id == self.leccionActual:
                self.leccionActual = leccion_id + 1

            self.save()

    def completar_nivel(self, nivel_id: int) -> None:
        """
        Marca un nivel como completado y avanza al siguiente.

        Args:
            nivel_id (int): ID del nivel completado
        """
        if nivel_id not in self.nivelesCompletados:
            self.nivelesCompletados.append(nivel_id)

            # Avanzar al siguiente nivel si corresponde
            if nivel_id == self.nivelActual:
                self.nivelActual = nivel_id + 1

            self.save()

    def puede_acceder_nivel(self, nivel_id: int) -> bool:
        """
        Verifica si el usuario puede acceder a un nivel específico.

        Un usuario puede acceder a un nivel si:
        - Es el nivel actual
        - Ya lo completó antes
        - Es un nivel anterior al actual

        Args:
            nivel_id (int): ID del nivel a verificar

        Returns:
            bool: True si puede acceder, False si está bloqueado
        """
        return nivel_id <= self.nivelActual
