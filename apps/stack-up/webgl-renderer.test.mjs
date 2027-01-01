// Deterministic renderer contract test: real Three.js CPU math/scene objects,
// stub WebGLRenderer/GL/DOM. No browser, GPU or Android SDK needed.
// Run from any directory: node apps/stack-up/webgl-renderer.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = name => readFileSync(new URL('./app/src/main/assets/' + name, import.meta.url), 'utf8');
const adapter = source('webgl-renderer.js');
const vendor = source('vendor/three-r180.js');

function boot({ supported = true, maxDimension = 8192, bundled = true } = {}) {
  const scripts = [], canvases = [], renders = [], sizes = [];
  let lost = false, releases = 0, disposed = 0, failRender = false, shaderError = false;
  const gl = {
    MAX_RENDERBUFFER_SIZE: 0x84e8,
    getParameter: name => { assert.equal(name, gl.MAX_RENDERBUFFER_SIZE); return maxDimension; },
    isContextLost: () => lost,
    getExtension: name => {
      assert.equal(name, 'WEBGL_lose_context');
      return { loseContext() { lost = true; releases++; } };
    },
  };
  const sandbox = { console, AbortController, URL, TextDecoder, TextEncoder };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.document = {
    createElement(tag) {
      if (tag === 'script') return { remove() { this.removed = true; } };
      assert.equal(tag, 'canvas');
      const events = new Map();
      const canvas = {
        width: 300, height: 150, events,
        addEventListener(type, fn) { events.set(type, fn); },
        removeEventListener(type, fn) { if (events.get(type) === fn) events.delete(type); },
        getContext(type, attributes) {
          assert.equal(type, 'webgl2');
          this.attributes = attributes;
          return supported ? gl : null;
        },
      };
      canvases.push(canvas);
      return canvas;
    },
    head: { appendChild(script) { scripts.push(script); } },
  };
  const context = createContext(sandbox);
  function installVendor() {
    runInContext(vendor, context);
    const T = sandbox.StackUpThree;
    assert.equal(T.REVISION, '180');
    // Use the real classes for scene, geometry, instancing, colors and
    // camera/matrix math, but intercept the driver-facing renderer.
    T.WebGLRenderer = class {
      constructor({ canvas, context }) {
        assert.equal(context, gl);
        this.canvas = canvas;
        this.debug = {};
      }
      setClearColor(color, alpha) {
        assert.equal(color, 0);
        assert.equal(alpha, 0);
      }
      setSize(width, height, updateStyle) {
        assert.equal(updateStyle, false);
        this.canvas.width = width;
        this.canvas.height = height;
        sizes.push([width, height]);
      }
      render(scene, camera) {
        if (failRender) throw Error('simulated driver failure');
        if (shaderError) this.debug.onShaderError();
        scene.updateMatrixWorld();
        camera.updateMatrixWorld();
        const meshes = scene.children.filter(obj => obj.isInstancedMesh);
        assert.equal(meshes.length, 1, 'one mesh per render');
        renders.push({ mesh: meshes[0], camera });
      }
      dispose() { disposed++; }
    };
    return T;
  }
  if (bundled) installVendor();
  runInContext(adapter, context);
  return {
    api: sandbox.StackUpWebGL, scripts, canvases, renders, sizes, installVendor, sandbox,
    setLost: () => { lost = true; },
    failRender: () => { failRender = true; },
    shaderError: () => { shaderError = true; },
    stats: () => ({ disposed, releases }),
  };
}
const block = { x: -40, z: -30, w: 80, d: 60, y: 80, height: 18, color: '#68b9ec', role: 'stack', skin: 0 };
const frame = { width: 360, height: 640, dpr: 3, anchor: 230, scale: 1, camX: 0, blocks: [block] };

