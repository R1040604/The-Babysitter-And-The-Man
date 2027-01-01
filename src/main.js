import * as THREE from "three/webgpu";
import {PointerLockControls} from "three/addons/controls/PointerLockControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {GUI} from "dat.gui";
import {Hallway} from "./three/Hallway.js";
import {RetroShader} from "./three/RetroShader.js";
import {Staircase} from "./three/Staircase.js";
import {PhoneRing} from "./audio/PhoneRing.js";
import {PhoneVoice} from "./audio/PhoneVoice.js";
import {Footsteps} from "./audio/Footsteps.js";
import {Wind} from "./audio/Wind.js";
import {TvStatic} from "./audio/TvStatic.js";
import {Ending} from "./ui/Ending.js";
import {PostCallChoices} from "./ui/PostCallChoices.js";
import {gameState, resetGameState} from "./state/gameState.js";
import "./style.css";

const RE_RING_DELAY = 8;

const canvas = document.querySelector("#scene");
const instructions = document.querySelector("#controls-help");
const startButton = document.querySelector("#start-button");
const renderer = new THREE.WebGPURenderer({
  canvas,
  antialias: true,
});

await renderer.init();
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b16);

const skyCanvas = document.createElement("canvas");
skyCanvas.width = 512;
skyCanvas.height = 256;
const skyContext = skyCanvas.getContext("2d");
if (!skyContext) {
  throw new Error("Could not create the night sky texture.");
}

const skyGradient = skyContext.createLinearGradient(0, 0, 0, skyCanvas.height);
skyGradient.addColorStop(0, "#060914");
skyGradient.addColorStop(1, "#111a30");
skyContext.fillStyle = skyGradient;
skyContext.fillRect(0, 0, skyCanvas.width, skyCanvas.height);

let starSeed = 19;
const nextStarRandom = () => {
  starSeed = (starSeed * 1664525 + 1013904223) >>> 0;
  return starSeed / 4294967296;
};
for (let index = 0; index < 180; index += 1) {
  const size = nextStarRandom() > 0.94 ? 2 : 1;
  skyContext.fillStyle =
    nextStarRandom() > 0.8 ? "#c4d2f3" : "#788bb8";
  skyContext.fillRect(
    Math.floor(nextStarRandom() * skyCanvas.width),
    Math.floor(nextStarRandom() * skyCanvas.height),
    size,
    size,
  );
}

const skyTexture = new THREE.CanvasTexture(skyCanvas);
skyTexture.colorSpace = THREE.SRGBColorSpace;
skyTexture.magFilter = THREE.NearestFilter;
skyTexture.minFilter = THREE.NearestFilter;
const nightSky = new THREE.Mesh(
  new THREE.SphereGeometry(30, 32, 16),
  new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.BackSide,
    toneMapped: false,
  }),
);
scene.add(nightSky);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100,
);

const ambientLight = new THREE.AmbientLight(0x586783, 0.2);
scene.add(ambientLight);

const loader = new GLTFLoader();
const model = await loader.loadAsync("/models/cozy_living_room.glb");
const room = model.scene;
scene.add(room);

let phoneObject = null;
const phoneNamePattern = /phone|telephone|telefoon|telefon/i;
room.traverse((object) => {
  if (!phoneObject && phoneNamePattern.test(object.name)) {
    phoneObject = object;
  }
});
if (!phoneObject) {
  phoneObject = new THREE.Object3D();
  phoneObject.name = "Phone audio fallback";
  phoneObject.position.set(0.14, 0.76, 1.13);
  room.add(phoneObject);
  console.warn(
    "Geen telefoon-mesh gevonden; de audio gebruikt een tijdelijk fallback-punt.",
  );
}

let tvObject = null;
const tvNamePattern = /tv|television|televis|monitor/i;
room.traverse((object) => {
  if (!tvObject && tvNamePattern.test(object.name)) {
    tvObject = object;
  }
});
if (!tvObject) {
  tvObject = new THREE.Object3D();
  tvObject.name = "TV audio fallback";
  tvObject.position.set(-0.82, 0.38, 0.17);
  room.add(tvObject);
  console.warn(
    "Geen TV-mesh gevonden; de televisieruis gebruikt een tijdelijk fallback-punt.",
  );
}

