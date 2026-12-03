import * as THREE from "three/webgpu";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {Hallway} from "./three/Hallway.js";
import {RetroShader} from "./three/RetroShader.js";
import {Staircase} from "./three/Staircase.js";
import "./style.css";

const canvas = document.querySelector("#scene");
const renderer = new THREE.WebGPURenderer({
  canvas,
  antialias: true,
});

await renderer.init();
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc7d3cb);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100,
);

const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
directionalLight.position.set(3, 4, 5);
scene.add(directionalLight);

const loader = new GLTFLoader();
const model = await loader.loadAsync("/models/cozy_living_room.glb");
const room = model.scene;
scene.add(room);

const roof = room.getObjectByName("Rooftop livingroom");
if (roof) {
  roof.visible = false;
}

const staircase = new Staircase({
  steps: 8,
  stepHeight: 0.10,
  stepDepth: 0.20,
  width: 0.55,
  landingDepth: 0.55,
});
staircase.position.set(-0.72, 0.1, -1.0);
staircase.rotation.y = Math.PI;
scene.add(staircase);

const hallway = new Hallway({
  length: 2.54,
  width: 1,
  height: 1.26,
});
hallway.position.set(-1.85, -0.114, -0.08);
scene.add(hallway);

camera.position.set(-3.2, 2.5, -4.1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(-0.5, 0.55, -0.05);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 0.2;
controls.maxDistance = 8;
controls.update();
camera.updateProjectionMatrix();

const retroShader = new RetroShader(renderer, scene, camera);
const startTime = performance.now();

renderer.setAnimationLoop(() => {
  controls.update();
  retroShader.uniforms.time.value = (performance.now() - startTime) / 1000;
  retroShader.render();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
