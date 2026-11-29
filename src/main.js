import * as THREE from "three/webgpu";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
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

const roomBounds = new THREE.Box3().setFromObject(room);
const roomSize = roomBounds.getSize(new THREE.Vector3());
const roomCenter = roomBounds.getCenter(new THREE.Vector3());
const staircase = new Staircase({
  steps: 12,
  stepHeight: 0.12,
  stepDepth: 0.20,
  width: 0.55,
  landingDepth: 0.55,
});
staircase.position.set(
  roomCenter.x + roomSize.x * 0.28,
  roomBounds.min.y,
  roomCenter.z - roomSize.z * 0.28,
);
scene.add(staircase);

camera.position.set(-0.65, 0.55, -0.65);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.15, 0.55, 0.05);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 0.2;
controls.maxDistance = 4;
controls.update();
camera.updateProjectionMatrix();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
