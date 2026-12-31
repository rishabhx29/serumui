/* Serum v0.4 — Group B faithful web demos
 * backlight, dither_grid, particle_field, magic_card, border_beam, circle_menu
 */
(function () {
  "use strict";

  // ── Shared vivid 16:10 sunset artwork (identical copy for Backlight halo) ──
  function backlightArtwork(idSuffix) {
    return `
<svg viewBox="0 0 440 275" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="rvsky${idSuffix}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b0ca3"/>
      <stop offset="28%" stop-color="#6b21ef"/>
      <stop offset="54%" stop-color="#ff2a85"/>
      <stop offset="82%" stop-color="#ff5e3a"/>
      <stop offset="100%" stop-color="#ffb347"/>
    </linearGradient>
    <radialGradient id="rvsun${idSuffix}" cx="50%" cy="42%" r="58%">
      <stop offset="0%" stop-color="#fff8d6"/>
      <stop offset="38%" stop-color="#ffd166"/>
      <stop offset="76%" stop-color="#ff7b3d"/>
      <stop offset="100%" stop-color="#ff2a85"/>
    </radialGradient>
    <radialGradient id="rvhal${idSuffix}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffb347" stop-opacity="0.65"/>
      <stop offset="50%" stop-color="#ff2a85" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ff2a85" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rvband${idSuffix}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ff5e3a" stop-opacity="0"/>
      <stop offset="50%" stop-color="#ff2a85" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#6b21ef" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="440" height="275" fill="url(#rvsky${idSuffix})"/>
  <circle cx="224" cy="184" r="135" fill="url(#rvhal${idSuffix})"/>
  <g fill="#ffffff">
    <circle cx="38" cy="28" r="1.2" opacity=".75"/><circle cx="86" cy="52" r=".9" opacity=".55"/>
    <circle cx="132" cy="22" r="1.3" opacity=".8"/><circle cx="178" cy="64" r=".8" opacity=".5"/>
    <circle cx="296" cy="34" r="1.2" opacity=".7"/><circle cx="344" cy="62" r=".9" opacity=".6"/>
    <circle cx="402" cy="26" r="1.4" opacity=".8"/><circle cx="254" cy="46" r=".8" opacity=".5"/>
    <circle cx="64" cy="88" r=".8" opacity=".45"/><circle cx="376" cy="102" r=".9" opacity=".5"/>
  </g>
  <circle cx="222" cy="184" r="58" fill="url(#rvsun${idSuffix})"/>
  <g fill="#b31974" opacity=".32">
    <rect x="164" y="178" width="116" height="3" rx="1.5"/>
    <rect x="164" y="190" width="116" height="4" rx="2"/>
    <rect x="164" y="203" width="116" height="5" rx="2.5"/>
  </g>
  <path d="M0 208 L42 168 L78 192 L118 146 L162 190 L204 162 L258 204 L304 158 L352 196 L396 170 L440 206 L440 275 L0 275 Z" fill="#3c1468" opacity=".88"/>
  <path d="M0 232 L34 204 L84 176 L132 214 L186 186 L236 222 L286 194 L338 222 L386 198 L440 228 L440 275 L0 275 Z" fill="#240b49" opacity=".94"/>
  <path d="M0 252 L58 218 L112 244 L168 224 L228 252 L290 226 L352 248 L404 224 L440 244 L440 275 L0 275 Z" fill="#120626"/>
  <rect x="0" y="128" width="440" height="70" fill="url(#rvband${idSuffix})"/>
</svg>`;
  }

  // ── 2. Dither math (Bayer 4x4 / 8x8 + procedural field functions) ──
  const LAT = new Float32Array(256 * 256);
  (function seedLattice() {
    let s = 0x9e3779b9;
    for (let i = 0; i < LAT.length; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      LAT[i] = ((s >>> 0) % 100000) / 100000;
    }
  })();
  function hv(x, y) { return LAT[((x & 255) + ((y & 255) << 8))]; }
  function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = hv(ix, iy), b = hv(ix + 1, iy), c = hv(ix, iy + 1), d = hv(ix + 1, iy + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  function fbm(x, y) {
    let sum = 0, amp = 0.5, norm = 0;
    for (let i = 0; i < 3; i++) {
      sum += amp * vnoise(x, y);
      norm += amp;
      const nx = (0.8 * x - 0.6 * y) * 2 + 11.7;
      const ny = (0.6 * x + 0.8 * y) * 2 + 11.7;
      x = nx; y = ny; amp *= 0.5;
    }
    return sum / norm;
  }
  function smoothstep(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  function bayerTable(M) {
    const t = new Float32Array(M * M);
    const levels = M === 8 ? 3 : 2;
    const cells = M * M;
    for (let y = 0; y < M; y++) {
      for (let x = 0; x < M; x++) {
        let cx = x, cy = y, sum = 0, weight = cells * 0.25;
        for (let i = 0; i < levels; i++) {
          const bx = cx % 2, by = cy % 2;
          sum += weight * ((2 * bx + 3 * by) % 4);
          cx = Math.floor(cx * 0.5);
          cy = Math.floor(cy * 0.5);
          weight *= 0.25;
        }
        t[y * M + x] = (sum + 0.5) / cells;
      }
    }
    return t;
  }
  const BAYER4 = bayerTable(4);
  const BAYER8 = bayerTable(8);

  function fieldValue(pat, uvX, uvY, px, py, W, H, t) {
    if (pat === "glow") {
      const cx = 0.5 * W + Math.sin(t * 0.21) * 0.05 * W;
      const cy = 0.5 * H + Math.cos(t * 0.17) * 0.05 * H;
      const r = 0.5 * Math.min(W, H);
      const d = Math.hypot(px - cx, py - cy) / r;
      const n = fbm(px / 170 + t * 0.05, py / 170 - t * 0.04);
      return Math.exp(-1.7 * d * d) * (0.75 + 0.45 * n) + 0.12 * n * Math.exp(-d);
    }
    if (pat === "aurora") {
      const sway = fbm(px / 600, t * 0.05);
      const d = uvY - (0.45 + 0.35 * (sway - 0.5));
      const curtain = d > 0 ? Math.exp(-d * 4.0) : Math.exp(d * 22.0);
      const rays = fbm(px / 70 + sway * 6.0, py / 900 - t * 0.08);
      const shimmer = fbm(px / 40 - t * 0.05, 3.0);
      return curtain * (0.25 + 0.75 * smoothstep(0.3, 0.75, rays)) * (0.6 + 0.5 * shimmer);
    }
    // horizon
    const r = Math.max(Math.min(W * 0.42, H * 0.8), 90);
    const dx = (px - 0.5 * W) / (1.25 * r);
    const dy = (py - (-0.15 * r)) / r;
    const wobble = fbm(Math.atan2(dy, dx) * 1.8, t * 0.04) - 0.5;
    const rim = Math.hypot(dx, dy) * (1.0 + 0.14 * wobble);
    const sun = Math.exp(-3.4 * Math.max(rim - 0.42, 0.0)) * 0.78;
    const h = py / r;
    const drift = (fbm(px / 320, t * 0.03) - 0.5) * 2.4;
    const band = 0.5 + 0.5 * Math.sin(Math.log(1.0 + 7.0 * h) * 8.0 - t * 0.45 + drift);
    const haze = smoothstep(0.25, 0.95, band) * Math.exp(-1.9 * h) * 0.5;
    const ground = Math.exp(-py / 22.0) * 0.32;
    const sides = smoothstep(0.0, 0.2, uvX) * (1 - smoothstep(0.8, 1.0, uvX));
    return (sun * (1.0 + haze) + haze * 0.35 + ground) * sides * (1.0 + 0.04 * Math.sin(t * 0.4));
  }

  // ── 6. Circle menu icon set ──
  const CM_ITEMS = [
    { label: "Home", icon: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>' },
    { label: "Projects", icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="m10 17-2 4"/><path d="m14 17 2 4"/>' },
    { label: "Skills", icon: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>' },
    { label: "Articles", icon: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>' },
    { label: "Lab", icon: '<path d="M10 2v7.53a2 2 0 0 1-.21.9L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.07-10.12A2 2 0 0 1 14 9.53V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>' },
    { label: "About", icon: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' },
    { label: "Contact", icon: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>' }
  ];

  function runCleanup(d) {
    if (typeof d._rvBCleanup === "function") {
      const fn = d._rvBCleanup;
      d._rvBCleanup = null;
      fn();
    }
  }

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {
    // ══════════════════ 1. BACKLIGHT ══════════════════
    backlight: {
      html() {
        return `<div id="d" class="stage-inner rv-backlight">
          <div class="rv-bl-stage">
            <div class="rv-bl-wrap" style="--bl-blur:42px;--bl-opacity:0.95">
              <div class="rv-bl-floor"></div>
              <div class="rv-bl-glow">${backlightArtwork("g")}</div>
              <div class="rv-bl-media">
                ${backlightArtwork("m")}
                <div class="rv-bl-play"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14z"/></svg></div>
                <div class="rv-bl-caption"><span class="rv-bl-live"></span>SERUM STUDIO</div>
              </div>
            </div>
            <div class="rv-bl-controls">
              <label class="rv-bl-slider">
                <div class="rv-bl-slider-head"><span>Blur</span><span data-bl-blurval>42px</span></div>
                <input type="range" min="10" max="90" step="1" value="42" data-bl-blur aria-label="Blur radius">
              </label>
              <label class="rv-bl-slider">
                <div class="rv-bl-slider-head"><span>Intensity</span><span data-bl-intval>95%</span></div>
                <input type="range" min="0.2" max="1" step="0.01" value="0.95" data-bl-int aria-label="Backlight intensity">
              </label>
            </div>
          </div>
          <div class="rv-out mono" data-out>blur 42px · intensity 95%</div>
        </div>`;
      },
      mount(d, out) {
        runCleanup(d);
        const wrap = d.querySelector(".rv-bl-wrap");
        const blur = d.querySelector("[data-bl-blur]");
        const inten = d.querySelector("[data-bl-int]");
        const blurVal = d.querySelector("[data-bl-blurval]");
        const intVal = d.querySelector("[data-bl-intval]");
        const sync = () => {
          const b = parseFloat(blur.value) || 42;
          const t = parseFloat(inten.value) || 0.95;
          wrap.style.setProperty("--bl-blur", b + "px");
          wrap.style.setProperty("--bl-opacity", t.toFixed(3));
          blurVal.textContent = Math.round(b) + "px";
          intVal.textContent = Math.round(t * 100) + "%";
          const msg = `blur ${Math.round(b)}px · intensity ${Math.round(t * 100)}%`;
          out(msg);
        };
        blur.addEventListener("input", sync);
        inten.addEventListener("input", sync);
        sync();
        const cleanup = () => {
          blur.removeEventListener("input", sync);
          inten.removeEventListener("input", sync);
        };
        d._rvBCleanup = cleanup;
        return cleanup;
      }
    },

    // ══════════════════ 2. DITHER GRID ══════════════════
    dither_grid: {
      html() {
        return `<div id="d" class="stage-inner rv-dither">
          <div class="rv-dither-wrap">
            <div class="rv-dither-toolbar">
              <div class="rv-pill-row" data-dither-pats>
                <button type="button" class="rv-pill rv-on" data-pat="horizon">Horizon</button>
                <button type="button" class="rv-pill" data-pat="glow">Glow</button>
                <button type="button" class="rv-pill" data-pat="aurora">Aurora</button>
              </div>
              <div class="rv-pill-row" data-dither-mats>
                <button type="button" class="rv-pill" data-mat="4">4×4</button>
                <button type="button" class="rv-pill rv-on" data-mat="8">8×8</button>
              </div>
            </div>
            <canvas class="rv-dither-canvas" width="640" height="320"></canvas>
            <div class="rv-dither-foot">
              <span class="rv-hint">Move cursor to illuminate · Bayer ordered dither</span>
              <div class="rv-out mono" data-out>horizon · matrix 8×8 · 30 fps</div>
            </div>
          </div>
        </div>`;
      },
      mount(d, out) {
        runCleanup(d);
        const canvas = d.querySelector(".rv-dither-canvas");
        const ctx = canvas.getContext("2d");
        const patBtns = Array.from(d.querySelectorAll("[data-pat]"));
        const matBtns = Array.from(d.querySelectorAll("[data-mat]"));
        let pat = "horizon";
        let matrix = 8;
        patBtns.forEach((b) => b.classList.toggle("rv-on", b.dataset.pat === pat));
        matBtns.forEach((b) => b.classList.toggle("rv-on", Number(b.dataset.mat) === matrix));

        const CW = 160, CH = 80, CELL = 4, FW = 640, FH = 320;
        const vals = new Float32Array(CW * CH);
        const haloTmp = new Float32Array(CW * CH);
        const halo = new Float32Array(CW * CH);
        // 24-step dim crimson -> accent -> bright warm ramp
        const ramp = [];
        const stops = [[0x7a, 0x2e, 0x2b], [0xe8, 0x60, 0x5b], [0xff, 0xb4, 0xa8]];
        for (let i = 0; i < 24; i++) {
          const t = i / 23;
          const seg = t < 0.5 ? 0 : 1;
          const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
          const c = stops[seg], n = stops[seg + 1];
          const r = Math.round(c[0] + (n[0] - c[0]) * u);
          const g = Math.round(c[1] + (n[1] - c[1]) * u);
          const b = Math.round(c[2] + (n[2] - c[2]) * u);
          ramp.push(`rgb(${r},${g},${b})`);
        }

        let px = -999, py = -999, pOn = 0, t = 10.0;
        const ripples = [];
        const onMove = (e) => {
          const r = canvas.getBoundingClientRect();
          px = ((e.clientX - r.left) / r.width) * FW;
          py = ((e.clientY - r.top) / r.height) * FH;
          pOn = 1;
        };
        const onClick = (e) => {
          const r = canvas.getBoundingClientRect();
          const rx = ((e.clientX - r.left) / r.width) * FW;
          const ry = ((e.clientY - r.top) / r.height) * FH;
          ripples.push({ x: rx, y: FH - ry, birth: t });
          if (ripples.length > 3) ripples.shift();
          out(`${pat} · ripple pulse emitted`);
        };
        const onLeave = () => { pOn = 0; px = -999; py = -999; };
        canvas.addEventListener("pointermove", onMove);
        canvas.addEventListener("pointerdown", onClick);
        canvas.addEventListener("pointerleave", onLeave);

        const setPat = (p) => {
          pat = p;
          patBtns.forEach((b) => b.classList.toggle("rv-on", b.dataset.pat === pat));
          const msg = `${pat} · matrix ${matrix}×${matrix} · 30 fps`;
          out(msg);
          drawFrame();
        };
        const setMat = (m) => {
          matrix = m;
          matBtns.forEach((b) => b.classList.toggle("rv-on", Number(b.dataset.mat) === matrix));
          out(`${pat} · matrix ${matrix}×${matrix} · 30 fps`);
          drawFrame();
        };
        const patHandlers = patBtns.map((b) => {
          const h = () => setPat(b.dataset.pat);
          b.addEventListener("click", h);
          return () => b.removeEventListener("click", h);
        });
        const matHandlers = matBtns.map((b) => {
          const h = () => setMat(Number(b.dataset.mat));
          b.addEventListener("click", h);
          return () => b.removeEventListener("click", h);
        });

        function drawFrame() {
          ctx.fillStyle = "#0a0d12";
          ctx.fillRect(0, 0, FW, FH);
          for (let gy = 0; gy < CH; gy++) {
            const rowN = (gy + 0.5) / CH;
            const uvY = 1 - rowN;
            const pyField = uvY * FH;
            for (let gx = 0; gx < CW; gx++) {
              const uvX = (gx + 0.5) / CW;
              const pxField = uvX * FW;
              vals[gy * CW + gx] = fieldValue(pat, uvX, uvY, pxField, pyField, FW, FH, t);
            }
          }
          // Separable box blur (radius 3 cells) for the bloom/halo term.
          for (let y = 0; y < CH; y++) {
            for (let x = 0; x < CW; x++) {
              let s = 0, c = 0;
              for (let k = -3; k <= 3; k++) {
                const xx = x + k;
                if (xx >= 0 && xx < CW) { s += vals[y * CW + xx]; c++; }
              }
              haloTmp[y * CW + x] = s / c;
            }
          }
          for (let y = 0; y < CH; y++) {
            for (let x = 0; x < CW; x++) {
              let s = 0, c = 0;
              for (let k = -3; k <= 3; k++) {
                const yy = y + k;
                if (yy >= 0 && yy < CH) { s += haloTmp[yy * CW + x]; c++; }
              }
              halo[y * CW + x] = s / c;
            }
          }
          const bayer = matrix === 4 ? BAYER4 : BAYER8;
          const intensity = 0.84;
          const cxScreen = px, cyScreen = FH - py; // pointer in top-down canvas coords
          for (let gy = 0; gy < CH; gy++) {
            for (let gx = 0; gx < CW; gx++) {
              const i = gy * CW + gx;
              let v = vals[i] + 0.55 * halo[i] * 0.6;
              const over = Math.max(v - 0.85, 0);
              v = Math.min(v, 0.85) + over / (1 + 4 * over);
              v = Math.max(0, Math.min(1, v * intensity));
              if (pOn) {
                const dx = (gx + 0.5) * CELL - cxScreen;
                const dy = (gy + 0.5) * CELL - cyScreen;
                const glow = Math.exp(-(dx * dx + dy * dy) / 5200);
                v = Math.min(v + glow * (0.42 + 0.5 * v), 1);
              }
              if (ripples.length) {
                for (let ri = 0; ri < ripples.length; ri++) {
                  const rp = ripples[ri];
                  const age = t - rp.birth;
                  if (age > 1.8) continue;
                  const dist = Math.hypot((gx + 0.5) * CELL - rp.x, (gy + 0.5) * CELL - rp.y);
                  const rad = age * 260;
                  const ring = Math.exp(-Math.pow((dist - rad) / 26, 2)) * (1 - age / 1.8);
                  v = Math.min(1, v + ring * 0.72);
                }
              }
              v = Math.max(v - 0.025, 0) / 0.975;
              const threshold = bayer[(gy % matrix) * matrix + (gx % matrix)];
              if (v > threshold) {
                const lvl = Math.min(23, Math.floor(v * 24));
                ctx.fillStyle = ramp[lvl];
                const sz = v > 0.74 ? 4 : v > 0.28 ? 3 : 2;
                const off = (4 - sz) * 0.5;
                ctx.fillRect(gx * CELL + off, gy * CELL + off, sz, sz);
              }
            }
          }
        }

        drawFrame();
        let last = performance.now();
        const timer = setInterval(() => {
          const now = performance.now();
          t += Math.min(0.1, (now - last) / 1000);
          last = now;
          drawFrame();
        }, 1000 / 30);

        const cleanup = () => {
          clearInterval(timer);
          canvas.removeEventListener("pointermove", onMove);
          canvas.removeEventListener("pointerdown", onClick);
          canvas.removeEventListener("pointerleave", onLeave);
          patHandlers.forEach((f) => f());
          matHandlers.forEach((f) => f());
        };
        d._rvBCleanup = cleanup;
        return cleanup;
      }
    },

    // ══════════════════ 3. PARTICLE FIELD ══════════════════
    particle_field: {
      html() {
        return `<div id="d" class="stage-inner rv-particles">
          <div class="rv-pf-stage">
            <canvas class="rv-pf-canvas"></canvas>
            <div class="rv-pf-badge"><span class="rv-pf-dot"></span>Floating 3D particles · polar orbit + perspective FOV</div>
          </div>
          <div class="rv-out mono" data-out>240 particles · depth 0.75 · swirl + upward drift</div>
        </div>`;
      },
      mount(d, out) {
        runCleanup(d);
        const stage = d.querySelector(".rv-pf-stage");
        const canvas = d.querySelector(".rv-pf-canvas");
        const ctx = canvas.getContext("2d");
        const depth = 0.75;
        const fov = 800 - depth * 600;            // 350
        const pd = 100 + depth * 700;             // 625
        const depthRange = depth * Math.min(400, fov + pd - 1);
        const COUNT = 240;
        const parts = [];
        let W = 640, H = 320, dpr = 1;
        let parallax = 0, targetParallax = 0;

        const spawn = (init) => {
          const size = Math.max(0.5, 5 - 2 + Math.random() * 4);
          return {
            angle: Math.random() * Math.PI * 2,
            radius: (0.12 + Math.random() * 0.88) * Math.max(W, H) * 1.15,
            y: init ? (Math.random() - 0.5) * H * 1.9 : H * 0.95,
            size,
            angularSpeed: 0.0045 + Math.random() * 0.0055,
            baseAlpha: Math.min(1.0, 0.58 + Math.random() * 0.4),
            crimson: Math.random() < 0.28,
            sx: 0, sy: 0, scale: 1
          };
        };

        const resize = () => {
          const r = stage.getBoundingClientRect();
          W = Math.max(200, r.width);
          H = Math.max(160, r.height);
          dpr = Math.min(2, window.devicePixelRatio || 1);
          canvas.width = Math.round(W * dpr);
          canvas.height = Math.round(H * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        for (let i = 0; i < COUNT; i++) parts.push(spawn(true));

        const onMove = (e) => {
          const r = stage.getBoundingClientRect();
          targetParallax = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 0.45;
        };
        const onLeave = () => { targetParallax = 0; };
        stage.addEventListener("pointermove", onMove);
        stage.addEventListener("pointerleave", onLeave);
        window.addEventListener("resize", resize);

        let raf = 0;
        let last = performance.now();
        const tick = (now) => {
          const dt = Math.min(2.5, (now - last) / 16.6667);
          last = now;
          parallax += (targetParallax - parallax) * 0.06;
          ctx.clearRect(0, 0, W, H);

          for (const p of parts) {
            p.angle += p.angularSpeed * dt;
            p.y -= 0.85 * dt;
            if (p.y < -H * 1.05) {
              p.y = H * 1.05;
              p.radius = (0.1 + Math.random() * 0.9) * Math.max(W, H) * 1.1;
            }
            const denom = Math.max(1, fov + pd + Math.sin(p.angle) * depthRange);
            const scale = fov / denom;
            const a = p.angle + parallax;
            p.sx = W / 2 + Math.cos(a) * p.radius * scale * 1.05;
            p.sy = H / 2 + p.y * scale * 0.85;
            p.scale = scale;
          }
          parts.sort((a, b) => a.scale - b.scale);

          ctx.globalCompositeOperation = "lighter";
          for (const p of parts) {
            const r = Math.max(0.75, p.size * p.scale * 1.05);
            const depthAlpha = Math.min(1, p.baseAlpha * Math.min(1.3, Math.max(0.35, (p.scale - 0.18) * 1.65)));
            // Soft luminous halo + crisp bright core
            ctx.beginPath();
            ctx.fillStyle = p.crimson
              ? `rgba(232,96,91,${(depthAlpha * 0.24).toFixed(3)})`
              : `rgba(139,92,246,${(depthAlpha * 0.26).toFixed(3)})`;
            ctx.arc(p.sx, p.sy, r * 3.0, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.fillStyle = p.crimson
              ? `rgba(255,132,124,${depthAlpha.toFixed(3)})`
              : `rgba(186,164,255,${depthAlpha.toFixed(3)})`;
            ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalCompositeOperation = "source-over";
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);

        const cleanup = () => {
          cancelAnimationFrame(raf);
          stage.removeEventListener("pointermove", onMove);
          stage.removeEventListener("pointerleave", onLeave);
          window.removeEventListener("resize", resize);
        };
        d._rvBCleanup = cleanup;
        return cleanup;
      }
    },

    // ══════════════════ 4. MAGIC CARD ══════════════════
    magic_card: {
      html() {
        const spark = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>';
        const layers = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
        return `<div id="d" class="stage-inner rv-magic">
          <div class="rv-mc-wrap">
            <div class="rv-pill-row">
              <button type="button" class="rv-pill rv-on" data-mc-mode="gradient">Gradient</button>
              <button type="button" class="rv-pill" data-mc-mode="orb">Orb</button>
            </div>
            <div class="rv-mc-grid">
              <div class="rv-mc-card" data-mc-card>
                <div class="rv-mc-fill"></div>
                <div class="rv-mc-glow"></div>
                <div class="rv-mc-orb"></div>
                <div class="rv-mc-content">
                  <div class="rv-mc-icon">${spark}</div>
                  <h3 class="rv-mc-title">Radial spotlight border</h3>
                  <p class="rv-mc-desc">A 1px #9E7AFF → #FE8BBB radial gradient tracks your cursor along the border, paired with a soft interior glow.</p>
                  <div class="rv-mc-tags"><span class="rv-mc-tag">#9E7AFF</span><span class="rv-mc-tag">#FE8BBB</span><span class="rv-mc-tag">200px</span></div>
                </div>
              </div>
              <div class="rv-mc-card" data-mc-card>
                <div class="rv-mc-fill"></div>
                <div class="rv-mc-glow"></div>
                <div class="rv-mc-orb"></div>
                <div class="rv-mc-content">
                  <div class="rv-mc-icon">${layers}</div>
                  <h3 class="rv-mc-title">Pointer-tracked glow</h3>
                  <p class="rv-mc-desc">Two lighting modes: masked gradient border or a spring-trailing orange-to-violet orb behind content.</p>
                  <button type="button" class="rv-mc-link" data-mc-explore>Explore <span>→</span></button>
                </div>
              </div>
            </div>
            <div class="rv-out mono" data-out>Hover cards to move spotlight · toggle Orb for spring glow</div>
          </div>
        </div>`;
      },
      mount(d, out) {
        runCleanup(d);
        const cards = Array.from(d.querySelectorAll("[data-mc-card]"));
        const pills = Array.from(d.querySelectorAll("[data-mc-mode]"));
        const explore = d.querySelector("[data-mc-explore]");
        const isOrbInit = cards[0] && cards[0].classList.contains("rv-mc-orbmode");
        let mode = isOrbInit ? "orb" : "gradient";

        const states = cards.map((card) => {
          const rect = card.getBoundingClientRect();
          return { card, rect, x: rect.width / 2, y: rect.height / 2, vx: 0, vy: 0, tx: rect.width / 2, ty: rect.height / 2, vis: mode === "orb" ? 0.45 : 0, tv: mode === "orb" ? 0.45 : 0 };
        });

        const applyModeUI = () => {
          pills.forEach((b) => b.classList.toggle("rv-on", b.dataset.mcMode === mode));
          cards.forEach((c) => {
            c.classList.toggle("rv-mc-orbmode", mode === "orb");
            if (mode !== "orb") {
              const orb = c.querySelector(".rv-mc-orb");
              orb.style.opacity = "0";
            }
          });
        };

        const onModeClick = (m) => {
          mode = m;
          applyModeUI();
          states.forEach((s) => {
            s.tx = s.card.offsetWidth / 2; s.ty = s.card.offsetHeight / 2;
            if (mode === "orb") {
              s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0;
              s.vis = 0.5; s.tv = 0.6;
            } else {
              s.tv = 0;
              s.card.style.setProperty("--mx", "-300px");
              s.card.style.setProperty("--my", "-300px");
            }
          });
          out(mode === "orb" ? "mode: orb · #ee4f27 → #6b21ef spring glow" : "mode: gradient · #9E7AFF → #FE8BBB radial border");
        };
        const pillHandlers = pills.map((b) => {
          const h = () => onModeClick(b.dataset.mcMode);
          b.addEventListener("click", h);
          return () => b.removeEventListener("click", h);
        });
        applyModeUI();

        const removers = [];
        states.forEach((s) => {
          const onMove = (e) => {
            const r = s.card.getBoundingClientRect();
            s.rect = r;
            const z = window.PreviewZoom.scale(s.card);
            const mx = (e.clientX - r.left) / z, my = (e.clientY - r.top) / z;
            s.card.style.setProperty("--mx", mx.toFixed(1) + "px");
            s.card.style.setProperty("--my", my.toFixed(1) + "px");
            s.tx = mx; s.ty = my;
            if (mode === "orb") s.tv = 0.85;
          };
          const onEnter = (e) => {
            onMove(e);
            if (mode === "orb") s.tv = 0.85;
          };
          const onLeave = () => {
            if (mode === "gradient") {
              s.card.style.setProperty("--mx", "-300px");
              s.card.style.setProperty("--my", "-300px");
            }
            s.tv = 0;
          };
          s.card.addEventListener("pointermove", onMove);
          s.card.addEventListener("pointerenter", onEnter);
          s.card.addEventListener("pointerleave", onLeave);
          removers.push(() => {
            s.card.removeEventListener("pointermove", onMove);
            s.card.removeEventListener("pointerenter", onEnter);
            s.card.removeEventListener("pointerleave", onLeave);
          });
        });
        const onExplore = () => out("Explore clicked · magic-card (" + mode + ")");
        explore.addEventListener("click", onExplore);

        let raf = 0, last = performance.now();
        const loop = (now) => {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const k = 250, c = 30, m = 0.6;
          states.forEach((s) => {
            if (mode !== "orb") return;
            const steps = 6;
            const h = dt / steps;
            for (let i = 0; i < steps; i++) {
              s.vx += ((k * (s.tx - s.x) - c * s.vx) / m) * h;
              s.vy += ((k * (s.ty - s.y) - c * s.vy) / m) * h;
              s.x += s.vx * h;
              s.y += s.vy * h;
            }
            s.vis += (s.tv - s.vis) * Math.min(1, dt * 10);
            const orb = s.card.querySelector(".rv-mc-orb");
            orb.style.transform = `translate(${(s.x - 130).toFixed(1)}px, ${(s.y - 130).toFixed(1)}px)`;
            orb.style.opacity = s.vis.toFixed(3);
          });
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        const cleanup = () => {
          cancelAnimationFrame(raf);
          removers.forEach((f) => f());
          pillHandlers.forEach((f) => f());
          explore.removeEventListener("click", onExplore);
        };
        d._rvBCleanup = cleanup;
        return cleanup;
      }
    },

    // ══════════════════ 5. BORDER BEAM ══════════════════
    border_beam: {
      html() {
        const chev = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
        return `<div id="d" class="stage-inner rv-borderbeam">
          <div class="rv-bb-stage">
            <div class="rv-beam-wrap" data-bb-wrap>
              <div class="rv-beam-bloom"></div>
              <div class="rv-beam-ring"></div>
              <div class="rv-bb-composer">
                <div class="rv-bb-top">
                  <span class="rv-bb-chip">@</span>
                  <input class="rv-bb-input" type="text" placeholder="Build anything..." aria-label="Prompt" data-bb-input>
                </div>
                <div class="rv-bb-bottom">
                  <div class="rv-bb-pills">
                    <button type="button" class="rv-bb-pill" data-bb-agent>Agent ${chev}</button>
                    <button type="button" class="rv-bb-pill" data-bb-auto>Auto ${chev}</button>
                  </div>
                  <button type="button" class="rv-bb-send" data-bb-send aria-label="Send prompt">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="rv-pill-row" style="margin-top:12px">
            <button type="button" class="rv-pill rv-on" data-bb-color="colorful">colorful</button>
            <button type="button" class="rv-pill" data-bb-color="mono">mono</button>
            <button type="button" class="rv-pill" data-bb-play>Pause</button>
          </div>
          <div class="rv-out mono" data-out>colorful · 6s orbit · hue-rotate active</div>
        </div>`;
      },
      mount(d, out) {
        runCleanup(d);
        const wrap = d.querySelector("[data-bb-wrap]");
        const input = d.querySelector("[data-bb-input]");
        const sendBtn = d.querySelector("[data-bb-send]");
        const agentBtn = d.querySelector("[data-bb-agent]");
        const autoBtn = d.querySelector("[data-bb-auto]");
        const colorBtns = Array.from(d.querySelectorAll("[data-bb-color]"));
        const playBtn = d.querySelector("[data-bb-play]");

        let mode = wrap.classList.contains("rv-beam-mono") ? "mono" : "colorful";
        let playing = !wrap.classList.contains("rv-beam-paused");
        let angle = 0;

        const report = () => out(`${mode} · ${playing ? "playing (6s orbit)" : "paused"}`);
        const syncUI = () => {
          wrap.classList.toggle("rv-beam-mono", mode === "mono");
          wrap.classList.toggle("rv-beam-paused", !playing);
          colorBtns.forEach((b) => b.classList.toggle("rv-on", b.dataset.bbColor === mode));
          playBtn.textContent = playing ? "Pause" : "Play";
        };
        syncUI();

        const colorHandlers = colorBtns.map((b) => {
          const h = () => { mode = b.dataset.bbColor; syncUI(); report(); };
          b.addEventListener("click", h);
          return () => b.removeEventListener("click", h);
        });
        const onPlay = () => { playing = !playing; syncUI(); report(); };
        playBtn.addEventListener("click", onPlay);

        const chev = agentBtn.querySelector("svg") ? agentBtn.querySelector("svg").outerHTML : "";
        const agents = ["Agent", "Plan", "Ask"], autos = ["Auto", "Manual"];
        let ai = 0, ui = 0;
        const onAgent = () => {
          ai = (ai + 1) % agents.length;
          agentBtn.innerHTML = agents[ai] + " " + chev;
          out("mode: " + agents[ai]);
        };
        const onAuto = () => {
          ui = (ui + 1) % autos.length;
          autoBtn.innerHTML = autos[ui] + " " + chev;
          out("execution: " + autos[ui]);
        };
        agentBtn.addEventListener("click", onAgent);
        autoBtn.addEventListener("click", onAuto);

        const submit = () => {
          const v = input.value.trim();
          if (v) {
            out(`sent: "${v}" · ${agents[ai]}/${autos[ui]}`);
            input.value = "";
          } else {
            out(`prompt ready · ${agents[ai]} · ${autos[ui]}`);
          }
        };
        const onKey = (e) => { if (e.key === "Enter") submit(); };
        sendBtn.addEventListener("click", submit);
        input.addEventListener("keydown", onKey);

        let raf = 0, last = performance.now();
        const loop = (now) => {
          const dt = Math.min(0.1, (now - last) / 1000);
          last = now;
          if (playing) {
            angle = (angle + dt * 60) % 360;
            wrap.style.setProperty("--beam-a", angle.toFixed(2) + "deg");
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        const cleanup = () => {
          cancelAnimationFrame(raf);
          colorHandlers.forEach((f) => f());
          playBtn.removeEventListener("click", onPlay);
          agentBtn.removeEventListener("click", onAgent);
          autoBtn.removeEventListener("click", onAuto);
          sendBtn.removeEventListener("click", submit);
          input.removeEventListener("keydown", onKey);
        };
        d._rvBCleanup = cleanup;
        return cleanup;
      }
    },

    // ══════════════════ 6. CIRCLE MENU ══════════════════
    circle_menu: {
      html() {
        const R = 112;
        const items = CM_ITEMS.map((it, i) => {
          const a = (-90 + (i * 360) / CM_ITEMS.length) * (Math.PI / 180);
          const x = +(Math.cos(a) * R).toFixed(2);
          const y = +(Math.sin(a) * R).toFixed(2);
          const side = x < -14 ? "rv-tip-left" : "";
          return `<button type="button" class="rv-cm-item ${side}" style="transform:translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)" data-cm-item="${i}" data-x="${x}" data-y="${y}" aria-label="${it.label}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${it.icon}</svg>
            <span class="rv-cm-tip">${it.label}</span>
          </button>`;
        }).join("");
        return `<div id="d" class="stage-inner rv-circlemenu">
          <div class="rv-cm-stage rv-cm-open" data-cm-stage>
            <div class="rv-cm-glow"></div>
            <div class="rv-cm-orbit"></div>
            ${items}
            <button type="button" class="rv-cm-trigger" data-cm-trigger aria-label="Toggle menu">
              <span class="rv-cm-plus"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg></span>
            </button>
            <div class="rv-cm-badge" data-cm-badge>Select a destination</div>
          </div>
          <div class="rv-out mono" data-out>menu expanded · click center to collapse · Esc closes</div>
        </div>`;
      },
      mount(d, out) {
        runCleanup(d);
        const stage = d.querySelector("[data-cm-stage]");
        const trigger = d.querySelector("[data-cm-trigger]");
        const badge = d.querySelector("[data-cm-badge]");
        const items = Array.from(d.querySelectorAll("[data-cm-item]"));
        let open = stage.classList.contains("rv-cm-open");
        let active = -1;

        const render = (animate) => {
          stage.classList.toggle("rv-cm-open", open);
          items.forEach((el, i) => {
            const x = el.dataset.x, y = el.dataset.y;
            el.style.transitionDelay = open
              ? `${(i * 0.03).toFixed(2)}s, ${(i * 0.03).toFixed(2)}s, 0s, 0s, 0s`
              : `${((items.length - i) * 0.02).toFixed(2)}s, ${((items.length - i) * 0.02).toFixed(2)}s, 0s, 0s, 0s`;
            if (!animate) el.style.transitionDuration = "0s";
            el.style.transform = open
              ? `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)`
              : "translate(-50%, -50%) scale(0)";
            el.style.opacity = open ? "1" : "0";
            if (!animate) {
              void el.offsetWidth;
              el.style.transitionDuration = "";
            }
            el.classList.toggle("rv-cm-active", i === active);
          });
        };
        render(false);

        const onTrigger = () => {
          open = !open;
          render(true);
          out(open ? "menu expanded" : "menu collapsed");
        };
        trigger.addEventListener("click", onTrigger);

        const itemHandlers = items.map((el, i) => {
          const h = () => {
            active = i;
            const label = CM_ITEMS[i].label;
            badge.innerHTML = `Active · <b>${label}</b>`;
            items.forEach((b, j) => b.classList.toggle("rv-cm-active", j === active));
            out("selected: " + label);
          };
          el.addEventListener("click", h);
          return () => el.removeEventListener("click", h);
        });

        const onKey = (e) => {
          if (e.key === "Escape" && open) {
            open = false;
            render(true);
            out("menu closed (Escape)");
          }
        };
        window.addEventListener("keydown", onKey);

        const cleanup = () => {
          trigger.removeEventListener("click", onTrigger);
          itemHandlers.forEach((f) => f());
          window.removeEventListener("keydown", onKey);
        };
        d._rvBCleanup = cleanup;
        return cleanup;
      }
    }
  });
})();
