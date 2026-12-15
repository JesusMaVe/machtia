import * as THREE from "three";

/**
 * Caparazones de Shellingo. Cada uno se llena anillo por anillo; al completarlo,
 * el caparazón se transforma en el siguiente. A diferencia de la interfaz
 * (solo 5 azules), los caparazones pueden usar cualquier color.
 */
export type ShellThemeId = "classic" | "ice" | "air" | "fire" | "galactic";

/** Adorno animado alrededor del caparazón. `update` recibe el tiempo en segundos. */
export interface ShellDecoration {
  object: THREE.Object3D;
  update?: (time: number) => void;
}

export interface ShellTheme {
  id: ShellThemeId;
  name: string;
  /** Degradado que recorren los anillos ganados, del centro hacia afuera */
  stops: string[];
  /** Anillo más reciente */
  newest: string;
  /** Anillos aún sin ganar */
  pending: string;
  /** Brillo propio del caparazón (fuego, galaxia) */
  emissive?: string;
  /** Probabilidad de que un vértice sea una estrella (galáctico) */
  sparkle?: number;
  /** Adornos alrededor del caparazón, en coordenadas relativas a su centro */
  decorate?: (shell: ShellOutline, gradientMap: THREE.Texture) => ShellDecoration[];
}

/** Silueta del caparazón: la espiral no es un círculo, su borde depende del ángulo. */
export interface ShellOutline {
  /** Radio exterior máximo */
  radius: number;
  /** Punto del borde a un ángulo (0 = derecha, π/2 = arriba), escalado por `out` */
  rim: (angle: number, out?: number) => THREE.Vector3;
}

const toon = (color: string, gradientMap: THREE.Texture, extra: THREE.MeshToonMaterialParameters = {}) =>
  new THREE.MeshToonMaterial({ color, gradientMap, ...extra });

export const SHELL_THEMES: Record<ShellThemeId, ShellTheme> = {
  classic: {
    id: "classic",
    name: "Spiral Shell",
    stops: ["#4A6FA5", "#4F6D7A"],
    newest: "#DBE9EE",
    pending: "#C0D6DF",
  },

  ice: {
    id: "ice",
    name: "Ice Shell",
    stops: ["#2E6FD8", "#5FB4F2", "#A8E6FF", "#E8FBFF"],
    newest: "#FFFFFF",
    pending: "#C9D6E3",
    decorate: ({ rim }, gradientMap) => {
      const crystal = toon("#BFF2FF", gradientMap, { transparent: true, opacity: 0.92 });
      return [-0.15, 0.35, 0.8, 1.25, 1.75, 2.2].map((angle, i) => {
        const height = 0.45 + (i % 2) * 0.3;
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), crystal);
        mesh.scale.set(0.8, height / 0.2, 0.8);
        mesh.position.copy(rim(angle, 0.92));
        mesh.rotation.z = angle - Math.PI / 2;
        return {
          object: mesh,
          update: (t) => {
            mesh.rotation.y = t * 0.6 + i;
          },
        };
      });
    },
  },

  air: {
    id: "air",
    name: "Air Shell",
    stops: ["#7FD8C9", "#B9F0E1", "#E3E7FF", "#FFFFFF"],
    newest: "#FFF7C2",
    pending: "#D4DCE3",
    decorate: ({ radius, rim }, gradientMap) => {
      const wind = toon("#FFFFFF", gradientMap, { transparent: true, opacity: 0.7 });
      const rings = [0, 1].map((i) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * (1.25 + i * 0.18), 0.035, 8, 96), wind);
        ring.rotation.set(1.2 + i * 0.25, 0.3 - i * 0.6, 0);
        return { object: ring, update: (t: number) => (ring.rotation.z = t * (0.5 + i * 0.3)) };
      });
      const puffs = [1.75, 2.9].map((angle, i) => {
        const cloud = new THREE.Group();
        const puff = toon("#FFFFFF", gradientMap);
        [
          [0, 0, 0.32],
          [0.32, -0.05, 0.24],
          [-0.3, -0.06, 0.22],
        ].forEach(([x, y, r]) => {
          const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), puff);
          ball.position.set(x, y, 0);
          cloud.add(ball);
        });
        const base = rim(angle, 1.35);
        cloud.position.copy(base);
        return {
          object: cloud,
          update: (t: number) => (cloud.position.y = base.y + Math.sin(t * 1.2 + i * 2) * 0.12),
        };
      });
      return [...rings, ...puffs];
    },
  },

  fire: {
    id: "fire",
    name: "Fire Shell",
    stops: ["#7A0F1E", "#D7261E", "#FF6A13", "#FFB000", "#FFE45C"],
    newest: "#FFF4B8",
    pending: "#5B4A4A",
    emissive: "#3A0A00",
    decorate: ({ rim }) => {
      const outer = new THREE.MeshBasicMaterial({ color: "#FF6A13" });
      const inner = new THREE.MeshBasicMaterial({ color: "#FFD23F" });
      return [0.25, 0.7, 1.15, 1.6, 2.05, 2.5].map((angle, i) => {
        const flame = new THREE.Group();
        const big = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.75, 16), outer);
        const small = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 12), inner);
        big.position.y = 0.3;
        small.position.set(0, 0.2, 0.08);
        flame.add(big, small);
        flame.position.copy(rim(angle, 0.9));
        flame.rotation.z = angle - Math.PI / 2;
        return {
          object: flame,
          update: (t) => {
            const flicker = 1 + Math.sin(t * 9 + i * 1.7) * 0.18;
            flame.scale.set(1, flicker, 1);
          },
        };
      });
    },
  },

  galactic: {
    id: "galactic",
    name: "Galactic Shell",
    stops: ["#140A3D", "#3B1E8C", "#7B2FBF", "#D94BB5", "#38D1E0"],
    newest: "#FFFFFF",
    pending: "#2A2A3D",
    emissive: "#120630",
    sparkle: 0.025,
    decorate: ({ radius, rim }, gradientMap) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 1.15, radius * 1.4, 96),
        new THREE.MeshBasicMaterial({ color: "#E7B8FF", transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      ring.rotation.set(1.25, 0.35, 0);

      const planet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), toon("#38D1E0", gradientMap));
      const starMaterial = new THREE.MeshBasicMaterial({ color: "#FFF6C9" });
      const stars = [0.4, 1.4, 2.6, 3.6].map((angle, i) => {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), starMaterial);
        star.position.copy(rim(angle, 1.45 + (i % 2) * 0.15));
        return {
          object: star,
          update: (t: number) => star.scale.setScalar(0.7 + Math.abs(Math.sin(t * 2 + i)) * 0.8),
        };
      });

      return [
        { object: ring },
        {
          object: planet,
          update: (t) => {
            const orbit = t * 0.8 + 2.4;
            planet.position.set(Math.cos(orbit) * radius * 1.3, Math.sin(orbit) * radius * 0.35, Math.sin(orbit) * 0.8);
          },
        },
        ...stars,
      ];
    },
  },
};

/** Colores de cuerpo que el usuario puede elegir para su caracol */
export const BODY_COLORS = ["#DBE9EE", "#FFD6E0", "#FFE8A3", "#B8F2C8", "#D9C7FF", "#FFB38A"] as const;
