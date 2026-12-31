/* SerumUI — Round 09 demo: Pixel Card
 * Ported from React Bits (PixelCard) via reactbits.dev (MIT).
 * Canvas pixel field that reveals from the cursor on hover, with sparks,
 * click ripples and a spotlight that tracks the pointer. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var APPEAR = 0.26;
  var EXIT = 0.22;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smoothstep(e0, e1, v) {
    var t = clamp((v - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeOutBack(t) {
    var c = 1.9, u = t - 1;
    return 1 + (c + 1) * u * u * u + c * u * u;
  }

  function createPixelCard(container, canvas, initial) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var reduce = window.V09.reduced();
    var settings = {
      colors: initial.colors.slice(),
      gap: initial.gap,
      speed: initial.speed,
      pixelSize: 2,
      shape: 0,
      origin: 'pointer',
      revealDuration: 600,
      spotlight: 0.5,
      glow: 0.5,
      glowColor: initial.glowColor.slice(),
      opacity: 1,
      fade: 0,
      trigger: initial.trigger || 'hover',
      clickPulse: true,
      intro: true,
      introDelay: 120
    };
    var state = {
      alive: true, raf: 0, last: 0, time: 0, visible: true,
      width: 0, height: 0, ratio: 1, key: '', count: 0,
      x: new Float32Array(0), y: new Float32Array(0), tint: new Uint8Array(0),
      size: new Float32Array(0), phase: new Float32Array(0), rate: new Float32Array(0),
      jitter: new Float32Array(0), presence: new Float32Array(0), delay: new Float32Array(0),
      mask: new Float32Array(0), maskKey: '', mode: settings.trigger, active: false,
      changedAt: 0, originX: 0, originY: 0, maxDistance: 1,
      pointerX: 0, pointerY: 0, spotX: 0, spotY: 0, spotVX: 0, spotVY: 0, spotPower: 0,
      hovering: false, pulses: [], dt: 1 / 60, releaseAt: -1, introAt: -1
    };

    function build() {
      var s = settings;
      var rect = container.getBoundingClientRect();
      var width = Math.max(1, Math.round(rect.width));
      var height = Math.max(1, Math.round(rect.height));
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var key = [width, height, ratio, s.gap, s.pixelSize, s.colors.join(',')].join('|');
      if (key === state.key) return;
      state.key = key;
      state.width = width; state.height = height; state.ratio = ratio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      var columns = Math.floor((width - 1) / s.gap) + 1;
      var rows = Math.floor((height - 1) / s.gap) + 1;
      var offsetX = (width - (columns - 1) * s.gap) / 2;
      var offsetY = (height - (rows - 1) * s.gap) / 2;
      var count = columns * rows;
      var previous = state.presence;
      state.count = count;
      state.x = new Float32Array(count); state.y = new Float32Array(count);
      state.tint = new Uint8Array(count); state.size = new Float32Array(count);
      state.phase = new Float32Array(count); state.rate = new Float32Array(count);
      state.jitter = new Float32Array(count); state.presence = new Float32Array(count);
      state.delay = new Float32Array(count);
      var i = 0;
      for (var c = 0; c < columns; c++) {
        for (var r = 0; r < rows; r++) {
          state.x[i] = offsetX + c * s.gap;
          state.y[i] = offsetY + r * s.gap;
          state.tint[i] = Math.floor(Math.random() * s.colors.length);
          state.size[i] = s.pixelSize * (0.25 + Math.random() * 0.75);
          state.phase[i] = Math.random() * Math.PI * 2;
          state.rate[i] = 0.55 + Math.random() * 0.9;
          state.jitter[i] = Math.random();
          if (previous.length) state.presence[i] = previous[Math.min(i, previous.length - 1)];
          i++;
        }
      }
      state.maxDistance = Math.hypot(width, height);
      schedule();
    }

    function schedule() {
      var span = settings.revealDuration / 1000;
      var far = 1;
      for (var i = 0; i < state.count; i++) {
        var d = Math.hypot(state.x[i] - state.originX, state.y[i] - state.originY);
        if (d > far) far = d;
      }
      state.maxDistance = far;
      for (var j = 0; j < state.count; j++) {
        var dist = Math.hypot(state.x[j] - state.originX, state.y[j] - state.originY) / far;
        state.delay[j] = state.active
          ? dist * span * 0.82 + state.jitter[j] * span * 0.18
          : (1 - dist) * span * 0.45 + state.jitter[j] * span * 0.1;
      }
    }

    function setActiveState(value, x, y) {
      if (state.active === value) return;
      state.active = value;
      state.changedAt = state.time;
      if (value) {
        var usePointer = settings.origin === 'pointer' && x !== undefined && y !== undefined;
        state.originX = usePointer ? x : state.width / 2;
        state.originY = usePointer ? y : state.height / 2;
      }
      schedule();
      if (value) container.setAttribute('data-active', '');
      else container.removeAttribute('data-active');
      wake();
    }

    function draw() {
      var s = settings;
      var width = state.width, height = state.height, ratio = state.ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      var maskKey = state.count + '|' + width + '|' + height + '|' + s.fade;
      if (state.maskKey !== maskKey) {
        state.maskKey = maskKey;
        state.mask = new Float32Array(state.count);
        var near = Math.min(width, height) * 0.05;
        var far = Math.min(width, height) * 0.42;
        for (var m = 0; m < state.count; m++) {
          var edge = Math.min(state.x[m], width - state.x[m], state.y[m], height - state.y[m]);
          var tt = clamp((edge - near) / (far - near), 0, 1);
          state.mask[m] = 1 - s.fade * tt * tt * tt * (tt * (tt * 6 - 15) + 10);
        }
      }

      var presenceSum = 0;
      var elapsed = state.time - state.changedAt;
      var appearStep = state.dt / APPEAR;
      var exitStep = state.dt / EXIT;
      for (var i = 0; i < state.count; i++) {
        var current = state.presence[i];
        var ready = elapsed >= state.delay[i] || reduce;
        var target = state.active ? (ready ? 1 : 0) : ready ? 0 : current;
        if (reduce) state.presence[i] = target;
        else if (target > current) state.presence[i] = Math.min(1, current + appearStep);
        else if (target < current) state.presence[i] = Math.max(0, current - exitStep);
        presenceSum += state.presence[i];
      }
      var presenceAvg = state.count ? presenceSum / state.count : 0;

      if (s.glow > 0 && presenceAvg > 0.001) {
        var gr = s.glowColor[0], gg = s.glowColor[1], gb = s.glowColor[2];
        var cx = state.spotPower > 0.01 ? state.spotX : state.originX;
        var cy = state.spotPower > 0.01 ? state.spotY : state.originY;
        var reach = Math.max(width, height) * 0.85;
        var gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
        var strength = s.glow * s.opacity * 0.32 * Math.min(1, presenceAvg * 1.4);
        gradient.addColorStop(0, 'rgba(' + gr + ',' + gg + ',' + gb + ',' + strength + ')');
        gradient.addColorStop(0.45, 'rgba(' + gr + ',' + gg + ',' + gb + ',' + strength * 0.35 + ')');
        gradient.addColorStop(1, 'rgba(' + gr + ',' + gg + ',' + gb + ',0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      }

      var spotRadius = Math.min(width, height) * 0.38 + 30;
      var spotStrength = s.spotlight * state.spotPower;
      var pulses = state.pulses;
      var twinkle = reduce ? 0 : smoothstep(0, 100, s.speed) > 0 ? 1 : 0;
      var frequency = (s.speed / 35) * 1.35;

      for (var color = 0; color < s.colors.length; color++) {
        ctx.fillStyle = s.colors[color];
        for (var k = 0; k < state.count; k++) {
          if (state.tint[k] !== color) continue;
          var presence = state.presence[k];
          if (presence <= 0.002) continue;
          var px = state.x[k], py = state.y[k];
          var sz = state.size[k];
          var alpha = 0.5 + presence * 0.38;
          if (twinkle) {
            var wave = Math.sin(state.phase[k] + state.time * frequency * state.rate[k]);
            sz *= 0.62 + 0.38 * wave;
            alpha += 0.12 * wave + (state.jitter[k] > 0.92 ? 0.35 * Math.max(0, wave) : 0);
          }
          sz *= easeOutBack(presence);
          var flash = presence < 1 && state.active ? Math.sin(presence * Math.PI) : 0;
          sz *= 1 + flash * 0.9;
          alpha += flash * 0.6;
          if (spotStrength > 0.001) {
            var nearSpot = smoothstep(spotRadius, 0, Math.hypot(px - state.spotX, py - state.spotY));
            sz *= 1 + spotStrength * nearSpot * nearSpot * 2.4;
            alpha += spotStrength * nearSpot * 0.45;
          }
          alpha = Math.min(1, alpha) * state.mask[k] * s.opacity;
          if (alpha <= 0.004) continue;
          for (var p = 0; p < pulses.length; p++) {
            var pulse = pulses[p];
            var band = (Math.hypot(px - pulse.x, py - pulse.y) - pulse.radius) / 26;
            var waveP = Math.exp(-band * band) * pulse.power;
            sz *= 1 + waveP * 1.4;
            alpha = Math.min(1, alpha + waveP * 0.5);
          }
          if (sz <= 0.05) continue;
          ctx.globalAlpha = alpha;
          if (s.shape === 1) {
            ctx.beginPath();
            ctx.arc(px, py, sz * 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (s.shape === 2) {
            var half = sz * 0.62;
            ctx.beginPath();
            ctx.moveTo(px, py - half);
            ctx.lineTo(px + half, py);
            ctx.lineTo(px, py + half);
            ctx.lineTo(px - half, py);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
          }
        }
      }
      ctx.globalAlpha = 1;
      return presenceSum;
    }

    function frame(now) {
      state.raf = 0;
      if (!state.alive) return;
      var s = settings;
      var dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
      state.last = now;
      state.dt = dt;
      state.time += dt;
      build();

      if (state.introAt >= 0 && state.time >= state.introAt) {
        state.introAt = -1;
        if (!state.active) {
          setActiveState(true);
          if (state.mode !== 'always') state.releaseAt = state.time + s.revealDuration / 1000 + 0.7;
        }
      }
      if (state.releaseAt >= 0 && state.time >= state.releaseAt && !state.hovering && state.mode !== 'always') {
        state.releaseAt = -1;
        setActiveState(false);
      }
      if (state.mode === 'always' && !state.active) setActiveState(true);

      var want = state.hovering && !reduce ? 1 : 0;
      state.spotPower += (want - state.spotPower) * (1 - Math.exp(-(want ? 6 : 3) * dt));
      var stiffness = 120;
      var damping = 2 * Math.sqrt(stiffness) * 0.9;
      state.spotVX += (stiffness * (state.pointerX - state.spotX) - damping * state.spotVX) * dt;
      state.spotVY += (stiffness * (state.pointerY - state.spotY) - damping * state.spotVY) * dt;
      state.spotX += state.spotVX * dt;
      state.spotY += state.spotVY * dt;

      var pulseSpeed = state.maxDistance / Math.max(0.35, (s.revealDuration / 1000) * 0.9);
      var kept = [];
      for (var q = 0; q < state.pulses.length; q++) {
        var pl = state.pulses[q];
        pl.radius += pulseSpeed * dt;
        pl.power = Math.max(0, 1 - pl.radius / (state.maxDistance + 40));
        if (pl.power > 0) kept.push(pl);
      }
      state.pulses = kept;

      var presence = draw();
      var settling = state.active || state.introAt >= 0 || presence > 0 || state.pulses.length > 0 ||
        state.spotPower > 0.002 || Math.abs(state.spotVX) + Math.abs(state.spotVY) > 0.5;
      if (settling && state.visible) {
        state.raf = requestAnimationFrame(frame);
      } else {
        state.last = 0;
      }
    }

    function wake() {
      if (!state.raf && state.alive && state.visible) state.raf = requestAnimationFrame(frame);
    }

    function local(e) {
      var rect = container.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    }
    function onEnter(e) {
      var p = local(e);
      state.hovering = e.pointerType !== 'touch';
      state.pointerX = p[0]; state.pointerY = p[1];
      if (state.spotPower < 0.01) {
        state.spotX = p[0]; state.spotY = p[1]; state.spotVX = 0; state.spotVY = 0;
      }
      if (state.mode === 'hover') {
        state.releaseAt = -1; state.introAt = -1;
        setActiveState(true, p[0], p[1]);
      }
      wake();
    }
    function onMove(e) {
      var p = local(e);
      state.pointerX = p[0]; state.pointerY = p[1];
      wake();
    }
    function onLeave(e) {
      state.hovering = false;
      if (state.mode === 'hover') {
        if (e.pointerType === 'touch') state.releaseAt = state.time + 1.2;
        else setActiveState(false);
      }
      wake();
    }
    function onDown(e) {
      var p = local(e);
      if (state.mode === 'click') {
        state.introAt = -1; state.releaseAt = -1;
        setActiveState(!state.active, p[0], p[1]);
      } else if (!state.active) {
        setActiveState(true, p[0], p[1]);
      }
      if (settings.clickPulse && !reduce && state.active) {
        state.pulses.push({ x: p[0], y: p[1], radius: 0, power: 1 });
      }
      wake();
    }
    function onOutside(e) {
      if (state.mode === 'click' && state.active && !container.contains(e.target)) setActiveState(false);
    }
    function onKey(e) {
      if (state.mode !== 'click' || e.target !== container) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      setActiveState(!state.active);
    }
    function onFocus(e) {
      if (e.relatedTarget && container.contains(e.relatedTarget)) return;
      if (state.mode === 'hover') setActiveState(true);
    }
    function onBlur(e) {
      if (e.relatedTarget && container.contains(e.relatedTarget)) return;
      if (state.mode === 'hover' && !state.hovering) setActiveState(false);
    }

    container.addEventListener('pointerenter', onEnter);
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerleave', onLeave);
    container.addEventListener('pointerdown', onDown);
    container.addEventListener('keydown', onKey);
    container.addEventListener('focus', onFocus);
    container.addEventListener('blur', onBlur);
    document.addEventListener('pointerdown', onOutside);

    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { build(); wake(); }) : null;
    if (ro) ro.observe(container);

    var introStarted = false;
    var io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (entries) {
      state.visible = entries.some(function (en) { return en.isIntersecting; });
      if (state.visible && !introStarted && (settings.trigger === 'always' || (settings.intro && !reduce))) {
        introStarted = true;
        build();
        state.introAt = state.time + settings.introDelay / 1000;
      }
      if (state.visible) wake();
    }) : null;
    if (io) io.observe(container);

    state.mode = settings.trigger;
    if (state.mode === 'always') {
      state.introAt = 0.05;
      introStarted = true;
    }
    build();
    state.pointerX = state.width / 2; state.pointerY = state.height / 2;
    state.spotX = state.pointerX; state.spotY = state.pointerY;
    state.originX = state.width / 2; state.originY = state.height / 2;
    setActiveState(state.mode === 'always');
    wake();

    return {
      setColors: function (colors, glowRgb) {
        settings.colors = colors.slice();
        settings.glowColor = glowRgb.slice();
        state.key = '';
        wake();
      },
      setShape: function (shape) { settings.shape = shape; wake(); },
      setTrigger: function (mode) {
        var prev = state.mode;
        state.mode = mode;
        settings.trigger = mode;
        if (!prev) return;
        if (mode === 'always') {
          state.releaseAt = -1; state.introAt = -1;
          setActiveState(true);
        } else if (prev === 'always' && !state.hovering) {
          setActiveState(false);
        }
        if (mode === 'hover' && state.hovering) { state.releaseAt = -1; setActiveState(true); }
        wake();
      },
      destroy: function () {
        state.alive = false;
        cancelAnimationFrame(state.raf);
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        container.removeEventListener('pointerenter', onEnter);
        container.removeEventListener('pointermove', onMove);
        container.removeEventListener('pointerleave', onLeave);
        container.removeEventListener('pointerdown', onDown);
        container.removeEventListener('keydown', onKey);
        container.removeEventListener('focus', onFocus);
        container.removeEventListener('blur', onBlur);
        document.removeEventListener('pointerdown', onOutside);
      }
    };
  }

  function paletteFor(name, t) {
    if (name === 'mono') {
      return { colors: [t.textCss, t.mutedCss, t.faintCss], glow: t.muted };
    }
    if (name === 'spectrum') {
      return { colors: [t.accentCss, t.linkCss, t.warnCss], glow: t.accent };
    }
    var V = window.V09;
    return {
      colors: [V.css(V.mixRgb(t.accent, [255, 255, 255], 0.55)), V.css(V.mixRgb(t.accent, [255, 255, 255], 0.2)), t.accentCss],
      glow: t.accent
    };
  }

  window.V04_DEMOS.pixel_card = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-pc-card" data-pc-card tabindex="0" role="group" aria-label="Pixel card">' +
            '<canvas class="v9-pc-canvas" aria-hidden="true"></canvas>' +
            '<div class="v9-pc-content">' +
              '<span class="v9-pc-kicker">SERUM / 09</span>' +
              '<span class="v9-pc-word">PIXEL</span>' +
              '<span class="v9-pc-sub">hover · click · always</span>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Pixel card controls">' +
            '<span class="v9-dock-label">Pixel</span>' +
            '<button type="button" data-act="palette">Palette: Accent</button>' +
            '<button type="button" data-act="shape">Shape: Square</button>' +
            '<button type="button" data-act="trigger">Trigger: Hover</button>' +
          '</div>' +
          '<p class="v9-hint">Hover the card to grow the pixel field from your cursor. Click for a ripple pulse — or switch Trigger to <kbd class="v9-kbd">Always</kbd>.</p>' +
          '<p class="v9-readout" data-out>pixel_card · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var host = root.querySelector('[data-pc-card]');
      var canvas = root.querySelector('.v9-pc-canvas');
      var palBtn = root.querySelector('[data-act="palette"]');
      var shapeBtn = root.querySelector('[data-act="shape"]');
      var trigBtn = root.querySelector('[data-act="trigger"]');
      var palettes = ['accent', 'mono', 'spectrum'];
      var palNames = ['Accent', 'Mono', 'Spectrum'];
      var shapes = [['Square', 0], ['Circle', 1], ['Diamond', 2]];
      var triggers = [['Hover', 'hover'], ['Click', 'click'], ['Always', 'always']];
      var palIdx = 0, shapeIdx = 0, trigIdx = 0;
      var t = V.theme();
      var pal = paletteFor(palettes[palIdx], t);
      var engine = createPixelCard(host, canvas, {
        colors: pal.colors, glowColor: pal.glow, gap: 5, speed: 35, trigger: 'hover'
      });
      var stopTheme = V.watchTheme(function (tt) {
        t = tt;
        var p = paletteFor(palettes[palIdx], tt);
        if (engine) engine.setColors(p.colors, p.glow);
      });

      function onPal() {
        palIdx = (palIdx + 1) % palettes.length;
        palBtn.textContent = 'Palette: ' + palNames[palIdx];
        palBtn.classList.toggle('on', palIdx !== 0);
        var p = paletteFor(palettes[palIdx], t);
        if (engine) engine.setColors(p.colors, p.glow);
        if (out) out('pixel_card → palette ' + palettes[palIdx]);
      }
      function onShape() {
        shapeIdx = (shapeIdx + 1) % shapes.length;
        shapeBtn.textContent = 'Shape: ' + shapes[shapeIdx][0];
        shapeBtn.classList.toggle('on', shapeIdx !== 0);
        if (engine) engine.setShape(shapes[shapeIdx][1]);
        if (out) out('pixel_card → shape ' + shapes[shapeIdx][0].toLowerCase());
      }
      function onTrig() {
        trigIdx = (trigIdx + 1) % triggers.length;
        trigBtn.textContent = 'Trigger: ' + triggers[trigIdx][0];
        trigBtn.classList.toggle('on', trigIdx !== 0);
        if (engine) engine.setTrigger(triggers[trigIdx][1]);
        if (out) out('pixel_card → trigger ' + triggers[trigIdx][1]);
      }
      palBtn.addEventListener('click', onPal);
      shapeBtn.addEventListener('click', onShape);
      trigBtn.addEventListener('click', onTrig);

      return function cleanup() {
        stopTheme();
        palBtn.removeEventListener('click', onPal);
        shapeBtn.removeEventListener('click', onShape);
        trigBtn.removeEventListener('click', onTrig);
        if (engine) engine.destroy();
      };
    }
  };
})();
