/* Render-only WebGL 2 adapter. The existing game loop remains authoritative. */
(function () {
  'use strict';
  const MAX_BLOCKS = 48;
  const MAX_DPR = 1.5;
  const MAX_PIXELS = 1500000;
  const HORIZONTAL = Math.SQRT2 * .75;
  const VERTICAL = Math.sqrt(1 + 2 * .36 ** 2);
  let pendingLoad = null;

  function load() {
    if (window.StackUpThree?.REVISION === '180') return Promise.resolve(true);
    if (pendingLoad) return pendingLoad;
    pendingLoad = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'vendor/three-r180.js';
      script.onload = () => resolve(window.StackUpThree?.REVISION === '180');
      script.onerror = () => { script.remove(); resolve(false); };
      document.head.appendChild(script);
    }).catch(() => false).then(ok => { if (!ok) pendingLoad = null; return ok; });
    return pendingLoad;
  }

  function create() {
    const T = window.StackUpThree;
    if (!T || T.REVISION !== '180') return null;
    const canvas = document.createElement('canvas');
    let gl, renderer, geometry, material, mesh;
    let lost = false, disposed = false;
    const onLost = event => { event.preventDefault(); lost = true; };
    canvas.addEventListener('webglcontextlost', onLost);
    function dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      mesh?.dispose();
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
      // Release the optional GPU context when switching back to Canvas 2D.
      try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
    }
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true, antialias: false, depth: true, stencil: false,
        premultipliedAlpha: true, preserveDrawingBuffer: false,
        powerPreference: 'low-power', failIfMajorPerformanceCaveat: true
      });
      if (!gl) { dispose(); return null; }
      renderer = new T.WebGLRenderer({ canvas, context: gl });
      renderer.setClearColor(0x000000, 0);
      renderer.debug.onShaderError = () => { lost = true; };
      const scene = new T.Scene();
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
      scene.add(new T.HemisphereLight(0xe4f5ff, 0x57617a, 2.1));
      const key = new T.DirectionalLight(0xfff3dc, 2.4);
      key.position.set(-3, 8, 6);
      scene.add(key);
      geometry = new T.BoxGeometry(1, 1, 1);
      material = new T.MeshStandardMaterial({ roughness: .58, metalness: .05 });
      mesh = new T.InstancedMesh(geometry, material, MAX_BLOCKS);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      scene.add(mesh);
      const dummy = new T.Object3D(), color = new T.Color(), white = new T.Color(0xffffff);
      let pixelW = 0, pixelH = 0;
      function render(frame) {
        if (lost || disposed || gl.isContextLost()) return null;
        try {
          const {width, height, dpr, anchor, scale, camX, blocks} = frame;
          if (![width,height,dpr,anchor,scale,camX].every(Number.isFinite) ||
              width <= 0 || height <= 0 || scale <= 0 || dpr <= 0 ||
              !Array.isArray(blocks) || blocks.length > MAX_BLOCKS) return null;
          const maxDimension = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), 4096);
          const ratio = Math.min(dpr, MAX_DPR, Math.sqrt(MAX_PIXELS / (width * height)),
            maxDimension / width, maxDimension / height);
          const w = Math.max(1, Math.floor(width * ratio)), h = Math.max(1, Math.floor(height * ratio));
          if (w !== pixelW || h !== pixelH) {
            renderer.setSize(w, h, false); pixelW = w; pixelH = h;
          }

          // Match the Canvas projection exactly, including its non-square axes.
          // Center around the current view so extremely tall towers remain stable.
          const originY = (anchor - height / 2) / scale;
          camera.position.set(2000, originY + 1440, 2000);
          camera.lookAt(0, originY, 0);
          camera.left = (-width / 2 + camX * scale) / (HORIZONTAL * scale);
          camera.right = (width / 2 + camX * scale) / (HORIZONTAL * scale);
          camera.top = height / (2 * VERTICAL * scale);
          camera.bottom = -camera.top;
          camera.updateProjectionMatrix();

          const skin = blocks[0]?.skin ?? 0;
          material.roughness = [.58,.26,.32,.38,.69,.45][skin] ?? .58;
          material.metalness = [.05,.08,.42,.02,.03,.12][skin] ?? .05;
          mesh.count = blocks.length;
          for (let i = 0; i < blocks.length; i++) {
            const b = blocks[i];
            if (![b.x,b.z,b.w,b.d,b.y,b.height].every(Number.isFinite) ||
                b.w <= 0 || b.d <= 0 || b.height <= 0) return null;
            dummy.position.set(b.x + b.w / 2, b.y + b.height / 2, b.z + b.d / 2);
            dummy.scale.set(b.w, b.height, b.d);
            dummy.rotation.set(0, 0, Number.isFinite(b.rotation) ? b.rotation : 0);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            color.set(b.color);
            if (b.role === 'moving') color.lerp(white, .12);
            mesh.setColorAt(i, color);
          }
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
          renderer.render(scene, camera);
          return lost || gl.isContextLost() ? null : canvas;
        } catch { lost = true; return null; }
      }
      return {render, dispose};
    } catch { dispose(); return null; }
  }
  window.StackUpWebGL = Object.freeze({load, create});
})();