room.traverse((object) => {
  if (!object.isMesh) {
    return;
  }
  object.castShadow = true;
  object.receiveShadow = true;

  const materials = Array.isArray(object.material)
    ? object.material
    : [object.material];
  for (const material of materials) {
    if (material.name === "Cozy_Living_Room_E") {
      material.emissive.set(0xffa553);
      material.emissiveIntensity = 0.4;
    } else if (material.name === "TV screen") {
      material.emissive.set(0xffb45c);
      material.emissiveIntensity = 1.1;
    }
  }
});

const windowSky = new THREE.Mesh(
  new THREE.PlaneGeometry(1.1, 0.6),
  new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.DoubleSide,
    toneMapped: false,
  }),
);
windowSky.position.set(0.14, 0.76, 1.13);
scene.add(windowSky);

// These are the world-space centers of the two table-lamp emitters in the model.
const lampLights = [];
for (const position of [
  [0.49, 0.34, 0.81],
  [0.62, 0.34, -0.62],
]) {
  const lampLight = new THREE.PointLight(0xffa553, 0.9, 1.8, 2);
  lampLight.position.set(...position);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.camera.near = 0.1;
  lampLight.shadow.camera.far = 2.5;
  lampLight.shadow.bias = -0.001;
  lampLight.shadow.normalBias = 0.02;
  scene.add(lampLight);
  lampLights.push(lampLight);
}

const tvLight = new THREE.PointLight(0xffb45c, 0.55, 1.6, 2);
tvLight.position.set(-0.82, 0.38, 0.17);
scene.add(tvLight);

const atmosphere = {
  intensity: 0.9,
  lightColor: "#ffa553",
  tension: 0,
};

let lampFlickerFactor = 1;
const gui = new GUI({title: "Woonkamer sfeer"});
const updateLampLights = () => {
  const tensionFactor = 1 - (atmosphere.tension / 5) * 0.7;
  for (const lampLight of lampLights) {
    lampLight.intensity =
      atmosphere.intensity * tensionFactor * lampFlickerFactor;
  }
};

gui
  .add(atmosphere, "intensity", 0, 2, 0.05)
  .name("Lichtintensiteit")
  .onChange(updateLampLights);

gui
  .addColor(atmosphere, "lightColor")
  .name("Lichtkleur")
  .onChange((value) => {
    for (const lampLight of lampLights) {
      lampLight.color.set(value);
    }
  });

gui
  .add(atmosphere, "tension", 0, 5, 1)
  .name("Spanning")
  .onChange(updateLampLights);

const roof = room.getObjectByName("Rooftop livingroom");
if (roof) {
  roof.visible = false;
}

const staircase = new Staircase({
  steps: 8,
  stepHeight: 0.1,
  stepDepth: 0.2,
  width: 0.55,
  landingDepth: 0.55,
});
staircase.position.set(-1.85, -0.034, -0.774);
staircase.rotation.y = Math.PI;
staircase.scale.setScalar(0.85);
scene.add(staircase);

const hallway = new Hallway({
  length: 2.54,
  width: 1,
  height: 1.26,
});
hallway.position.set(-1.85, -0.114, -0.08);
scene.add(hallway);

camera.position.set(-0.65, 0.55, -0.65);
camera.lookAt(0.15, 0.55, 0.05);
const cameraHeight = camera.position.y;
const controls = new PointerLockControls(camera, renderer.domElement);
camera.updateProjectionMatrix();

const postCallChoices = new PostCallChoices((choice) => {
  gameState.upstairsChoice = choice;
  if (choice === "go") {
    gameState.phase = "hallway";
    postCallChoices.showObjective("Ga naar de kinderen", 6);
  } else {
    gameState.phase = "ending";
    phoneRing.stop();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    controls.unlock();
    ending.showEnding("ignoredPhone");
  }
});

const phoneVoice = new PhoneVoice({
  onCallEnded: () => {
    gameState.phase = "postCallChoice";
    postCallChoices.show();
  },
});

const phoneRing = new PhoneRing(camera, phoneObject, {
  delaySeconds: 4,
  refDistance: 1,
  rolloffFactor: 1.5,
  onRing: () => {
    gameState.phase = "phoneRinging";
    gameState.tension += 1;
  },
  onChoice: (choice) => {
    gameState.phoneChoice = choice;
    if (choice === "answer") {
      gameState.phase = "phoneCall";
      phoneVoice.start();
    } else {
      gameState.ignoreCount += 1;
      if (gameState.ignoreCount >= 3) {
        gameState.phase = "ending";
        phoneRing.stop();
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        controls.unlock();
        ending.showEnding("ignoredPhone");
      } else {
        gameState.phase = "livingRoom";
        phoneRing.scheduleRing(RE_RING_DELAY);
      }
    }
  },
});

