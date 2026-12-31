/* SerumUI — Round 09 demo: Border Glow
 * Ported from React Bits (BorderGlow) via reactbits.dev (MIT).
 * A card whose gradient border and outer glow ignite as the pointer nears
 * the edge, masked into a cone that follows the cursor angle. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var POSITIONS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
  var KEYS = ['--gradient-one', '--gradient-two', '--gradient-three', '--gradient-four', '--gradient-five', '--gradient-six', '--gradient-seven'];
  var COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];

  function applyThemeVars(card, theme) {
    var colors = [theme.accentCss, theme.linkCss, theme.warnCss];
    for (var i = 0; i < 7; i++) {
      card.style.setProperty(KEYS[i], 'radial-gradient(at ' + POSITIONS[i] + ', ' + colors[COLOR_MAP[i]] + ' 0px, transparent 50%)');
    }
    card.style.setProperty('--gradient-base', 'linear-gradient(' + colors[0] + ' 0 100%)');
    var rgb = theme.accent;
    var ops = [100, 60, 50, 40, 30, 20, 10];
    var keys = ['', '-60', '-50', '-40', '-30', '-20', '-10'];
    for (var j = 0; j < ops.length; j++) {
      card.style.setProperty('--glow-color' + keys[j], 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (ops[j] / 100) + ')');
    }
  }

  function edgeProximity(card, x, y) {
    var w = card.offsetWidth, h = card.offsetHeight;
    var cx = w / 2, cy = h / 2;
    var dx = x - cx, dy = y - cy;
    if (dx === 0 && dy === 0) return 0;
    var kx = dx !== 0 ? cx / Math.abs(dx) : Infinity;
    var ky = dy !== 0 ? cy / Math.abs(dy) : Infinity;
    return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
  }
  function cursorAngle(card, x, y) {
    var w = card.offsetWidth, h = card.offsetHeight;
    var dx = x - w / 2, dy = y - h / 2;
    if (dx === 0 && dy === 0) return 0;
    var deg = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    if (deg < 0) deg += 360;
    return deg;
  }

  window.V04_DEMOS.border_glow = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage v9-bg-stage">' +
          '<div class="v9-bg-wrap">' +
            '<div class="v9-bg-card" data-bg-card>' +
              '<span class="edge-light" aria-hidden="true"></span>' +
              '<div class="v9-bg-inner">' +
                '<span class="v9-bg-eyebrow">SERUMUI · PRO</span>' +
                '<h3 class="v9-bg-title">Ship with an edge</h3>' +
                '<p class="v9-bg-copy">Hover near the border and the glow chases your cursor around the frame — gradient rim, outer halo and inner fill.</p>' +
                '<div class="v9-bg-meta">' +
                  '<span><i class="v9-bg-dot"></i>28 components</span>' +
                  '<span><i class="v9-bg-dot"></i>WebGL2 + Blood</span>' +
                  '<span><i class="v9-bg-dot"></i>MIT core</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Border glow controls">' +
            '<span class="v9-dock-label">Border glow</span>' +
            '<button type="button" data-act="sweep">Sweep</button>' +
            '<button type="button" data-act="cone">Cone: 25</button>' +
            '<button type="button" data-act="radius">Radius: 28</button>' +
          '</div>' +
          '<p class="v9-hint">Move the pointer close to the card edge — the cone narrows toward the nearest corner. Press Sweep for an automatic pass.</p>' +
          '<p class="v9-readout" data-out>border_glow · idle</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var card = root.querySelector('[data-bg-card]');
      var sweepBtn = root.querySelector('[data-act="sweep"]');
      var coneBtn = root.querySelector('[data-act="cone"]');
      var radiusBtn = root.querySelector('[data-act="radius"]');
      var reduce = V.reduced();
      var cones = [25, 45, 15], coneIdx = 0;
      var radii = [28, 16, 40], radIdx = 0;
      var sweepRaf = 0;
      var alive = true;

      applyThemeVars(card, V.theme());
      var stopTheme = V.watchTheme(function (t) { applyThemeVars(card, t); });

      function onMove(e) {
        if (sweepRaf) return;
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        card.style.setProperty('--edge-proximity', (edgeProximity(card, x, y) * 100).toFixed(3));
        card.style.setProperty('--cursor-angle', cursorAngle(card, x, y).toFixed(3) + 'deg');
      }

      function stopSweep() {
        if (sweepRaf) cancelAnimationFrame(sweepRaf);
        sweepRaf = 0;
        card.classList.remove('sweep-active');
      }
      function sweep() {
        stopSweep();
        if (reduce) {
          card.style.setProperty('--edge-proximity', '100');
          card.style.setProperty('--cursor-angle', '180deg');
          if (out) out('border_glow → sweep (reduced motion, static)');
          return;
        }
        card.classList.add('sweep-active');
        var start = performance.now();
        var A0 = 110, A1 = 465;
        function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
        function easeIn(t) { return t * t * t; }
        function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
        function tick(now) {
          if (!alive) return;
          var t = now - start;
          var prox;
          if (t < 500) prox = easeOut(clamp01(t / 500)) * 100;
          else if (t < 2500) prox = 100;
          else if (t < 4000) prox = (1 - easeIn(clamp01((t - 2500) / 1500))) * 100;
          else prox = 0;
          var angle;
          if (t < 1500) angle = A0 + (A1 - A0) * easeIn(clamp01(t / 1500));
          else if (t < 3750) angle = A0 + (A1 - A0) * easeOut(clamp01((t - 1500) / 2250));
          else angle = A1;
          card.style.setProperty('--edge-proximity', prox.toFixed(3));
          card.style.setProperty('--cursor-angle', angle.toFixed(2) + 'deg');
          if (t < 4000) {
            sweepRaf = requestAnimationFrame(tick);
          } else {
            sweepRaf = 0;
            card.classList.remove('sweep-active');
            card.style.setProperty('--edge-proximity', '0');
            if (out) out('border_glow → sweep complete');
          }
        }
        sweepRaf = requestAnimationFrame(tick);
        if (out) out('border_glow → sweep start');
      }
      function onCone() {
        coneIdx = (coneIdx + 1) % cones.length;
        card.style.setProperty('--cone-spread', cones[coneIdx]);
        coneBtn.textContent = 'Cone: ' + cones[coneIdx];
        coneBtn.classList.toggle('on', coneIdx !== 0);
        if (out) out('border_glow → cone spread ' + cones[coneIdx] + '°');
      }
      function onRadius() {
        radIdx = (radIdx + 1) % radii.length;
        card.style.setProperty('--border-radius', radii[radIdx] + 'px');
        card.style.setProperty('--glow-padding', Math.max(22, radii[radIdx] + 12) + 'px');
        radiusBtn.textContent = 'Radius: ' + radii[radIdx];
        radiusBtn.classList.toggle('on', radIdx !== 0);
        if (out) out('border_glow → radius ' + radii[radIdx] + 'px');
      }

      card.addEventListener('pointermove', onMove);
      sweepBtn.addEventListener('click', sweep);
      coneBtn.addEventListener('click', onCone);
      radiusBtn.addEventListener('click', onRadius);

      return function cleanup() {
        alive = false;
        stopSweep();
        stopTheme();
        card.removeEventListener('pointermove', onMove);
        sweepBtn.removeEventListener('click', sweep);
        coneBtn.removeEventListener('click', onCone);
        radiusBtn.removeEventListener('click', onRadius);
      };
    }
  };
})();
