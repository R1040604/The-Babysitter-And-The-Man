import * as THREE from "three/webgpu";

export class Staircase extends THREE.Group {
  constructor({
    steps = 14,
    stepHeight = 0.10,
    stepDepth = 0.2,
    width = 0.55,
    landingDepth = 0.55,
  } = {}) {
    super();

    if (
      !Number.isInteger(steps) ||
      steps < 1 ||
      stepHeight <= 0 ||
      stepDepth <= 0 ||
      width <= 0 ||
      landingDepth <= 0
    ) {
      throw new RangeError("Staircase parameters must be positive.");
    }

    const treadMaterial = new THREE.MeshStandardMaterial({
      color: 0x9a744b,
      roughness: 0.75,
    });

    for (let index = 0; index < steps; index += 1) {
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(width, stepHeight, stepDepth),
        treadMaterial,
      );
      tread.position.set(
        0,
        (index + 0.5) * stepHeight,
        -index * stepDepth,
      );
      this.add(tread);
    }

    const landing = new THREE.Mesh(
      new THREE.BoxGeometry(
        width,
        stepHeight,
        landingDepth,
      ),
      treadMaterial,
    );
    landing.position.set(
      0,
      (steps - 0.5) * stepHeight,
      -(steps - 1) * stepDepth - landingDepth / 2,
    );
    this.add(landing);

    this.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }
}
