import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  SHELL_THEMES,
  type ShellDecoration,
  type ShellOutline,
  type ShellTheme,
  type ShellThemeId,
} from "./shellThemes";
import { createSnailRoutine } from "./snailRoutine";
import { loadTerrarium, type DecorId, type TerrariumBuild } from "./terrarium";

// Ojos y sonrisa usan el azul profundo de la interfaz
const INK = "#166088";
// Modelo hecho en Blender (fuente: design/shellingo.blend)
const SNAIL_MODEL_URL = "/models/snail.glb";
// El pie del caracol queda a esta altura bajo el origen (el terrario cuenta con ello)
const FOOT_DEPTH = 1.7;

interface SnailSceneProps {
  /** Anillos ganados en el caparazón actual */
  rings: number;
  /** Anillos totales del caparazón */
  totalRings: number;
  /** Caparazón actual (cambia con el tiempo y el aprendizaje) */
  shell?: ShellThemeId;
  /** Color del cuerpo elegido por el usuario */
  bodyColor?: string;
  /** Hábitat: el caracol solo, o dentro de su terrario */
  habitat?: "none" | "terrarium";
  /** Decoración del terrario elegida por el usuario */
  decor?: DecorId[];
  className?: string;
}

let modelPromise: Promise<THREE.Group> | null = null;
/** Descarga el modelo una sola vez; cada escena usa su propia copia. */
function loadSnailModel() {
  modelPromise ??= new GLTFLoader().loadAsync(SNAIL_MODEL_URL).then((gltf) => gltf.scene);
  modelPromise.catch(() => (modelPromise = null));
  return modelPromise;
}

