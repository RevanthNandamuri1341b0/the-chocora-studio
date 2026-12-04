import * as THREE from './three.module.js';

const stage = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({alpha:true, antialias:true});
} catch {
  document.getElementById('sceneHint').textContent = 'Chocolate preview';
}
if (renderer) buildScene();

function buildScene() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  stage.prepend(renderer.domElement);
  document.getElementById('fallback').hidden = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 50);
  camera.position.z = 9;
  scene.add(new THREE.HemisphereLight(0xffebd7, 0x7f3923, 2.35));
  function light(color, intensity, x, y, z) {
    const source = new THREE.DirectionalLight(color, intensity);
    source.position.set(x, y, z);
    scene.add(source);
  }
  light(0xffe4c0, 3.4, -4, 6, 5);
  light(0xffab70, 2.2, 5, 1, -3);
  light(0xc5c4ff, .8, 3, -2, 6);

  function hex(radius, depth, bevel) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 3 * i;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:true, bevelSegments:4, bevelSize:bevel, bevelThickness:bevel, steps:1});
  }

  const bite = new THREE.Group();
  scene.add(bite);
  const chocolate = new THREE.MeshPhysicalMaterial({color:'#452015', roughness:.36, clearcoat:.34, clearcoatRoughness:.38});
  const backing = new THREE.Mesh(hex(1.45,.36,.11), chocolate);
  backing.position.z = -.21;
  bite.add(backing);
  const cellGeometry = hex(.209,.075,.048);
  const cells = [];
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2) continue;
      const cell = new THREE.Mesh(cellGeometry, chocolate);
      cell.position.set(.438 * q, .506 * (r + q / 2), .24);
      cells.push(cell.position.clone());
      bite.add(cell);
    }
  }

  const nutColors = [0xd18547,0xffcd87,0x9e572b,0x78924e];
  const nutGeometry = new THREE.DodecahedronGeometry(1, 0);
  const fragments = nutColors.map((color, type) => {
    const material = new THREE.MeshStandardMaterial({color, roughness:.69});
    return Array.from({length:12}, (_, i) => {
      const cell = cells[(i * 7 + type * 5) % cells.length];
      const fragment = new THREE.Mesh(nutGeometry, material);
      fragment.position.set(cell.x + .101 * Math.cos(i * 3 + type), cell.y + .105 * Math.sin(i * 4 + type), .40);
      fragment.rotation.set(i * 2.1, i * .73, i * 2.49);
      fragment.scale.setScalar(.001);
      bite.add(fragment);
      return fragment;
    });
  });

  const colors = ['#452015','#945638','#f4d6a0'].map(color => new THREE.Color(color));
  const target = new THREE.Color();
  let recipe = window.chocolateRecipe;
  function updateRecipe() {
    recipe = window.chocolateRecipe;
    target.setRGB(0, 0, 0);
    recipe.blend.forEach((amount, i) => target.add(colors[i].clone().multiplyScalar(amount / 100)));
  }
  updateRecipe();
  window.addEventListener('recipechange', updateRecipe);

  let pitch = -.35;
  let yaw = -.29;
  let pointer = null;
  stage.addEventListener('pointerdown', (event) => {
    if (pointer) return;
    pointer = {id:event.pointerId, x:event.clientX, y:event.clientY};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return;
    yaw += (event.clientX - pointer.x) * .012;
    pitch += (event.clientY - pointer.y) * .012;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  stage.addEventListener('lostpointercapture', () => { pointer = null; });

  function resize() {
    const {width, height} = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = Math.max(7.35, 7.2 / camera.aspect);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  const size = new THREE.Vector3();
  renderer.setAnimationLoop((ms) => {
    const time = ms * .001;
    const moving = !reduced.matches;
    const ease = moving ? .095 : 1;
    bite.position.y = moving ? Math.sin(time * 1.65) * .105 : 0;
    bite.rotation.x = THREE.MathUtils.lerp(bite.rotation.x, pitch + (moving ? Math.sin(time * .85) * .12 : 0), ease);
    bite.rotation.y = THREE.MathUtils.lerp(bite.rotation.y, yaw + (moving ? Math.sin(time * 1.02) * .25 : 0), ease);
    bite.rotation.z = -.22;
    chocolate.color.lerp(target, ease);
    fragments.forEach((pieces, type) => pieces.forEach((piece, i) => {
      const scale = i < recipe.weights[type] * 3 ? .059 + .009 * (i % 3) : .001;
      size.set(scale * 1.15, scale * .73, scale * .52);
      piece.scale.lerp(size, ease);
    }));
    renderer.render(scene, camera);
  });
}
