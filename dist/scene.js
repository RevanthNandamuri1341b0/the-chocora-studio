import * as THREE from './three.module.js';

const stage = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Project the pointer onto a virtual ball in screen space. Premultiplying
// keeps drag direction tied to the screen even when the model is inverted.
function attachTrackball(surface, object, initialRotation) {
  object.rotation.set(...initialRotation);
  surface.style.touchAction = 'none';
  let pointer = null;
  let idleAfter = 0;
  let lastFrame = null;
  const idleAxis = new THREE.Vector3(0, 1, 0);
  const idleRotation = new THREE.Quaternion();
  const previous = new THREE.Vector3();
  const current = new THREE.Vector3();
  const delta = new THREE.Quaternion();
  function project(event, point) {
    const rect = surface.getBoundingClientRect();
    const radius = Math.max(1, Math.min(rect.width, rect.height) * .5);
    const x = (event.clientX - rect.left - rect.width / 2) / radius;
    const y = (rect.top + rect.height / 2 - event.clientY) / radius;
    const distance = x * x + y * y;
    point.set(x, y, distance <= .5 ? Math.sqrt(1 - distance) : .5 / Math.sqrt(distance)).normalize();
  }
  surface.addEventListener('pointerdown', event => {
    if (pointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointer = event.pointerId;
    idleAfter = Infinity;
    project(event, previous);
    surface.setPointerCapture(pointer);
  });
  surface.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    project(event, current);
    delta.setFromUnitVectors(previous, current);
    object.quaternion.premultiply(delta).normalize();
    previous.copy(current);
  });
  function release(event) {
    if (pointer !== event.pointerId) return;
    pointer = null;
    idleAfter = performance.now() + 700;
    if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId);
  }
  surface.addEventListener('pointerup', release);
  surface.addEventListener('pointercancel', release);
  surface.addEventListener('lostpointercapture', release);
  return (now) => {
    const elapsed = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, .05);
    lastFrame = now;
    if (reduced.matches || pointer !== null || now < idleAfter) return;
    const fade = Math.min(1, (now - idleAfter) / 1000);
    idleRotation.setFromAxisAngle(idleAxis, elapsed * .10 * fade);
    object.quaternion.premultiply(idleRotation).normalize();
  };
}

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
  const biteDepth = 1.38;
  const solid = new THREE.Mesh(hex(1.38, biteDepth, .09), chocolate);
  solid.position.z = -biteDepth / 2;
  bite.add(solid);

  const nutColors = [0xd18547, 0xffcd87, 0x9e572b, 0x78924e];
  const nutGeometry = new THREE.DodecahedronGeometry(1, 0);
  const fragments = nutColors.map((color, type) => {
    // One matte colour per ingredient, shared by all its fragments.
    const material = new THREE.MeshLambertMaterial({color});
    return Array.from({length:96}, (_, i) => {
      const fragment = new THREE.Mesh(nutGeometry, material);
      const surface = i % 4;
      const sample = Math.floor(i / 4);
      const phase = sample * .61803398875 + type * .237;
      if (surface < 2) {
        // Spread pieces over both hexagonal faces, keeping the bevel clear.
        const angle = phase * Math.PI * 2;
        const radius = 1.12 * Math.sqrt(((sample * .41421356 + type * .173) % 1) * .94 + .03);
        fragment.position.set(
          radius * Math.cos(angle), radius * Math.sin(angle),
          (surface === 0 ? 1 : -1) * (biteDepth / 2 + .085)
        );
      } else {
        // Walk all six side walls with staggered heights.
        const edge = (sample + type * 2 + surface) % 6;
        const t = .12 + .76 * ((phase % 1 + 1) % 1);
        const a = edge * Math.PI / 3;
        const b = (edge + 1) * Math.PI / 3;
        fragment.position.set(
          1.46 * ((1 - t) * Math.cos(a) + t * Math.cos(b)),
          1.46 * ((1 - t) * Math.sin(a) + t * Math.sin(b)),
          (((sample * .381966 + type * .21 + surface * .19) % 1) - .5) * biteDepth * .82
        );
      }
      fragment.rotation.set(i * 2.1, i * .73, i * 2.49);
      fragment.scale.setScalar(0);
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

  const updateIdleRotation = attachTrackball(stage, bite, [-.35, -.29, -.22]);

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
    updateIdleRotation(ms);
    const moving = !reduced.matches;
    const ease = moving ? .095 : 1;

    chocolate.color.lerp(target, ease);
    fragments.forEach((pieces, type) => pieces.forEach((piece, i) => {
      const scale = i < recipe.weights[type] * 12 ? .059 + .009 * (i % 3) : 0;
      size.set(scale * 1.15, scale * .73, scale * .52);
      piece.scale.lerp(size, ease);
    }));
    renderer.render(scene, camera);
  });
}

// Chocora Pebbles preview -------------------------------------------------
const pebbleStage = document.getElementById('pebbleScene');
let pebbleRenderer;
if (pebbleStage) {
  try {
    pebbleRenderer = new THREE.WebGLRenderer({alpha:true, antialias:true});
  } catch {}
  if (pebbleRenderer) buildPebbleScene();
}

function buildPebbleScene() {
  pebbleRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  pebbleRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  pebbleRenderer.toneMappingExposure = 1.05;
  pebbleStage.prepend(pebbleRenderer.domElement);
  document.getElementById('pebbleFallback').hidden = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  camera.position.z = 6.4;
  scene.add(new THREE.HemisphereLight(0xffebd7, 0x7f3923, 2.3));
  function light(color, intensity, x, y, z) {
    const source = new THREE.DirectionalLight(color, intensity);
    source.position.set(x, y, z);
    scene.add(source);
  }
  light(0xffe4c0, 2.0, -3, 5, 5);
  light(0xffdab8, .7, 4, 1, -2);
  light(0xfff0dc, .35, 2, -2, 5);

  // A deterministic pseudo-random generator keeps the lumpy stones stable
  // across reloads instead of reshuffling every time.
  let seed = 7;
  const rand = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };

  function lump(radius, nut, variant) {
    const geometry = new THREE.SphereGeometry(radius, 80, 56);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) / radius;
      const y = position.getY(i) / radius;
      const z = position.getZ(i) / radius;
      // Broad asymmetry creates a hand-coated silhouette. Fine powder stays
      // in the material so the outline remains smooth at every angle.
      const wobble = 1 + .065 * Math.sin(x * 3 + y * 2 + variant)
        + .045 * Math.sin(z * 4 - y * 3 + variant * 1.7);
      let px, py, pz;
      if (nut === 'Cashew') {
        // Sweep a rounded, tapered cross-section along a kidney-shaped arc.
        const angle = y * 1.24;
        const thickness = (.48 + .07 * y) * wobble;
        px = (.92 + x * thickness) * Math.cos(angle) - .64;
        py = (.92 + x * thickness) * Math.sin(angle);
        pz = z * .47 * wobble;
      } else {
        const taper = 1 - .19 * Math.pow(Math.abs(y), 1.6);
        px = x * .69 * taper * wobble + .07 * y * y;
        py = y * 1.12 * wobble;
        pz = z * .48 * taper * wobble;
      }
      position.setXYZ(i, px * radius, py * radius, pz * radius);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  // A small canvas of fine, irregularly scattered dots, used as a bump map so
  // the stones read as a dimpled, matte, sugar-dusted surface rather than a
  // smooth plain ball.
  function dotTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#eee9e1';
    ctx.fillRect(0, 0, size, size);
    // Soft overlapping dust patches give the coating an uneven cocoa bloom.
    for (let i = 0; i < 150; i++) {
      const x = rand() * size, y = rand() * size;
      const radius = 3 + rand() * 15;
      const patch = ctx.createRadialGradient(x, y, 0, x, y, radius);
      patch.addColorStop(0, 'rgba(125,105,83,.22)');
      patch.addColorStop(1, 'rgba(125,105,83,0)');
      ctx.fillStyle = patch;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 15000; i++) {
      const x = rand() * size, y = rand() * size, r = .3 + rand() * .75;
      const shade = rand() < .35 ? 115 + rand() * 65 : 220 + rand() * 35;
      ctx.beginPath();
      ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  }

  const pack = new THREE.Group();
  scene.add(pack);
  // Diffuse powder reflects light softly without a polished highlight.
  const powder = dotTexture();
  const coating = new THREE.MeshLambertMaterial({
    color:'#945638', map: powder,
    bumpMap: powder, bumpScale: .075
  });
  const arrangements = [
    {radius:.75, position:[-.68, .20, .12], turn:-.38},
    {radius:.68, position:[.64, .24, -.12], turn:.55},
    {radius:.63, position:[.02, -.65, .24], turn:1.13}
  ];
  // Cache both shapes and swap them when the selected nut changes.
  const shapes = Object.fromEntries(['Almond', 'Cashew'].map(nut =>
    [nut, arrangements.map(({radius}, i) => lump(radius, nut, i + 1))]));
  const stones = arrangements.map(({position, turn}, i) => {
    const mesh = new THREE.Mesh(shapes.Almond[i], coating);
    mesh.position.set(...position);
    mesh.rotation.set(.12 * i, -.18 + i * .17, turn);
    pack.add(mesh);
    return mesh;
  });

  const target = new THREE.Color('#945638');
  function updatePebbleRecipe() {
    const recipe = window.pebbleRecipe;
    if (!recipe) return;
    target.set(recipe.coatingColor);
    const nut = recipe.nut === 'Cashew' ? 'Cashew' : 'Almond';
    stones.forEach((stone, i) => { stone.geometry = shapes[nut][i]; });
  }
  updatePebbleRecipe();
  window.addEventListener('pebblechange', updatePebbleRecipe);

  const updateIdleRotation = attachTrackball(pebbleStage, pack, [-.22, .35, 0]);

  function resize() {
    const {width, height} = pebbleStage.getBoundingClientRect();
    if (!width || !height) return;
    pebbleRenderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(pebbleStage);
  resize();
  pebbleRenderer.setAnimationLoop((ms) => {
    updateIdleRotation(ms);
    const moving = !reduced.matches;
    const ease = moving ? .09 : 1;

    coating.color.lerp(target, ease);
    pebbleRenderer.render(scene, camera);
  });
}
