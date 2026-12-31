/* SerumUI — Particle World web demos.
   Registers particle_scene, the five shape components and the particle_hero_template
   preview on window.V04_DEMOS (resolved by app.js). */
(function () {
  'use strict';

  var SHAPES = ['Blood', 'Cube', 'Sphere', 'Heart', 'Torus'];
  var SHAPE_TAG = ['3D BLOOD DROP · LOGO', 'SIX FACES · ROUNDED', 'FIBONACCI ORB', 'HEART-TREE', 'TILTED TORUS'];

  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* ---------------- solo shape demos ---------------- */
  function soloHTML(idx) {
    var name = SHAPES[idx];
    return '<div class="stage-inner ps-root ps-bleed" id="d">' +
      '<div class="ps-panel ps-solo-panel">' +
        '<canvas class="ps-canvas" id="psCanvas" aria-label="Particle ' + name + '"></canvas>' +
        '<div class="ps-hud-top"><span class="ps-tag">PARTICLE SHAPE</span><span class="ps-shape-label">' + name.toUpperCase() + '</span></div>' +
        '<div class="ps-hud-bottom"><span class="ps-hint">Move to disturb · click to pulse</span><span class="ps-readout" id="psReadout"></span></div>' +
      '</div>' +
      '<div class="ps-controls">' +
        '<span class="ps-meta">' + SHAPE_TAG[idx] + ' · 104 NATIVE TRIANGLES</span>' +
        '<span class="ps-grow"></span>' +
        '<button class="ps-btn" id="psPulse">Pulse</button>' +
        '<button class="ps-btn" id="psPause">Pause</button>' +
      '</div>' +
      '<div class="ps-out" data-out>Particle ' + name.toLowerCase() + ' · move pointer to disturb · click to pulse</div>' +
    '</div>';
  }

  function soloMount(idx) {
    return function (root, out) {
      var canvas = root.querySelector('#psCanvas');
      var readout = root.querySelector('#psReadout');
      var pauseBtn = root.querySelector('#psPause');
      var pulseBtn = root.querySelector('#psPulse');
      if (!canvas || !window.SerumParticles) return null;

      var world = window.SerumParticles.create(canvas, {
        shape: idx,
        autoCycle: false,
        interactive: true,
        background: true,
        horizon: false,
        fit: 0.345,
        zoom: 1.22,
        compose: false,
        onPulse: function (src) { if (src === 'click') out('energy pulse · burst 1.0'); }
      });
      if (!world) return null;
      if (readout) readout.textContent = fmt(world.getCount()) + ' particles';

      function onPulseBtn() { world.pulse(); }
      function onPauseBtn() {
        world.togglePause();
        pauseBtn.textContent = world.isPaused() ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', world.isPaused());
        out(world.isPaused() ? 'field paused' : 'field running');
      }
      if (pulseBtn) pulseBtn.addEventListener('click', onPulseBtn);
      if (pauseBtn) pauseBtn.addEventListener('click', onPauseBtn);

      return function () { world.dispose(); };
    };
  }

  /* ---------------- full scene demo ---------------- */
  function sceneHTML() {
    var pills = SHAPES.map(function (n, i) {
      return '<button class="ps-pill' + (i === 0 ? ' on' : '') + '" data-shape="' + i + '">' + n + '</button>';
    }).join('');
    return '<div class="stage-inner ps-root ps-wide ps-bleed" id="d">' +
      '<div class="ps-panel">' +
        '<canvas class="ps-canvas" id="psCanvas" aria-label="Particle world scene"></canvas>' +
        '<div class="ps-hud-top"><span class="ps-tag">PARTICLE WORLD</span><span class="ps-shape-label" id="psShapeLabel">BLOOD</span></div>' +
        '<div class="ps-hud-bottom"><span class="ps-hint">Move to disturb · click to pulse</span><span class="ps-readout" id="psReadout"></span></div>' +
      '</div>' +
      '<div class="ps-controls">' +
        '<div class="ps-pills" role="group" aria-label="Shape">' + pills + '</div>' +
        '<span class="ps-grow"></span>' +
        '<button class="ps-btn on" id="psAuto">Auto: on</button>' +
        '<button class="ps-btn" id="psPulse">Pulse</button>' +
        '<button class="ps-btn" id="psPause">Pause</button>' +
      '</div>' +
      '<div class="ps-out" data-out>Particle world · 5 shapes · auto-morph on</div>' +
    '</div>';
  }

  function sceneMount(root, out) {
    var canvas = root.querySelector('#psCanvas');
    var label = root.querySelector('#psShapeLabel');
    var readout = root.querySelector('#psReadout');
    var pills = Array.prototype.slice.call(root.querySelectorAll('.ps-pill'));
    var autoBtn = root.querySelector('#psAuto');
    var pauseBtn = root.querySelector('#psPause');
    var pulseBtn = root.querySelector('#psPulse');
    if (!canvas || !window.SerumParticles) return null;

    var world = window.SerumParticles.create(canvas, {
      shape: 0,
      autoCycle: true,
      cycleMs: 4600,
      interactive: true,
      background: true,
      horizon: true,
      fit: 0.335,
      zoom: 1.06,
      compose: false,
      onShape: function (i) { syncShape(i, true); },
      onPulse: function (src) { if (src === 'click') out('pulse · particles scattered'); }
    });
    if (!world) return null;

    function syncShape(i, announce) {
      if (label) label.textContent = SHAPES[i].toUpperCase();
      pills.forEach(function (p) { p.classList.toggle('on', +p.dataset.shape === i); });
      if (announce) out('shape → ' + SHAPES[i] + ' · ' + fmt(world.getCount()) + ' particles');
    }
    if (readout) readout.textContent = fmt(world.getCount()) + ' particles';
    syncShape(0, false);

    function onPill(e) {
      var i = +e.currentTarget.dataset.shape;
      if (i === world.getShape()) { world.pulse(); return; }
      world.setShape(i);
    }
    pills.forEach(function (p) { p.addEventListener('click', onPill); });

    function onAuto() {
      world.setAuto(!world.isAuto());
      autoBtn.textContent = 'Auto: ' + (world.isAuto() ? 'on' : 'off');
      autoBtn.classList.toggle('on', world.isAuto());
      out('auto-morph ' + (world.isAuto() ? 'enabled' : 'paused'));
    }
    function onPulse() { world.pulse(); }
    function onPause() {
      world.togglePause();
      pauseBtn.textContent = world.isPaused() ? 'Resume' : 'Pause';
      pauseBtn.classList.toggle('on', world.isPaused());
      out(world.isPaused() ? 'field paused' : 'field running');
    }
    if (autoBtn) autoBtn.addEventListener('click', onAuto);
    if (pulseBtn) pulseBtn.addEventListener('click', onPulse);
    if (pauseBtn) pauseBtn.addEventListener('click', onPause);

    return function () { world.dispose(); };
  }

  /* ---------------- Particle Hero template preview ---------------- */
  var TPL_LINES = [
    ['BUILT FOR BLOOD.', 'A classic 3D blood drop gathers from the dark — sculpted cleanly from one continuous flock.'],
    ['STRUCTURE, SUSPENDED.', 'The same flock folds into a rounded cube, its faces lit by their own velocity.'],
    ['A SINGLE ORBIT.', 'Density becomes a sphere — a luminous shell that breathes with every heartbeat.'],
    ['SIGNAL WITH PULSE.', 'The canopy lifts into a heart-tree: outline, interior glow and two branches.'],
    ['THE LOOP CLOSES.', 'The ring returns as a tilted torus, orbiting into the next journey.']
  ];

  function templateHTML() {
    var stations = SHAPES.map(function (n, i) {
      return '<button class="ps-station' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" type="button">' +
        '<span>0' + (i + 1) + ' ' + n + '</span><i></i></button>';
    }).join('');
    return '<div class="ps-tpl" id="d">' +
      '<canvas class="ps-canvas ps-tpl-canvas" id="psCanvas" aria-label="Particle Hero template preview"></canvas>' +
      '<div class="ps-tpl-scrim"></div>' +
      '<div class="ps-tpl-top">' +
        '<span class="ps-tpl-brand">SERUM<em>UI</em> · TEMPLATE</span>' +
        '<span class="ps-tpl-badge">Blood v0.0.28</span>' +
      '</div>' +
      '<div class="ps-tpl-copy">' +
        '<span class="ps-tpl-eyebrow">PARTICLE HERO</span>' +
        '<h2 class="ps-tpl-title" id="psTplTitle">' + TPL_LINES[0][0] + '</h2>' +
        '<p class="ps-tpl-sub" id="psTplSub">' + TPL_LINES[0][1] + '</p>' +
        '<div class="ps-tpl-cta">' +
          '<a class="ps-tpl-btn primary" href="#/components/particle_scene">Open particle_scene ↗</a>' +
          '<button class="ps-tpl-btn ghost" id="psTplCopy" type="button">Copy install command</button>' +
        '</div>' +
      '</div>' +
      '<div class="ps-tpl-rail" id="psTplRail" role="group" aria-label="Stations">' + stations + '</div>' +
      '<div class="ps-tpl-progress"><div class="ps-tpl-bar" id="psTplBar"></div></div>' +
    '</div>';
  }

  function templateMount(root, out) {
    var canvas = root.querySelector('#psCanvas');
    var title = root.querySelector('#psTplTitle');
    var sub = root.querySelector('#psTplSub');
    var bar = root.querySelector('#psTplBar');
    var copyBtn = root.querySelector('#psTplCopy');
    var stations = Array.prototype.slice.call(root.querySelectorAll('.ps-station'));
    if (!canvas || !window.SerumParticles) return null;

    var cycleMs = 5200;
    var cycleStart = performance.now();
    var timers = [];
    var raf = 0;

    function later(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function showStation(i, announce) {
      var line = TPL_LINES[i] || TPL_LINES[0];
      stations.forEach(function (s) { s.classList.toggle('on', +s.dataset.i === i); });
      cycleStart = performance.now();
      if (title) {
        title.classList.add('swap');
        later(function () {
          title.textContent = line[0];
          title.classList.remove('swap');
        }, 130);
      }
      if (sub) sub.textContent = line[1];
      if (announce && out) out('station → ' + SHAPES[i]);
    }

    var world = window.SerumParticles.create(canvas, {
      shape: 0,
      autoCycle: true,
      cycleMs: cycleMs,
      interactive: true,
      background: true,
      horizon: true,
      fit: 0.315,
      offsetX: 0.11,
      offsetY: -0.015,
      forceDark: true,
      zoom: 1.0,
      compose: true,
      composeX: 5.5,
      composeY: 1.0,
      onShape: function (i) { showStation(i, false); },
      onPulse: function (src) { if (src === 'click' && out) out('pulse · particles scattered'); }
    });
    if (!world) return null;

    function onStation(e) {
      var i = +e.currentTarget.dataset.i;
      if (i === world.getShape()) { world.pulse(); return; }
      world.setShape(i);
      if (out) out('station → ' + SHAPES[i]);
    }
    stations.forEach(function (s) { s.addEventListener('click', onStation); });

    function onCopy() {
      var cmd = 'python registry/add.py --registry . --out src particle_scene';
      if (navigator.clipboard) navigator.clipboard.writeText(cmd).catch(function () {});
      var old = copyBtn.textContent;
      copyBtn.textContent = 'Copied ✓';
      later(function () { copyBtn.textContent = old; }, 1400);
      if (out) out('copied: ' + cmd);
    }
    if (copyBtn) copyBtn.addEventListener('click', onCopy);

    function tick(now) {
      raf = requestAnimationFrame(tick);
      var p = Math.min(1, Math.max(0, (now - cycleStart) / cycleMs));
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    }
    raf = requestAnimationFrame(tick);
    showStation(0, false);

    return function () {
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(function (id) { clearTimeout(id); });
      world.dispose();
    };
  }

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {
    particle_scene: { html: sceneHTML, mount: sceneMount },
    particle_glyph: { html: function () { return soloHTML(0); }, mount: soloMount(0) },
    particle_cube: { html: function () { return soloHTML(1); }, mount: soloMount(1) },
    particle_sphere: { html: function () { return soloHTML(2); }, mount: soloMount(2) },
    particle_heart: { html: function () { return soloHTML(3); }, mount: soloMount(3) },
    particle_torus: { html: function () { return soloHTML(4); }, mount: soloMount(4) },
    particle_hero_template: { html: templateHTML, mount: templateMount }
  });
})();
