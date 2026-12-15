import * as THREE from "three";
import type { TerrariumFood } from "./terrarium";

/**
 * Rutina automática del caracol en su terrario: va hasta la comida que haya,
 * se la come, descansa y busca la siguiente. La comida vuelve a crecer sola.
 * El usuario no tiene que alimentarlo.
 */

/** Velocidad de caracol, en unidades por segundo */
const CRAWL_SPEED = 0.45;
const TURN_SPEED = 1.6;
/** Distancia del centro del caracol a su boca, ya escalada */
const HEAD_REACH = 1.3;
const EAT_SECONDS = 3.5;
const REST_SECONDS = 2.5;
const REGROW_AFTER = 9;
const REGROW_SECONDS = 1.5;

type State =
  | { kind: "rest"; until: number }
  | { kind: "crawl"; food: number; stop: THREE.Vector3 }
  | { kind: "eat"; food: number; since: number };

/** El modelo mira hacia +x; devuelve el giro en y que apunta de `from` a `to`. */
const headingTowards = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(-(to.z - from.z), to.x - from.x);

const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createSnailRoutine(snail: THREE.Object3D, foods: TerrariumFood[]) {
  // Escala original de cada comida, para encogerla al comer y hacerla crecer después
  const fullScale = foods.map(({ object }) => object.scale.clone());
  const eatenAt = foods.map((): number | null => null);
  const meals = foods.map(() => 0);
  let state: State = { kind: "rest", until: 1.5 };
  let previous = 0;

  const isAvailable = (index: number) => eatenAt[index] === null;

  /** La comida disponible que menos ha probado; a igualdad, la más cercana. Así recorre todo el terrario. */
  const pickFood = () => {
    let best = -1;
    foods.forEach(({ spot }, index) => {
      if (!isAvailable(index)) return;
      if (
        best < 0 ||
        meals[index] < meals[best] ||
        (meals[index] === meals[best] && spot.distanceTo(snail.position) < foods[best].spot.distanceTo(snail.position))
      ) {
        best = index;
      }
    });
    return best;
  };

  const startCrawl = (food: number): State => {
    const target = foods[food].spot;
    const flat = new THREE.Vector3(target.x, snail.position.y, target.z);
    const direction = flat.clone().sub(snail.position).normalize();
    return { kind: "crawl", food, stop: flat.sub(direction.multiplyScalar(HEAD_REACH)) };
  };

  return (time: number) => {
    const delta = Math.min(0.1, time - previous);
    previous = time;

    // La comida comida vuelve a crecer al cabo de un rato
    foods.forEach(({ object }, index) => {
      const eaten = eatenAt[index];
      if (eaten === null) return;
      const growth = (time - eaten - REGROW_AFTER) / REGROW_SECONDS;
      object.visible = growth > 0;
      object.scale.copy(fullScale[index]).multiplyScalar(THREE.MathUtils.clamp(growth, 0.001, 1));
      if (growth >= 1) eatenAt[index] = null;
    });

    if (state.kind === "rest") {
      if (time < state.until) return;
      const food = pickFood();
      state = food >= 0 ? startCrawl(food) : { kind: "rest", until: time + REST_SECONDS };
      return;
    }

    if (state.kind === "crawl") {
      if (!isAvailable(state.food)) {
        state = { kind: "rest", until: time };
        return;
      }
      const wanted = headingTowards(snail.position, state.stop);
      const turn = angleDelta(snail.rotation.y, wanted);
      snail.rotation.y += THREE.MathUtils.clamp(turn, -TURN_SPEED * delta, TURN_SPEED * delta);
      // Solo avanza cuando ya casi mira hacia la comida
      if (Math.abs(turn) < 0.5) {
        const toStop = new THREE.Vector3(state.stop.x - snail.position.x, 0, state.stop.z - snail.position.z);
        const step = Math.min(toStop.length(), CRAWL_SPEED * delta);
        if (step < 1e-3) {
          // Último ajuste para mirar de frente a la comida
          snail.rotation.y = headingTowards(snail.position, foods[state.food].spot);
          state = { kind: "eat", food: state.food, since: time };
          return;
        }
        // Avance en "olas", como un caracol de verdad
        const pulse = 0.6 + 0.4 * Math.sin(time * 5);
        snail.position.addScaledVector(toStop.normalize(), step * pulse);
      }
      return;
    }

    // Comiendo: la comida se encoge a mordiscos
    const progress = (time - state.since) / EAT_SECONDS;
    const bites = Math.ceil(progress * 5) / 5;
    foods[state.food].object.scale.copy(fullScale[state.food]).multiplyScalar(Math.max(0.001, 1 - bites));
    if (progress >= 1) {
      foods[state.food].object.visible = false;
      eatenAt[state.food] = time;
      meals[state.food] += 1;
      state = { kind: "rest", until: time + REST_SECONDS };
    }
  };
}
