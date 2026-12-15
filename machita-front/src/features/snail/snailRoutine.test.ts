import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createSnailRoutine } from "./snailRoutine";

function setup() {
  const snail = new THREE.Object3D();
  snail.position.set(0, 2, 0);
  const near = new THREE.Object3D();
  const far = new THREE.Object3D();
  const foods = [
    { object: near, spot: new THREE.Vector3(3, 1, 0) },
    { object: far, spot: new THREE.Vector3(-4, 1, 3) },
  ];
  foods.forEach(({ object, spot }) => object.position.copy(spot));
  const update = createSnailRoutine(snail, foods);
  /** Avanza la rutina a 30 fps hasta `seconds` */
  let time = 0;
  const runUntil = (seconds: number) => {
    for (; time < seconds; time += 1 / 30) update(time);
  };
  return { snail, near, far, runUntil };
}

describe("createSnailRoutine", () => {
  it("crawls to the nearest food, facing it, and eats it", () => {
    const { snail, near, runUntil } = setup();
    runUntil(12);
    expect(near.visible).toBe(false);
    // Se paró con la boca junto a la comida, mirando hacia +x
    expect(snail.position.x).toBeCloseTo(3 - 1.3, 1);
    expect(snail.position.y).toBe(2);
  });

  it("moves on to the other food and the eaten one grows back", () => {
    const { snail, near, far, runUntil } = setup();
    runUntil(40);
    expect(far.visible).toBe(false);
    expect(snail.position.x).toBeLessThan(0);
    expect(near.visible).toBe(true);
    expect(near.scale.x).toBeCloseTo(1);
  });
});

describe("createSnailRoutine tour", () => {
  it("visits every food before repeating one", () => {
    const snail = new THREE.Object3D();
    const spots = [new THREE.Vector3(2, 0, 0), new THREE.Vector3(2.5, 0, 0.5), new THREE.Vector3(-3, 0, 2)];
    const foods = spots.map((spot) => ({ object: new THREE.Object3D(), spot }));
    const update = createSnailRoutine(snail, foods);
    const order: number[] = [];
    for (let time = 0; time < 90 && order.length < 3; time += 1 / 30) {
      const before = foods.map(({ object }) => object.visible);
      update(time);
      foods.forEach(({ object }, i) => before[i] && !object.visible && order.push(i));
    }
    expect([...order].sort()).toEqual([0, 1, 2]);
  });
});
