/* SerumUI — Crystal Prompt.
   AI voice + text composer with an edge-to-edge pixel-crystal lattice along
   the bottom edge that ripples, rises into a magnetic spire toward the pointer,
   and sheds sparkling facets above the crest. Serum-token spectrum. */
(function (global) {
  'use strict';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hexToRgb(hex) {
    if (!hex) return [224, 36, 36];
    var s = String(hex).trim().replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (s.length < 6) return [224, 36, 36];
    var n = parseInt(s.slice(0, 6), 16);
    if (isNaN(n)) return [224, 36, 36];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function cssColorToRgb(str, fallback) {
    var s = String(str || '').trim();
    if (s.charAt(0) === '#') return hexToRgb(s);
    var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (m) return [+m[1], +m[2], +m[3]];
    return fallback;
  }
  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function readSpectrum(el) {
    var cs = getComputedStyle(el || document.documentElement);
    var accent = cssColorToRgb(cs.getPropertyValue('--accent'), [224, 36, 36]);
    var link = cssColorToRgb(cs.getPropertyValue('--link'), [147, 186, 237]);
    var text = cssColorToRgb(cs.getPropertyValue('--text'), [243, 241, 237]);
    var warn = cssColorToRgb(cs.getPropertyValue('--warn'), [224, 174, 87]);
    var ok = cssColorToRgb(cs.getPropertyValue('--ok'), [124, 205, 142]);
    return [
      accent,
      mix(accent, warn, 0.42),
      mix(warn, ok, 0.35),
      mix(ok, link, 0.6),
      link,
      mix(link, text, 0.55),
      mix(text, accent, 0.35)
    ];
  }
  function sampleSpectrum(stops, t) {
    var c = clamp(t, 0, 1) * (stops.length - 1);
    var i = Math.floor(c);
    var f = c - i;
    return mix(stops[i], stops[Math.min(i + 1, stops.length - 1)], f);
  }
  function hashCell(col, row) {
    var n = (Math.imul(col + 374761393, 668265263) ^ Math.imul(row + 1274126177, 2246822519)) >>> 0;
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 3266489917) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var MODELS = [
    { id: 'auto', name: 'Auto' },
    { id: 'fast', name: 'Fast' },
    { id: 'reasoning', name: 'Reasoning' }
  ];

  function create(host, options) {
    var opts = Object.assign({
      intensity: 1,
      baseHeight: 26,
      followHover: true,
      listening: true,
      paused: false,
      onStatus: null
    }, options || {});

    host.innerHTML =
      '<div class="v6-cp">' +
        '<canvas class="v6-cp-canvas" aria-hidden="true"></canvas>' +
        '<div class="v6-cp-chips"></div>' +
        '<div class="v6-cp-input-wrap">' +
          '<textarea class="v6-cp-input" rows="1" aria-label="Prompt" spellcheck="false"></textarea>' +
        '</div>' +
        '<div class="v6-cp-bar">' +
          '<div class="v6-cp-left">' +
            '<button type="button" class="v6-cp-round v6-cp-plus" title="Add attachment" aria-label="Add attachment">' +
              '<svg viewBox="0 0 20 20"><path d="M10 4v12M4 10h12"/></svg>' +
            '</button>' +
            '<button type="button" class="v6-cp-model" aria-label="Select model">' +
              '<span class="v6-cp-model-name">Auto</span>' +
              '<svg viewBox="0 0 16 16"><path d="M4 6l4 4 4-4"/></svg>' +
            '</button>' +
            '<div class="v6-cp-menu"></div>' +
          '</div>' +
          '<div class="v6-cp-right">' +
            '<button type="button" class="v6-cp-round v6-cp-send" title="Send prompt" aria-label="Send prompt">' +
              '<svg viewBox="0 0 20 20"><path d="M10 15V5M5.5 9.5L10 5l4.5 4.5"/></svg>' +
            '</button>' +
            '<button type="button" class="v6-cp-round v6-cp-mic" title="Listening active (click to pause)" aria-label="Stop listening" aria-pressed="true">' +
              '<svg viewBox="0 0 20 20"><rect x="7.2" y="3" width="5.6" height="9" rx="2.8"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>' +
            '</button>' +
            '<button type="button" class="v6-cp-round v6-cp-clear" title="Clear" aria-label="Clear prompt">' +
              '<svg viewBox="0 0 20 20"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var root = host.querySelector('.v6-cp');
    var canvas = host.querySelector('.v6-cp-canvas');
    var chips = host.querySelector('.v6-cp-chips');
    var input = host.querySelector('.v6-cp-input');
    var plus = host.querySelector('.v6-cp-plus');
    var send = host.querySelector('.v6-cp-send');
    var mic = host.querySelector('.v6-cp-mic');
    var clear = host.querySelector('.v6-cp-clear');
    var modelBtn = host.querySelector('.v6-cp-model');
    var modelName = host.querySelector('.v6-cp-model-name');
    var menu = host.querySelector('.v6-cp-menu');
    var ctx = canvas.getContext('2d', { alpha: true });

    var stops = readSpectrum(root);
    var state = {
      listening: opts.listening,
      intensity: clamp(opts.intensity, 0.2, 2),
      baseHeight: clamp(opts.baseHeight, 12, 96),
      followHover: opts.followHover,
      paused: opts.paused,
      model: 'auto',
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      visible: true
    };
    var pointerTarget = { x: 0, y: 0, active: false };
    var pointer = { x: 0, y: 0, strength: 0, vx: 0, initialized: false };
    var size = { width: 0, height: 0, dpr: 1 };
    var attachments = [];
    var raf = 0;
    var disposed = false;
    var startMs = performance.now();
    var lastMs = startMs;

    function emit() {
      if (opts.onStatus) {
        opts.onStatus({
          text: input.value,
          files: attachments.length,
          model: state.model,
          listening: state.listening
        });
      }
    }
    function autoGrow() {
      input.style.height = 'auto';
      input.style.height = Math.min(140, Math.max(28, input.scrollHeight)) + 'px';
    }
    function syncUi() {
      var hasText = input.value.trim().length > 0 || attachments.length > 0;
      send.classList.toggle('show', hasText);
      root.classList.toggle('listening', state.listening);
      input.placeholder = state.listening ? 'Listening...' : 'Ask anything...';
      mic.setAttribute('aria-pressed', state.listening ? 'true' : 'false');
      mic.setAttribute('aria-label', state.listening ? 'Stop listening' : 'Start listening');
      mic.title = state.listening ? 'Listening active (click to pause)' : 'Start voice listening';
      mic.innerHTML = state.listening
        ? '<svg viewBox="0 0 20 20"><rect x="7.2" y="3" width="5.6" height="9" rx="2.8"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>'
        : '<svg viewBox="0 0 20 20"><path d="M7 3.5v3M10 3v3M13 3.5v3M4.5 8v1.5a5.5 5.5 0 0 0 11 0V8M10 15v2.5"/></svg>';
      chips.innerHTML = attachments.map(function (a, i) {
        return '<span class="v6-cp-chip"><span class="v6-cp-chip-name">' + esc(a) + '</span>' +
          '<button type="button" data-rm="' + i + '" aria-label="Remove ' + esc(a) + '">×</button></span>';
      }).join('');
      chips.querySelectorAll('[data-rm]').forEach(function (b) {
        b.addEventListener('click', function () { attachments.splice(+b.dataset.rm, 1); syncUi(); emit(); });
      });
      emit();
    }

    function syncSize() {
      var w = root.clientWidth || root.getBoundingClientRect().width;
      var h = root.clientHeight || root.getBoundingClientRect().height;
      if (w <= 0 || h <= 0) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { width: w, height: h, dpr: dpr };
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
    }

    function updatePointer(clientX, clientY) {
      if (!state.followHover) return;
      var rect = root.getBoundingClientRect();
      var x = clamp(clientX - rect.left, 0, rect.width);
      var y = clamp(clientY - rect.top, 0, rect.height);
      var wasInactive = !pointerTarget.active && pointer.strength < 0.05;
      pointerTarget = { x: x, y: y, active: true };
      if (!pointer.initialized || wasInactive) {
        pointer.x = x; pointer.y = y; pointer.vx = 0; pointer.initialized = true;
      }
    }
    function releasePointer() { pointerTarget.active = false; }

    function draw(t) {
      var width = size.width, height = size.height, dpr = size.dpr;
      if (width <= 0 || height <= 0 || !ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      var cell = 5;
      var cols = Math.ceil(width / cell) + 1;
      var rows = Math.ceil(height / cell) + 1;
      var hoverStrength = state.followHover && !state.reduced ? pointer.strength : 0;

      if (hoverStrength > 0.03) {
        var glowColor = sampleSpectrum(stops, clamp(pointer.x / Math.max(width, 1), 0, 1));
        var glowRadius = Math.max(96, height * 0.85);
        var grad = ctx.createRadialGradient(pointer.x, height - 4, 4,
          pointer.x, clamp(pointer.y, height * 0.25, height), glowRadius);
        var maxGlowAlpha = 0.14 * hoverStrength * state.intensity;
        grad.addColorStop(0, 'rgba(' + glowColor[0] + ',' + glowColor[1] + ',' + glowColor[2] + ',' + maxGlowAlpha.toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + glowColor[0] + ',' + glowColor[1] + ',' + glowColor[2] + ',0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      var listenFactor = state.listening ? 1 : 0.52;
      var cursorReach = clamp(height - pointer.y + 14, state.baseHeight * 1.35, height * 0.84);
      var maxScanHeight = Math.min(height,
        Math.max(state.baseHeight * 2.1, hoverStrength > 0.02 ? cursorReach + 44 : state.baseHeight * 2.1) + 28);
      var maxRowFromBottom = Math.min(rows, Math.ceil(maxScanHeight / cell) + 1);
      var velocityLean = clamp(pointer.vx * 0.022, -16, 16);

      for (var col = 0; col < cols; col++) {
        var cellX = col * cell + cell * 0.5;
        var nx = cellX / Math.max(width, 1);
        var edgeFade = smoothstep(0, 4, cellX) * smoothstep(0, 4, width - cellX);
        if (edgeFade <= 0.01) continue;

        var wave = state.reduced
          ? 0.58 + 0.14 * Math.sin(nx * Math.PI * 3)
          : 0.46 + 0.26 * Math.sin(nx * 5.6 - t * 1.45)
              + 0.18 * Math.sin(nx * 11.8 + t * 2.15)
              + 0.10 * Math.cos(nx * 20.4 - t * 1.05);
        var ambientH = Math.max(6, state.baseHeight * listenFactor * wave * state.intensity);

        var corePull = 0, colPull = 0, localShimmer = 0;
        if (hoverStrength > 0.01) {
          var dx = cellX - pointer.x;
          var core = Math.exp(-(dx * dx) / (2 * 28 * 28));
          var mid = Math.exp(-(dx * dx) / (2 * 64 * 64));
          var wide = Math.exp(-(dx * dx) / (2 * 135 * 135));
          corePull = core * hoverStrength;
          colPull = (0.58 * core + 0.28 * mid + 0.14 * wide) * hoverStrength;
          localShimmer = Math.sin(t * 7.4 + col * 0.65) * 3.5 * core * hoverStrength;
        }
        var crestHeight = Math.max(ambientH,
          ambientH * (1 - 0.3 * colPull) + cursorReach * colPull + localShimmer);

        for (var bRow = 0; bRow < maxRowFromBottom; bRow++) {
          var row = rows - 1 - bRow;
          var cellY = row * cell + cell * 0.5;
          var distFromBottom = height - cellY;
          if (distFromBottom < 0) continue;
          var heightNorm = clamp(distFromBottom / Math.max(height, 1), 0, 1);
          var skewedDx = cellX - (pointer.x + velocityLean * heightNorm);
          var effectivePull = hoverStrength > 0.01
            ? Math.exp(-(skewedDx * skewedDx) / (2 * 30 * 30)) * hoverStrength : 0;
          var localCrest = crestHeight + effectivePull * 6;
          var depth = localCrest - distFromBottom;
          var checker = (col + row) & 1;
          var h = hashCell(col, row);
          var energy = 0;

          if (depth >= 0) {
            var crestNorm = clamp(depth / Math.max(localCrest, 1), 0, 1);
            var checkerGate = checker === 0 ? 1 : 0.68 + 0.32 * smoothstep(4, 22, depth);
            var edgeRoughness = smoothstep(0, 12, depth);
            if (depth > 4 || h < 0.78 || checker === 0) {
              energy = (0.36 + 0.64 * Math.pow(crestNorm, 0.55)) * checkerGate * (0.45 + 0.55 * edgeRoughness);
            }
          } else {
            var above = -depth;
            var sprayRange = 12 + 34 * (corePull + effectivePull * 0.5);
            if (above <= sprayRange) {
              var frac = above / Math.max(sprayRange, 1);
              var twinkle = state.reduced ? 0.65 : 0.5 + 0.5 * Math.sin(t * 3.8 + h * 26.0 + col * 0.4);
              var threshold = 0.34 + 0.58 * frac - 0.16 * corePull;
              if (h > threshold && twinkle > 0.28) energy = (1 - frac) * (0.55 + 0.45 * twinkle);
            }
          }

          var cursorBoost = 0;
          if (hoverStrength > 0.03) {
            var ddx = cellX - pointer.x, ddy = cellY - pointer.y;
            var distToCursor = Math.sqrt(ddx * ddx + ddy * ddy);
            if (distToCursor < 46) {
              var prox = (1 - smoothstep(0, 46, distToCursor)) * hoverStrength;
              cursorBoost = prox;
              if (energy === 0 && h > 0.62 - prox * 0.28 && ((col + row) & 1) === 0) energy = prox * 0.72;
            }
          }
          if (energy <= 0.03) continue;

          var colorPos = clamp(nx + (state.reduced ? 0 : 0.04 * Math.sin(t * 0.8 + heightNorm * 2.5)) - cursorBoost * 0.08, 0, 1);
          var rgb = sampleSpectrum(stops, colorPos);
          var alpha = clamp(energy * edgeFade * state.intensity * 0.94 + cursorBoost * 0.18, 0, 1);
          if (alpha <= 0.03) continue;
          var facetSize = clamp(2.1 + energy * 1.45 + cursorBoost * 0.7, 1.8, 4.1);
          var half = facetSize * 0.5;
          ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha.toFixed(3) + ')';
          ctx.fillRect(cellX - half, cellY - half, facetSize, facetSize);
          if (energy + cursorBoost > 0.82 && checker === 0 && h > 0.55) {
            var glintAlpha = clamp((energy + cursorBoost - 0.75) * 0.72, 0, 0.75);
            ctx.fillStyle = 'rgba(255,255,255,' + glintAlpha.toFixed(3) + ')';
            ctx.fillRect(cellX - 0.6, cellY - 0.6, 1.2, 1.2);
          }
        }
      }
    }

    function tick(now) {
      if (disposed) return;
      var dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      var elapsed = (now - startMs) * 0.001;
      var target = pointerTarget;
      var posFactor = 1 - Math.exp(-15 * dt);
      var strengthFactor = 1 - Math.exp((target.active && state.followHover ? -11 : -5.5) * dt);
      var prevX = pointer.x;
      if (target.active && state.followHover) {
        pointer.x += (target.x - pointer.x) * posFactor;
        pointer.y += (target.y - pointer.y) * posFactor;
        var instVx = (pointer.x - prevX) / dt;
        pointer.vx += (instVx - pointer.vx) * (1 - Math.exp(-10 * dt));
      } else pointer.vx *= Math.exp(-8 * dt);
      var targetStrength = target.active && state.followHover ? 1 : 0;
      pointer.strength += (targetStrength - pointer.strength) * strengthFactor;
      if (pointer.strength < 0.002 && !target.active) pointer.strength = 0;
      if (state.reduced || state.paused || !state.visible) { draw(0); return; }
      draw(elapsed);
      raf = requestAnimationFrame(tick);
    }

    root.addEventListener('pointerenter', function (e) { updatePointer(e.clientX, e.clientY); });
    root.addEventListener('pointermove', function (e) { updatePointer(e.clientX, e.clientY); });
    root.addEventListener('pointerleave', releasePointer);
    root.addEventListener('pointerdown', function (e) { updatePointer(e.clientX, e.clientY); });
    root.addEventListener('pointercancel', releasePointer);

    input.addEventListener('input', function () { autoGrow(); syncUi(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (input.value.trim()) {
          input.value = '';
          autoGrow();
          syncUi();
        }
      }
    });
    plus.addEventListener('click', function () {
      if (attachments.length < 5) { attachments.push('note-' + (attachments.length + 1) + '.md'); syncUi(); }
    });
    send.addEventListener('click', function () {
      if (input.value.trim()) { input.value = ''; autoGrow(); syncUi(); }
    });
    clear.addEventListener('click', function () { input.value = ''; attachments = []; autoGrow(); syncUi(); });
    mic.addEventListener('click', function () { state.listening = !state.listening; syncUi(); });
    modelBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.classList.toggle('open');
    });
    menu.innerHTML = MODELS.map(function (m) {
      return '<button type="button" data-model="' + m.id + '">' + m.name + '</button>';
    }).join('');
    menu.querySelectorAll('[data-model]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.model = b.dataset.model;
        modelName.textContent = b.textContent;
        menu.classList.remove('open');
        syncUi();
      });
    });
    function closeMenu() { menu.classList.remove('open'); }
    document.addEventListener('click', closeMenu);

    var ro = new ResizeObserver(function () { syncSize(); draw(0); });
    ro.observe(root);
    var io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(function (es) {
      if (es[0]) state.visible = es[0].isIntersecting || es[0].intersectionRatio > 0;
    }, { rootMargin: '80px 0px', threshold: 0 });
    if (io) io.observe(root);

    syncSize();
    syncUi();
    raf = requestAnimationFrame(tick);

    return {
      focus: function () { input.focus(); },
      setPaused: function (v) { state.paused = !!v; },
      setListening: function (v) { state.listening = !!v; syncUi(); },
      refreshTheme: function () { stops = readSpectrum(root); draw(0); },
      dispose: function () {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        if (io) io.disconnect();
        document.removeEventListener('click', closeMenu);
      }
    };
  }

  global.SerumCrystalPrompt = { create: create, MODELS: MODELS };
})(window);
