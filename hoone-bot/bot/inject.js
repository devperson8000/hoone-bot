// Runs inside the proxied hoone.net page, before the game starts.
(() => {
  const B = (window.__bot = { canvases: [], keyTargets: [], wasm: [], raf: 0 });

  // Let us read the WebGL canvas after it has been drawn.
  const getCtx = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (/webgl/.test(type)) attrs = Object.assign({}, attrs, { preserveDrawingBuffer: true });
    if (!B.canvases.includes(this)) B.canvases.push(this);
    return getCtx.call(this, type, attrs);
  };

  // Learn where the game listens for keys.
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, ...rest) {
    if (/^key(down|up)$/.test(t)) {
      const n = this === window ? 'window' : this === document ? 'document' : (this.nodeName || 'other');
      if (!B.keyTargets.includes(n)) B.keyTargets.push(n);
    }
    return add.call(this, t, ...rest);
  };

  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (cb) => { B.raf++; return raf.call(window, cb); };

  for (const fn of ['instantiate', 'instantiateStreaming']) {
    const o = WebAssembly[fn];
    WebAssembly[fn] = async function (...a) {
      const res = await o.apply(this, a);
      const inst = res.instance || res;
      B.wasm.push({ fn, exports: Object.keys(inst.exports || {}).length });
      return res;
    };
  }

  const KEYS = { W: ['w', 'KeyW', 87], A: ['a', 'KeyA', 65], S: ['s', 'KeyS', 83], D: ['d', 'KeyD', 68],
    ' ': [' ', 'Space', 32], G: ['g', 'KeyG', 71] };
  B.key = (k, down) => {
    const [key, code, kc] = KEYS[k];
    const e = new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code, keyCode: kc, which: kc, bubbles: true, cancelable: true });
    (document.activeElement && document.activeElement !== document.body ? document.activeElement : (B.canvas() || document.body)).dispatchEvent(e);
  };

  B.canvas = () => B.canvases.slice().sort((a, b) => b.width * b.height - a.width * a.height)[0];

  B.probe = () => {
    const f = document.createElement('iframe');
    f.style.display = 'none';
    document.documentElement.appendChild(f);
    const base = new Set(Object.getOwnPropertyNames(f.contentWindow));
    f.remove();
    const globals = Object.getOwnPropertyNames(window).filter((k) => !base.has(k) && k !== '__bot').map((k) => {
      let v; try { v = window[k]; } catch (e) { return k + ': ?'; }
      return k + ': ' + typeof v + (v && typeof v === 'object' ? ' {' + Object.keys(v).slice(0, 12).join(',') + '}' : '');
    });
    const hud = [...document.querySelectorAll('body *')]
      .filter((e) => !e.children.length && e.textContent.trim())
      .slice(0, 60).map((e) => (e.id || e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 40));
    const c = B.canvas();
    return { url: location.href, canvas: c && [c.width, c.height], keyTargets: B.keyTargets, wasm: B.wasm, raf: B.raf, globals, hud };
  };
})();