function toonGradient() {
  const data = new Uint8Array([90, 170, 255]);
  const texture = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Pinta el caparazón por anillos. En el modelo, uv.x es la posición a lo largo de la espiral
 * visible (0 = centro, 1 = abertura), así que el anillo de un vértice es floor(uv.x * totalRings).
 */
function paintShell(geometry: THREE.BufferGeometry, rings: number, totalRings: number, theme: ShellTheme) {
  const stops = theme.stops.map((stop) => new THREE.Color(stop));
  const bandColor = (band: number) => {
    // Recorre el degradado y oscurece un anillo sí y otro no para que se lean los anillos
    const position = (band / Math.max(1, totalRings - 1)) * (stops.length - 1);
    const index = Math.min(stops.length - 2, Math.floor(position));
    const color = stops[index].clone().lerp(stops[index + 1] ?? stops[index], position - index);
    return band % 2 ? color.multiplyScalar(0.82) : color;
  };
  const newest = new THREE.Color(theme.newest);
  const pending = new THREE.Color(theme.pending);
  const star = new THREE.Color("#FFFFFF");
  // Pseudoaleatorio determinista para que las estrellas no cambien entre renders
  const random = (n: number) => {
    const x = Math.sin(n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  const uv = geometry.attributes.uv;
  const colors = new Float32Array(uv.count * 3);
  for (let index = 0; index < uv.count; index++) {
    const band = Math.min(totalRings - 1, Math.floor(uv.getX(index) * totalRings));
    let color = band >= rings ? pending : band === rings - 1 ? newest : bandColor(band);
    if (theme.sparkle && band < rings && random(index) < theme.sparkle) color = star;
    color.toArray(colors, index * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

/** Prepara una copia del modelo: materiales toon, colores del usuario y antenas animables. */
function buildSnail(
  model: THREE.Group,
  rings: number,
  totalRings: number,
  theme: ShellTheme,
  bodyColor: string,
  gradientMap: THREE.Texture
) {
  const snail = model.clone(true);
  const materials = {
    body: new THREE.MeshToonMaterial({ color: bodyColor, gradientMap }),
    shell: new THREE.MeshToonMaterial({
      vertexColors: true,
      gradientMap,
      side: THREE.DoubleSide,
      emissive: theme.emissive ?? "#000000",
    }),
    white: new THREE.MeshToonMaterial({ color: "#FFFFFF", gradientMap }),
    ink: new THREE.MeshToonMaterial({ color: INK, gradientMap }),
  };

  let shell: THREE.Mesh | undefined;
  snail.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const name = object.name;
    if (name.startsWith("SnailShell")) {
      object.geometry = object.geometry.clone(); // los colores son por escena
      paintShell(object.geometry, rings, totalRings, theme);
      object.material = materials.shell;
      shell = object;
    } else if (name.startsWith("Eye") || name.startsWith("Glint")) {
      object.material = materials.white;
    } else if (name.startsWith("Pupil") || name.startsWith("Smile")) {
      object.material = materials.ink;
    } else {
      object.material = materials.body;
    }
  });

  // Centrar en x y dejar el pie a FOOT_DEPTH bajo el origen
  const box = new THREE.Box3().setFromObject(snail);
  snail.position.set(-(box.min.x + box.max.x) / 2, -FOOT_DEPTH - box.min.y, 0);
  const root = new THREE.Group();
  root.add(snail);
  root.updateMatrixWorld(true);

  // Cada antena (tallo, ojo, pupila, brillo) gira sobre su base
  const stalks = (["L", "R"] as const).map((side) => {
    const parts = ["Stalk", "Eye", "Pupil", "Glint"]
      .map((part) => root.getObjectByName(part + side))
      .filter((part): part is THREE.Object3D => !!part);
    const stalkBox = new THREE.Box3().setFromObject(parts[0]);
    const pivot = new THREE.Group();
    pivot.position.set((stalkBox.min.x + stalkBox.max.x) / 2, stalkBox.min.y, (stalkBox.min.z + stalkBox.max.z) / 2);
    root.add(pivot);
    pivot.updateMatrixWorld(true);
    parts.forEach((part) => pivot.attach(part));
    return pivot;
  });

  // Silueta del caparazón para los adornos del tema (aprox. circular alrededor de su centro)
  const shellBox = new THREE.Box3().setFromObject(shell ?? root);
  const center = shellBox.getCenter(new THREE.Vector3());
  const size = shellBox.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.y) / 2;
  const outline: ShellOutline = {
    radius,
    rim: (angle, out = 1) => new THREE.Vector3(Math.cos(angle) * radius * out, Math.sin(angle) * radius * out, 0),
  };

  return { root, stalks, shellCenter: center, outline };
}

/**
 * Caracol 3D de Shellingo. El caparazón muestra el progreso: cada día de racha
 * pinta un anillo nuevo desde el centro de la espiral hacia afuera.
 */
export function SnailScene({
  rings,
  totalRings,
  shell = "classic",
  bodyColor = "#DBE9EE",
  habitat = "none",
  decor = [],
  className,
}: SnailSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    if (habitat === "terrarium") {
      camera.position.set(0, 5.2, 19);
      camera.lookAt(0, 3, 0);
    } else {
      camera.position.set(0.4, 0.9, 11);
      camera.lookAt(0, 0, 0);
    }

    scene.add(new THREE.AmbientLight("#ffffff", 1.4));
    const key = new THREE.DirectionalLight("#ffffff", 2.2);
    key.position.set(-3, 5, 6);
    scene.add(key);

    const gradientMap = toonGradient();
    const theme = SHELL_THEMES[shell] ?? SHELL_THEMES.classic;
    const snail = new THREE.Group();
    let stalks: THREE.Group[] = [];
    let decorations: ShellDecoration[] = [];
    let disposed = false;
    // Se dibuja en cuanto el modelo está listo
    let start: () => void = () => {};

    loadSnailModel()
      .then((model) => {
        if (disposed) return;
        const built = buildSnail(model, rings, totalRings, theme, bodyColor, gradientMap);
        stalks = built.stalks;
        decorations = theme.decorate?.(built.outline, gradientMap) ?? [];
        const decorationGroup = new THREE.Group();
        decorationGroup.position.copy(built.shellCenter);
        decorations.forEach(({ object }) => decorationGroup.add(object));
        built.root.add(decorationGroup);
        snail.add(built.root);
        start();
      })
      .catch((error) => console.error("No se pudo cargar el caracol 3D", error));
    snail.rotation.set(0.12, -0.45, 0);

    let terrarium: TerrariumBuild | null = null;
    if (habitat === "terrarium") {
      loadTerrarium(decor, gradientMap)
        .then((loaded) => {
          if (disposed) return;
          terrarium = loaded;
          // El caracol pasea solo: la rutina mueve este contenedor por el terrario
          const holder = new THREE.Group();
          holder.position.copy(loaded.snailPosition);
          holder.rotation.y = snail.rotation.y;
          holder.scale.setScalar(loaded.snailScale);
          snail.rotation.y = 0;
          holder.add(snail);
          loaded.updates.push(createSnailRoutine(holder, loaded.foods));
          // Inclinación ligera: el terrario se ve un poco desde arriba
          loaded.group.rotation.x = 0.06;
          loaded.group.add(holder);
          scene.add(loaded.group);
          start();
        })
        .catch((error) => console.error("No se pudo cargar el terrario 3D", error));
    } else {
      scene.add(snail);
    }

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      renderer.setSize(clientWidth, clientHeight, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = clientWidth / Math.max(1, clientHeight);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let frame = 0;
    const render = () => {
      const time = clock.getElapsedTime();
      const sceneUpdates = [...decorations.map(({ update }) => update), ...(terrarium?.updates ?? [])];
      if (!reduceMotion) {
        // Solo, el caracol se balancea en su sitio; en el terrario se mueve su rutina
        if (habitat === "none") {
          snail.position.y = Math.sin(time * 1.6) * 0.05;
          snail.rotation.y = -0.45 + Math.sin(time * 0.5) * 0.12;
        }
        sceneUpdates.forEach((update) => update?.(time));
        stalks.forEach((stalk, i) => {
          stalk.rotation.z = Math.sin(time * 2.2 + i * 1.3) * 0.12;
        });
      }
      // Movimiento reducido: un solo fotograma quieto, sin rutina
      if (reduceMotion) decorations.forEach(({ update }) => update?.(1));
      renderer.render(scene, camera);
      if (!reduceMotion) frame = requestAnimationFrame(render);
    };
    render();
    start = () => {
      if (reduceMotion) render();
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      gradientMap.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [rings, totalRings, shell, bodyColor, habitat, decor.join(",")]);

  return (
    <div
      ref={containerRef}
      className={className}
      role="img"
      aria-label={`Your snail: ${(SHELL_THEMES[shell] ?? SHELL_THEMES.classic).name}, ${rings} of ${totalRings} rings`}
    />
  );
}
