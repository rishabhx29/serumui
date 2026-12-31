/* SerumUI — previews of the Blood GPU components. Unlike the older demos these run the real Blood code, as WebAssembly. */
(function () {
  'use strict';
  var here = document.currentScript.src;
  var V = '?v=10';

  // Base, accent, highlight. Light palettes have dark text, so there the highlight is the surface.
  function tints() {
    var light = document.documentElement.classList.contains('is-light');
    return ['var(--bg)', 'var(--accent)', light ? 'var(--bg)' : 'var(--text)'];
  }

  function pills(name, items) {
    return '<div class="ps-pills" role="group" aria-label="' + name + '">' + items.map(function (t, i) {
      return '<button class="ps-pill' + (i ? '' : ' on') + '" aria-pressed="' + !i + '" data-' + name.toLowerCase() + '="' + i + '">' + t + '</button>';
    }).join('') + '</div>';
  }

  function choose(root, attr, index) {
    root.querySelectorAll('[data-' + attr + ']').forEach(function (b, i) {
      b.classList.toggle('on', i === index);
      b.setAttribute('aria-pressed', String(i === index));
    });
  }

  function demo(spec) {
    function html() {
      return '<div class="stage-inner ps-root ps-bleed" id="d">' +
        '<div class="ps-panel gpu-panel">' +
          '<canvas class="ps-canvas" id="gpuCanvas" role="img" aria-label="' + spec.label + '"' + ((spec.objects && spec.pulse) || spec.images ? ' tabindex="0"' : '') + '></canvas>' +
        '</div>' +
        '<div class="ps-controls">' +
          (spec.objects ? pills('Object', spec.objects) : '') +
          pills('Backend', ['Auto', 'WebGPU', 'WebGL2']) +
          '<span class="ps-grow"></span>' +
          (spec.say ? '<button class="ps-btn" data-step="-1">Previous</button>' : '') +
          '<button class="ps-btn" id="gpuPulse"' + (spec.pulse ? '' : ' hidden') + '>' + (spec.pulse || '') + '</button>' +
          '<button class="ps-btn" id="gpuPause" aria-pressed="false">Pause</button>' +
        '</div>' +
        '<div class="ps-out" data-out aria-live="polite">' + spec.hint + '</div>' +
      '</div>';
    }

    function mount(root, out) {
      var panel = root.querySelector('.gpu-panel');
      var pulseBtn = root.querySelector('#gpuPulse');
      var pauseBtn = root.querySelector('#gpuPause');
      var world = null, gone = false, turn = 0, object = 0, paused = false;

      function show(w) { if (spec.pick) spec.pick(w, object); else w.select(object); }
      function enable(on) { pulseBtn.disabled = pauseBtn.disabled = !on; }

      function start(backend) {
        var mine = ++turn;
        if (world) world.dispose();
        world = root._gpu = null;
        paused = false;
        panel.classList.remove('is-fallback');
        pauseBtn.textContent = 'Pause';
        pauseBtn.setAttribute('aria-pressed', 'false');
        enable(false);
        // A canvas keeps its first kind of context for life, so each start gets a new one.
        var old = root.querySelector('#gpuCanvas');
        var canvas = old.cloneNode(false);
        old.replaceWith(canvas);

        function failed(err) {
          if (gone || mine !== turn) return;
          console.warn(err);
          world = root._gpu = null;
          enable(false);
          panel.classList.add('is-fallback');
          out(backend === 'auto' ? 'This preview needs WebGPU or WebGL2' : 'This browser could not start ' + (backend === 'webgpu' ? 'WebGPU' : 'WebGL2'));
        }

        Promise.all([import(new URL('serum-gpu.js' + V, here).href), spec.images ? spec.images() : null]).then(function (got) {
          if (gone || mine !== turn) return null;
          var gpu = got[0];
          return gpu.mount(canvas, {
            wasm: new URL('serum_gpu.wasm' + V, here).href,
            prefix: spec.prefix, tints: spec.tints ? spec.tints() : tints(), backend: backend, onError: failed,
            images: got[1] || [], transparent: !!spec.transparent, setup: spec.setup, onIndex: spec.say && function (i) { if (!gone) out(spec.say(i)); }
          });
        }).then(function (w) {
          if (!w) return;
          if (gone || mine !== turn) { w.dispose(); return; }
          world = root._gpu = w;
          if (object) show(w);
          enable(!w.isStill() || !!spec.say);
          if (spec.say) w.name = w.backend;
          else out(w.isStill() ? 'Still frame · your system asks for reduced motion' : 'Drawn with ' + w.backend + ' · ' + spec.hint);
        }).catch(failed);
      }

      pulseBtn.onclick = function () { if (world) { if (spec.say) world.step(1); else world.pulse(); } };
      root.querySelectorAll('[data-step]').forEach(function (b) { b.onclick = function () { if (world) world.step(+b.dataset.step); }; });
      pauseBtn.onclick = function () {
        if (!world) return;
        var p = spec.say ? !paused : !world.isPaused();
        if (spec.say) { paused = p; world.setAuto(!p); } else { world.setPaused(p); pulseBtn.disabled = p; }
        pauseBtn.textContent = p ? 'Resume' : 'Pause';
        pauseBtn.setAttribute('aria-pressed', String(p));
      };
      root.querySelectorAll('[data-backend]').forEach(function (b, i) {
        b.onclick = function () { choose(root, 'backend', i); start(['auto', 'webgpu', 'webgl2'][i]); };
      });
      root.querySelectorAll('[data-object]').forEach(function (b, i) {
        b.onclick = function () { object = i; choose(root, 'object', i); if (world) show(world); };
      });
      choose(root, 'backend', 0);
      if (spec.objects) choose(root, 'object', 0);
      start('auto');
      return function () { gone = true; if (world) world.dispose(); };
    }
    return { html: html, mount: mount };
  }

  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.silk_field = demo({
    prefix: 'silk', pulse: 'Pulse', label: 'Folds of lit silk in the palette colours',
    hint: 'move to part the cloth, click to ripple'
  });
  window.V04_DEMOS.relic_scene = demo({
    prefix: 'relic', pulse: 'Scatter', objects: ['Drop', 'Knot', 'Cube', 'Ring'],
    label: 'A lacquered object ringed by beads on a reflecting floor. Arrow keys turn it.',
    hint: 'drag to turn, click to scatter'
  });

  window.V04_DEMOS.chrome_arcs = demo({
    prefix: 'arcs', objects: ['Blood', 'Chrome'], label: 'Glossy black rings flowing outward, each catching a streak of light',
    hint: 'move the pointer to pull the light along'
  });

  window.V04_DEMOS.ink_field = demo({
    prefix: 'ink', pulse: 'Drop ink', label: 'Dark ink drifting in water in the palette colours',
    hint: 'move to stir the water, click to drop ink'
  });
  window.V04_DEMOS.ink_storm = demo({
    prefix: 'ink', pulse: 'Strike', label: 'A storm printed in dots, with rain and slow lightning',
    hint: 'click to call lightning, move to carry a lantern',
    setup: function (call) { call('select', 1); }
  });

  window.V04_DEMOS.eclipse = demo({
    prefix: 'eclipse', label: 'A black hole wrapped in an engraved disk of blood, with cells drifting out of it',
    objects: ['Orbit', 'Fall'], hint: 'move to drift, hold to feed it',
    tints: function () { return ['#080506', 'var(--accent)', '#f3ece4', '#080506']; },
    pick: function (world, i) { world.send('scrub', i ? 0.62 : 0); }
  });
  window.V04_DEMOS.blood_flood = demo({
    prefix: 'flood', pulse: 'Flood', label: 'Blood pours down a staircase and leaves words printed on the steps',
    hint: 'click to send another flood down',
    images: function () {
      return Promise.all([import(new URL('flood-words.js' + V, here).href), document.fonts.load('900 40px Archivo').catch(function () {})]).then(function (got) {
        return [got[0].floodWords(['PRINTED', 'IN BLOOD', 'STEP', 'BY STEP', 'IT STAYS', 'FOREVER'])];
      });
    }
  });

  /* ---------------- blood vials ---------------- */
  var LEVELS = [[0.72, 0.9, 0.55, 0.8, 0.46, 0.66, 0.38, 0.6], [0.3, 0.52, 0.16, 0.7, 0.12, 0.4, 0.22, 0.09]];
  function fillVials(world, set) {
    LEVELS[set].forEach(function (level, i) { world.send('level', i, level, 0.3); });
  }
  window.V04_DEMOS.blood_vials = demo({
    prefix: 'vials', pulse: 'Knock', label: 'Eight glass vials filled with blood to different levels',
    objects: ['Stocked', 'Running low'], hint: 'click a vial to knock it',
    tints: function () { return ['var(--bg)', 'var(--accent)', '#f6e9e2']; }, transparent: true,
    setup: function (call) { LEVELS[0].forEach(function (level, i) { call('level', i, level, 0.3); }); },
    pick: fillVials
  });

  /* ---------------- blood glass ---------------- */
  window.V04_DEMOS.blood_glass = {
    html: function () {
      return '<div class="stage-inner ps-root" id="d"><div class="glass-demo">' +
        '<button type="button" id="glassBtn"><span>Press me</span></button></div>' +
        '<div class="ps-out" data-out aria-live="polite">press it and it drips, sweep across it and it sloshes</div></div>';
    },
    mount: function (root) {
      var gone = false, world = null;
      import(new URL('blood-glass.js' + V, here).href).then(function (glass) {
        if (gone) return null;
        return glass.bloodGlass(root.querySelector('#glassBtn'), {
          wasm: new URL('serum_gpu.wasm' + V, here).href, drop: 300, tints: ['var(--bg)', 'var(--accent)', '#f3ece4']
        });
      }).then(function (w) { if (gone) { if (w) w.remove(); } else world = root._gpu = w; });
      return function () { gone = true; if (world) world.remove(); };
    }
  };

  /* ---------------- warp carousel ---------------- */
  // Colours: the ground, then soft blobs as [x, y, radius, colour] in 0..1 of the card.
  var CARDS = [
    { title: ['Native', 'components'], value: '77', foot: 'Drawn by pkg/ui', art: 'ring', glow: 0xff5a4d, ink: ['#fff6ee', '#ff8f7a'], ground: '#1c0408',
      blobs: [[0.9, 0.05, 0.7, '#e02424'], [0.1, 0.95, 0.75, '#8a0f2c'], [0.75, 0.85, 0.5, '#ff7a45'], [0.2, 0.25, 0.5, '#0b0204']] },
    { title: ['Palettes', 'built in'], value: '6', foot: 'One value swaps them all', art: 'dots', glow: 0x8b6cff, ink: ['#ffffff', '#c9b8ff'], ground: '#140a33',
      blobs: [[0.1, 0.1, 0.7, '#5b2be0'], [0.95, 0.35, 0.6, '#c44dff'], [0.6, 1.0, 0.7, '#ff6fb1'], [0.35, 0.6, 0.45, '#120726']] },
    { title: ['Lines of', 'CSS needed'], value: '0', foot: 'Palettes are plain Blood', art: 'line', at: 0.03, glow: 0x35b6f2, ink: ['#e9fbff', '#7fd8ff'], ground: '#03122e',
      blobs: [[0.05, 0.85, 0.75, '#0a62ff'], [1.0, 0.95, 0.6, '#bfeee6'], [0.8, 0.2, 0.5, '#04101f'], [0.4, 0.5, 0.45, '#0b3a9c']] },
    { title: ['Shader', 'components'], value: '22', foot: 'WebGPU, or WebGL2', art: 'wave', glow: 0xffa531, ink: ['#fffaf0', '#ffd08a'], ground: '#2a0d02',
      blobs: [[0.1, 0.05, 0.6, '#ff8a00'], [0.95, 0.55, 0.65, '#e0341a'], [0.3, 1.0, 0.65, '#7a1206'], [0.55, 0.45, 0.4, '#1a0601']] },
    { title: ['Motion', 'kinds'], value: '4', foot: 'Timeline to layout', art: 'cross', glow: 0x2fd6a0, ink: ['#f1fff9', '#9af0cf'], ground: '#02201d',
      blobs: [[0.95, 0.05, 0.65, '#12b886'], [0.05, 0.6, 0.65, '#0b5d8a'], [0.75, 1.0, 0.6, '#c3f07a'], [0.4, 0.3, 0.45, '#01110f']] }
  ];

  function art(c, card, wide) {
    var i, a, k;
    c.strokeStyle = c.fillStyle = card.ink[1];
    c.lineWidth = 1;
    if (card.art === 'ring') {
      for (i = 0; i < 96; i++) {
        a = i / 96 * Math.PI * 2; k = 0.5 + 0.5 * Math.sin(a - 0.9);
        c.globalAlpha = 0.2 + 0.7 * k * k;
        c.beginPath();
        c.moveTo(128 + Math.cos(a) * 74, 164 + Math.sin(a) * 74);
        c.lineTo(128 + Math.cos(a) * (79 + 7 * k), 164 + Math.sin(a) * (79 + 7 * k));
        c.stroke();
      }
    } else if (card.art === 'dots') {
      ['#e02424', '#2f7bff', '#12b886', '#ffa531', '#c44dff', '#f3f1ed'].forEach(function (color, n) {
        c.globalAlpha = 1; c.fillStyle = color;
        c.beginPath(); c.arc(58 + n * 28, 226, 7, 0, 7); c.fill();
      });
    } else if (card.art === 'line') {
      c.globalAlpha = 0.45; c.fillRect(22, 220, 212, 1);
      c.globalAlpha = 1; c.shadowColor = card.ink[1]; c.shadowBlur = 10 * wide; c.fillStyle = '#fff';
      c.beginPath(); c.arc(26 + 204 * card.at, 220.5, 5, 0, 7); c.fill(); c.shadowBlur = 0;
    } else if (card.art === 'wave') {
      for (i = 0; i < 64; i++) {
        k = 2 + 13 * Math.abs(Math.sin(i * 0.31) * Math.sin(i * 0.093 + 0.4));
        c.globalAlpha = 0.25 + 0.6 * k / 15;
        c.fillRect(33 + i * 3, 224 - k, 1.2, k * 2);
      }
    } else {
      c.globalAlpha = 0.35; c.fillRect(127.5, 74, 1, 180); c.fillRect(22, 163.5, 212, 1);
      c.globalAlpha = 0.9;
      [[62, 110], [194, 110], [62, 218], [194, 218]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 3, 0, 7); c.fill(); });
    }
    c.globalAlpha = 1;
  }

  function paint(card, font) {
    var wide = 3, canvas = document.createElement('canvas');
    canvas.width = 256 * wide; canvas.height = 320 * wide;
    var c = canvas.getContext('2d');
    c.scale(wide, wide);
    c.fillStyle = card.ground; c.fillRect(0, 0, 256, 320);
    card.blobs.forEach(function (b) {
      var g = c.createRadialGradient(b[0] * 256, b[1] * 320, 0, b[0] * 256, b[1] * 320, b[2] * 300);
      // Several stops along a smooth curve, so no blob shows an edge.
      for (var i = 0; i <= 8; i++) {
        var t = 1 - i / 8, alpha = Math.round(255 * t * t * (3 - 2 * t));
        g.addColorStop(i / 8, b[3] + alpha.toString(16).padStart(2, '0'));
      }
      c.fillStyle = g; c.fillRect(0, 0, 256, 320);
    });
    art(c, card, wide);
    c.fillStyle = '#ffffffeb'; c.font = '400 12.5px ' + font;
    card.title.forEach(function (t, i) { c.fillText(t, 18, 32 + i * 16); });
    c.fillText(card.foot, 18, 300);
    c.font = '200 82px ' + font; c.textAlign = 'center';
    var g = c.createLinearGradient(80, 0, 176, 0);
    g.addColorStop(0, card.ink[0]); g.addColorStop(1, card.ink[1]);
    c.fillStyle = g; c.shadowColor = card.ink[1] + '66'; c.shadowBlur = 14 * wide;
    c.fillText(card.value, 128, 192);
    return canvas;
  }

  window.V04_DEMOS.warp_carousel = demo({
    prefix: 'warp', pulse: 'Next', label: 'Carousel of five stat cards. Arrow keys turn it.',
    hint: 'drag, click beside the card, or use the arrow keys',
    images: function () {
      var font = getComputedStyle(document.body).fontFamily;
      return Promise.all(['200 82px ', '400 12px '].map(function (f) { return document.fonts.load(f + font); })).catch(function () {}).then(function () {
        return CARDS.map(function (card) { return paint(card, font); });
      });
    },
    setup: function (call) {
      call('cards', CARDS.length);
      CARDS.forEach(function (card, i) { call('glow', i, card.glow); });
    },
    say: function (i) { return CARDS[i].title.join(' ') + ': ' + CARDS[i].value; }
  });
})();