const footsteps = new Footsteps(phoneRing.listener, {
  interval: 0.5,
  volume: 0.3,
});
const wind = new Wind(phoneRing.listener);
const tvStatic = new TvStatic(phoneRing.listener, tvObject, {
  volume: 0.09,
  fadeSeconds: 0.8,
});

const ending = new Ending(() => {
  resetGameState();
  postCallChoices.reset();
  phoneVoice.reset();
  phoneRing.reset();
  wind.stop();
  tvStatic.stop();
  camera.position.set(-0.65, 0.55, -0.65);
  camera.lookAt(0.15, 0.55, 0.05);
  atmosphere.tension = 0;
  lampFlickerFactor = 1;
  flickerCooldown = 5;
  flickerTimer = 0;
  flickerStep = 0;
  updateLampLights();
  startButton.textContent = "Start rondkijken";
});

const retroShader = new RetroShader(renderer, scene, camera);
const startTime = performance.now();
const movementSpeed = 0.5;
const pressedKeys = new Set();
const movementKeys = new Set([
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "w",
  "a",
  "s",
  "d",
  "z",
  "q",
]);
const clock = new THREE.Clock();
let flickerCooldown = 5;
let flickerTimer = 0;
let flickerStep = 0;
const flickerLevels = [0.12, 0.75, 0.28, 1];

const updateLampFlicker = (delta) => {
  if (flickerTimer > 0) {
    flickerTimer -= delta;
    if (flickerTimer <= 0) {
      flickerStep += 1;
      if (flickerStep < flickerLevels.length) {
        lampFlickerFactor = flickerLevels[flickerStep];
        flickerTimer = 0.07;
      } else {
        lampFlickerFactor = 1;
        flickerCooldown = 5 + Math.random() * 7;
      }
    }
  } else {
    flickerCooldown -= delta;
    if (flickerCooldown <= 0) {
      flickerStep = 0;
      lampFlickerFactor = flickerLevels[flickerStep];
      flickerTimer = 0.07;
    }
  }
  updateLampLights();
};

startButton.addEventListener("click", () => {
  controls.lock();
  phoneRing.start();
  wind.start();
  tvStatic.start();
});

controls.addEventListener("lock", () => {
  instructions.hidden = true;
});

controls.addEventListener("unlock", () => {
  pressedKeys.clear();
  instructions.hidden = false;
  startButton.textContent = "Klik om verder te gaan";
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (!movementKeys.has(key)) {
    return;
  }

  event.preventDefault();
  if (controls.isLocked) {
    pressedKeys.add(key);
  }
});

window.addEventListener("keyup", (event) => {
  pressedKeys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => {
  pressedKeys.clear();
});

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05);
  updateLampFlicker(delta);
  tvStatic.setInLivingRoom(
    gameState.phase !== "hallway" && gameState.phase !== "ending",
  );
  if (gameState.phase === "ending") {
    wind.fadeOut(2.5);
  }
  let isMoving = false;
  if (controls.isLocked) {
    const forward =
      Number(
        pressedKeys.has("arrowup") ||
          pressedKeys.has("w") ||
          pressedKeys.has("z"),
      ) - Number(pressedKeys.has("arrowdown") || pressedKeys.has("s"));
    const right =
      Number(pressedKeys.has("arrowright") || pressedKeys.has("d")) -
      Number(
        pressedKeys.has("arrowleft") ||
          pressedKeys.has("a") ||
          pressedKeys.has("q"),
      );

    const movementLength = Math.hypot(forward, right);
    if (movementLength > 0) {
      isMoving = true;
      const distance = (movementSpeed * delta) / movementLength;
      camera.updateMatrixWorld();
      controls.moveForward(forward * distance);
      controls.moveRight(right * distance);
      camera.position.y = cameraHeight;
    }
  }

  footsteps.update(
    isMoving && controls.isLocked && gameState.phase !== "ending",
    delta,
  );

  retroShader.uniforms.time.value = (performance.now() - startTime) / 1000;
  retroShader.render();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
