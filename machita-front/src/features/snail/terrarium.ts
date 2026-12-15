import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Terrario: el hogar del caracol. La comida crece sola y el caracol se la come
 * por su cuenta; el usuario solo elige la decoración. Modelo hecho en Blender
 * (fuente: design/shellingo.blend, colección "Terrarium").
 */
export type FoodId = "lettuce" | "strawberry" | "cucumber" | "mushroom";
export type DecorId = "arch" | "crystal" | "lantern" | "cottage";

export const DECOR: Record<DecorId, { id: DecorId; name: string }> = {
  cottage: { id: "cottage", name: "Tiny cottage" },
  crystal: { id: "crystal", name: "Crystal cluster" },
  lantern: { id: "lantern", name: "Lantern" },
  arch: { id: "arch", name: "Stone arch" },
};

export interface TerrariumFood {
  object: THREE.Object3D;
  spot: THREE.Vector3;
}

export interface TerrariumBuild {
  group: THREE.Group;
  /** Posición y escala inicial del caracol dentro del terrario */
  snailPosition: THREE.Vector3;
  snailScale: number;
  /** Comida que el caracol puede ir a comer */
  foods: TerrariumFood[];
  updates: ((time: number) => void)[];
}

const TERRARIUM_MODEL_URL = "/models/terrarium.glb";
const SOIL_TOP = 1.15;

/** Dónde crece cada comida: delante, en el terreno por el que pasea el caracol */
const FOOD_SPOTS: Record<FoodId, THREE.Vector3> = {
  strawberry: new THREE.Vector3(2.7, SOIL_TOP, 1.6),
  lettuce: new THREE.Vector3(-2.9, SOIL_TOP, 1.9),
  cucumber: new THREE.Vector3(1.4, SOIL_TOP, 2.6),
  mushroom: new THREE.Vector3(-1.4, SOIL_TOP, 2.7),
};

/** Cada decoración tiene su sitio, lejos del camino del caracol */
const DECOR_SPOTS: Record<DecorId, THREE.Vector3> = {
  cottage: new THREE.Vector3(-3.1, SOIL_TOP, -0.5),
  crystal: new THREE.Vector3(-1.6, SOIL_TOP, -1.2),
  lantern: new THREE.Vector3(3.5, SOIL_TOP, 0.4),
  arch: new THREE.Vector3(2.1, SOIL_TOP, -0.9),
};

let modelPromise: Promise<THREE.Group> | null = null;
/** Descarga el modelo una sola vez; cada escena usa su propia copia. */
function loadTerrariumModel() {
  modelPromise ??= new GLTFLoader().loadAsync(TERRARIUM_MODEL_URL).then((gltf) => gltf.scene);
  modelPromise.catch(() => (modelPromise = null));
  return modelPromise;
}

/** Cambia los materiales de Blender por toon (mismo color), vidrio para la cúpula y blanco plano para el brillo. */
function stylize(root: THREE.Object3D, gradientMap: THREE.Texture) {
  const toonByMaterial = new Map<string, THREE.Material>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (object.name.startsWith("Dome")) {
      object.material = new THREE.MeshPhysicalMaterial({
        color: "#DBE9EE",
        transparent: true,
        opacity: 0.16,
        roughness: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      object.renderOrder = 1; // el vidrio se dibuja encima del contenido
      return;
    }
    if (object.name.startsWith("Glint")) {
      object.material = new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.75 });
      object.renderOrder = 2;
      return;
    }
    const source = object.material as THREE.MeshStandardMaterial;
    let toon = toonByMaterial.get(source.uuid);
    if (!toon) {
      toon = new THREE.MeshToonMaterial({ color: source.color, gradientMap });
      toonByMaterial.set(source.uuid, toon);
    }
    object.material = toon;
  });
}

/** Carga el terrario con la decoración elegida por el usuario. */
export async function loadTerrarium(decor: DecorId[], gradientMap: THREE.Texture): Promise<TerrariumBuild> {
  const group = (await loadTerrariumModel()).clone(true);
  stylize(group, gradientMap);
  const updates: ((time: number) => void)[] = [];

  // Las plantas se mecen sobre su base
  group.children
    .filter((child) => child.name.startsWith("Plant_"))
    .forEach((plant, i) => {
      updates.push((t) => {
        plant.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.05;
      });
    });

  // La comida crece en su sitio; el caracol se la come y vuelve a crecer
  const foods = (Object.keys(FOOD_SPOTS) as FoodId[]).flatMap((id) => {
    const object = group.getObjectByName(`Food_${id}`);
    if (!object) return [];
    object.position.copy(FOOD_SPOTS[id]);
    return [{ object, spot: FOOD_SPOTS[id] }];
  });

  // La decoración viene en el modelo; solo se queda la elegida
  (Object.keys(DECOR) as DecorId[]).forEach((id) => {
    const object = group.getObjectByName(`Decor_${id}`);
    if (!object) return;
    // Oculta en vez de quitarla: así se libera junto con la escena
    object.visible = decor.includes(id);
    object.position.copy(DECOR_SPOTS[id]);
  });

  return {
    group,
    snailPosition: new THREE.Vector3(0.2, SOIL_TOP + 1.7 * 0.78, 0.9),
    snailScale: 0.78,
    foods,
    updates,
  };
}
