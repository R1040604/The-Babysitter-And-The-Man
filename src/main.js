import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

const canvas = document.querySelector('#scene');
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
  45,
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
const model = await loader.loadAsync('/models/cozy_living_room.glb');
const room = model.scene;
scene.add(room);

room.updateMatrixWorld(true);
const bounds = new THREE.Box3().setFromObject(room);
const center = bounds.getCenter(new THREE.Vector3());
const sphere = bounds.getBoundingSphere(new THREE.Sphere());


const direction = new THREE.Vector3(0.7, 0.45, 1).normalize();
const distance =
  sphere.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov * 0.5));
camera.position.copy(center).addScaledVector(direction, distance * 1.15);
camera.near = Math.max(distance / 100, 0.01);
camera.far = Math.max(distance * 20, 100);
camera.lookAt(center);
camera.updateProjectionMatrix();

renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