{
  const b = boot({ bundled: false });
  assert.equal(b.api.create(), null);
  const loading = b.api.load();
  assert.equal(b.api.load(), loading, 'concurrent imports share one promise');
  assert.equal(b.scripts.length, 1);
  assert.equal(b.scripts[0].src, 'vendor/three-r180.js');
  b.scripts[0].onerror();
  assert.equal(await loading, false);
  assert.equal(b.scripts[0].removed, true);
  const retry = b.api.load();
  assert.equal(b.scripts.length, 2);
  b.installVendor();
  b.scripts[1].onload();
  assert.equal(await retry, true);
  assert.equal(await b.api.load(), true);
  assert.equal(b.scripts.length, 2);
  const renderer = b.api.create();
  assert(renderer);
  renderer.dispose();
}
{
  const b = boot({ supported: false });
  assert.equal(b.api.create(), null);
  assert.equal(b.canvases[0].events.size, 0);
}
{
  const b = boot();
  const renderer = b.api.create();
  assert(renderer);
  const canvas = renderer.render(frame);
  assert.equal(canvas, b.canvases[0]);
  assert.equal(canvas.width, 540);
  assert.equal(canvas.height, 960);
  assert.equal(canvas.attributes.alpha, true);
  assert.equal(canvas.attributes.antialias, false);
  assert.equal(canvas.attributes.preserveDrawingBuffer, false);
  assert.equal(canvas.attributes.failIfMajorPerformanceCaveat, true);
  assert.equal(canvas.attributes.powerPreference, 'low-power');

  // Project all 8 actual instanced-box corners through the real vendored
  // Three.js matrices, and compare against the production Canvas transform.
  function verifyProjection(f) {
    assert(renderer.render(f));
    const { mesh, camera } = b.renders.at(-1);
    const T = b.sandbox.StackUpThree;
    const matrix = new T.Matrix4();
    mesh.getMatrixAt(0, matrix);
    const v = new T.Vector3();
    const a = f.blocks[0];
    for (const x of [-.5,.5]) for (const y of [-.5,.5]) for (const z of [-.5,.5]) {
      const world = [a.x + (x + .5) * a.w, a.y + (y + .5) * a.height, a.z + (z + .5) * a.d];
      const expected = [
        f.width / 2 + ((world[0] - world[2]) * .75 - f.camX) * f.scale,
        f.anchor + ((world[0] + world[2]) * .36 - world[1]) * f.scale,
      ];
      v.set(x, y, z).applyMatrix4(matrix).project(camera);
      const actual = [(v.x + 1) / 2 * f.width, (1 - v.y) / 2 * f.height];
      actual.forEach((value, i) => assert(Math.abs(value - expected[i]) < 1e-4,
        `Projection mismatch: actual ${value}; expected ${expected[i]}`));
      assert(v.z >= -1 && v.z <= 1, 'Block must not be depth clipped');
    }
  }
  verifyProjection(frame);
  assert.equal(b.sizes.length, 1, 'same dimensions never reallocate');
  verifyProjection({ ...frame, width: 420, height: 700, anchor: 340, scale: .85, camX: 25 });
  verifyProjection({
    ...frame, width: 720, height: 340, anchor: 18500, scale: .7, camX: -20,
    blocks: [{ ...block, y: 26000, x: 45, z: -20, w: 64, d: 48 }],
  });
  // Large/narrow windows are bounded independently of the screen's DPR.
  assert(renderer.render({ ...frame, width: 1800, height: 1800, dpr: 4 }));
  assert(canvas.width * canvas.height <= 1500000);
  assert(renderer.render({ ...frame, width: 6000, height: 200, dpr: 2 }));
  assert(canvas.width <= 4096);

  const firstMesh = b.renders[0].mesh;
  const firstMaterial = firstMesh.material;
  const firstGeometry = firstMesh.geometry;
  const before = b.renders.length;
  assert(renderer.render({ ...frame, blocks: Array.from({ length: 48 }, (_, i) => ({ ...block, y: i * 18 })) }));
  assert.equal(b.renders.length, before + 1, 'one renderer invocation');
  assert.equal(b.renders.at(-1).mesh.count, 48);
  assert.equal(b.renders.at(-1).mesh, firstMesh);
  assert.equal(b.renders.at(-1).mesh.material, firstMaterial);
  assert.equal(b.renders.at(-1).mesh.geometry, firstGeometry);
  assert.equal(renderer.render({ ...frame, blocks: Array.from({ length: 49 }, () => block) }), null);
  for (const bad of [
    { ...frame, width: 0 }, { ...frame, height: NaN }, { ...frame, dpr: -1 },
    { ...frame, scale: 0 }, { ...frame, camX: Infinity }, { ...frame, blocks: null },
    { ...frame, blocks: [{ ...block, w: 0 }] }, { ...frame, blocks: [{ ...block, y: NaN }] },
  ]) assert.equal(renderer.render(bad), null);
  assert(renderer.render(frame), 'invalid numeric frames do not permanently disable an otherwise healthy renderer');

  let prevented = false;
  canvas.events.get('webglcontextlost')({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(renderer.render(frame), null, 'context loss returns the fallback sentinel');
  renderer.dispose();
  renderer.dispose();
  assert.equal(renderer.render(frame), null);
  assert.equal(canvas.events.size, 0);
  assert.deepEqual(b.stats(), { disposed: 1, releases: 1 });
}
{
  const b = boot({ maxDimension: 512 });
  const renderer = b.api.create();
  const canvas = renderer.render(frame);
  assert(canvas && canvas.width <= 512 && canvas.height <= 512);
  b.setLost(); // driver-reported loss even before event delivery
  assert.equal(renderer.render(frame), null);
  renderer.dispose();
}
for (const driverFailure of ['failRender', 'shaderError']) {
  const b = boot();
  const renderer = b.api.create();
  assert(renderer.render(frame));
  b[driverFailure]();
  assert.equal(renderer.render(frame), null, driverFailure);
  assert.equal(renderer.render(frame), null, 'failed renderer stays disabled');
  renderer.dispose();
}
console.log('PASS: offline Three.js loader/retry, real CPU projection matrices, DPR/size budgets, reused bounded mesh, invalid frame and context/shader/driver fallback (stub GL; no real GPU evidence).');
