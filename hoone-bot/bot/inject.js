// Runs inside the proxied hoone.net page, before the game starts.
(() => {
  const B = (window.__bot = { canvases: [], keyTargets: [], wasm: [], speed: 1, frame: 0, onFrame: null });

  // Virtual clock: the game sees a steady 60 fps, and we can run it faster than real time.
  const realNow = performance.now.bind(performance);
  const nativeRAF = window.requestAnimationFrame.bind(window);
  const STEP = 1000 / 60;
  let vt = realNow(), acc = 0, last = vt, q = [], ids = 1;
  const d0 = Date.now() - vt;
  performance.now = () => vt;
  Date.now = () => d0 + vt;
  window.requestAnimationFrame = (cb) => { q.push([ids, cb]); return ids++; };
  window.cancelAnimationFrame = (id) => { q = q.filter((e) => e[0] !== id); };
  (function tick() {
    const r = realNow();
    acc += (B.speed * Math.min(r - last, 100)) / STEP; last = r;
    const f = Math.floor(acc); acc -= f;
    for (let i = 0; i < Math.min(f, 40); i++) {
      vt += STEP;
      const cbs = q; q = [];
      for (const [, cb] of cbs) { try { cb(vt); } catch (e) { console.error(e); } }
      B.frame++;
      if (B.onFrame) { try { B.onFrame(B.frame); } catch (e) { console.error(e); } }
    }
    nativeRAF(tick);
  })();

  // Let us read the WebGL canvas after it has been drawn.
  const getCtx = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (/webgl/.test(type)) attrs = Object.assign({}, attrs, { preserveDrawingBuffer: true });
    if (!B.canvases.includes(this)) B.canvases.push(this);
    return getCtx.call(this, type, attrs);
  };

  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, ...rest) {
    if (/^key(down|up)$/.test(t)) {
      const n = this === window ? 'window' : this === document ? 'document' : (this.nodeName || 'other');
      if (!B.keyTargets.includes(n)) B.keyTargets.push(n);
    }
    return add.call(this, t, ...rest);
  };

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
  B.canvas = () => B.canvases.slice().sort((a, b) => b.width * b.height - a.width * a.height)[0];
  B.key = (k, down) => {
    const [key, code, kc] = KEYS[k];
    const e = new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code, keyCode: kc, which: kc, bubbles: true, cancelable: true });
    (document.activeElement && document.activeElement !== document.body ? document.activeElement : (B.canvas() || document.body)).dispatchEvent(e);
  };

  // Reads the game's own on-screen display.
  B.hud = () => {
    const q1 = (s) => document.querySelector(s);
    const p = q1('.hud-pointer__label:not(.hud-pointer__label--player)');
    let dist = NaN;
    if (p) {
      const m = p.textContent.replace(/,/g, '').match(/([\d.]+)\s*(km|m)\b/i);
      if (m) dist = parseFloat(m[1]) * (m[2].toLowerCase() === 'km' ? 1000 : 1);
    }
    const ang = (e) => { if (!e) return 0; const m = new DOMMatrix(getComputedStyle(e).transform); return Math.atan2(m.b, m.a); };
    let angle = ang(q1('.hud-pointer__arrow'));
    if (!angle) angle = ang(q1('.hud-pointer'));
    const s = q1('.speedo__num'), m = q1('.mb-notch__name');
    return { dist, speed: s ? parseFloat(s.textContent) || 0 : 0, angle, map: m ? m.textContent.trim() : '' };
  };

  B.probe = () => {
    const f = document.createElement('iframe');
    f.style.display = 'none';
    document.documentElement.appendChild(f);
    const base = new Set(Object.getOwnPropertyNames(f.contentWindow));
    f.remove();
    const globals = Object.getOwnPropertyNames(window).filter((k) => !base.has(k) && k !== '__bot').map((k) => {
      let v; try { v = window[k]; } catch (e) { return k + ': ?'; }
      return k + ': ' + typeof v;
    });
    const c = B.canvas();
    return { url: location.href, canvas: c && [c.width, c.height], keyTargets: B.keyTargets, wasm: B.wasm, frame: B.frame, hud: B.hud(), globals };
  };
})();
