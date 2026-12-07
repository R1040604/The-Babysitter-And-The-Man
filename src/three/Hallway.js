import * as THREE from "three/webgpu";

export class Hallway extends THREE.Group {
  constructor({
    length = 4,
    width = 0.8,
    height = 2,
  } = {}) {
    super();

    const wallThickness = 0.08;
    const floorThickness = 0.08;
    const ceilingThickness = 0.08;

    if (
      !Number.isFinite(length) ||
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      length <= wallThickness * 2 ||
      width <= wallThickness * 2 ||
      height <= wallThickness * 2
    ) {
      throw new RangeError("Hallway dimensions must be finite and positive.");
    }

    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x80505b,
      roughness: 0.95,
    });
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0xd5a18e,
      roughness: 0.9,
    });
    const ceilingMaterial = new THREE.MeshStandardMaterial({
      color: 0xe7dfca,
      roughness: 0.95,
    });

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(width, floorThickness, length),
      floorMaterial,
    );
    floor.position.y = floorThickness / 2;
    this.add(floor);

    const wallHeight = height - floorThickness - ceilingThickness;
    const wallGeometry = new THREE.BoxGeometry(
      wallThickness,
      wallHeight,
      length,
    );
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeometry, wallMaterial);
      wall.position.set(
        side * (width - wallThickness) / 2,
        floorThickness + wallHeight / 2,
        0,
      );
      this.add(wall);
    }

    const endWallGeometry = new THREE.BoxGeometry(
      width,
      wallHeight,
      wallThickness,
    );
    for (const end of [-1, 1]) {
      const endWall = new THREE.Mesh(endWallGeometry, wallMaterial);
      endWall.position.set(
        0,
        floorThickness + wallHeight / 2,
        end * (length - wallThickness) / 2,
      );
      this.add(endWall);
    }

    const ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(width, ceilingThickness, length),
      ceilingMaterial,
    );
    ceiling.position.y = height - ceilingThickness / 2;
    this.add(ceiling);

    this.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }
}
