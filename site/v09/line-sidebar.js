/* SerumUI — Round 09 demo: Line Sidebar
 * Ported from React Bits (LineSidebar) via reactbits.dev (MIT).
 * An index list whose marker lines stretch and labels slide toward the
 * cursor with falloff by proximity; the active item stays lit. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var ITEMS = [
    { label: 'Overview', desc: 'A calm starting point — what the system is and how the pieces fit.' },
    { label: 'Components', desc: 'Forty-plus primitives built for motion, glass and dark surfaces.' },
    { label: 'Animations', desc: 'Springs, staggers and reveals tuned for 60fps on real devices.' },
    { label: 'Backgrounds', desc: 'Shaders and canvas fields that stay quiet behind the content.' },
    { label: 'Showcase', desc: 'Real pages assembled from the library, start to finish.' },
    { label: 'Playground', desc: 'Tweak every knob live and copy the code that comes out.' },
    { label: 'Templates', desc: 'Landing pages, docs shells and dashboards ready to fork.' },
    { label: 'Changelog', desc: 'Every release, every fix, written for humans.' },
    { label: 'Community', desc: 'Thousands of builders sharing work, bugs and patches.' },
    { label: 'Support', desc: 'Direct help from the people who maintain the library.' }
  ];
  var CURVES = {
    linear: function (p) { return p; },
    smooth: function (p) { return p * p * (3 - 2 * p); },
    sharp: function (p) { return p * p * p; }
  };
  var NAMES = ['smooth', 'linear', 'sharp'];

  window.V04_DEMOS.line_sidebar = {
    html: function () {
      var list = '';
      for (var i = 0; i < ITEMS.length; i++) {
        list += '<li class="v9-ls-item" data-ls-item="' + i + '"' + (i === 1 ? ' aria-current="true"' : '') + '>' +
          '<span class="v9-ls-marker" aria-hidden="true"></span>' +
          '<button type="button" class="v9-ls-label" data-ls-btn="' + i + '">' +
            '<span class="v9-ls-index">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
            '<span class="v9-ls-text">' + ITEMS[i].label + '</span>' +
          '</button>' +
        '</li>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ls-scene">' +
            '<nav class="v9-ls" data-ls aria-label="Line sidebar demo">' +
              '<ul class="v9-ls-list" data-ls-list>' + list + '</ul>' +
            '</nav>' +
            '<div class="v9-ls-preview" aria-live="polite">' +
              '<div>' +
                '<span class="v9-ls-kicker" data-ls-kicker>02 / COMPONENTS</span>' +
                '<h3 class="v9-ls-big" data-ls-big>Components</h3>' +
              '</div>' +
              '<p class="v9-ls-desc" data-ls-desc>' + ITEMS[1].desc + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Line sidebar controls">' +
            '<span class="v9-dock-label">Line sidebar</span>' +
            '<button type="button" data-act="falloff">Falloff: Smooth</button>' +
            '<button type="button" data-act="markers">Markers: On</button>' +
          '</div>' +
          '<p class="v9-hint">Sweep the pointer down the index — the line nearest the cursor lights up, stretches and pulls its label right. Click an item to pin it as active.</p>' +
          '<p class="v9-readout" data-out>line_sidebar · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var nav = root.querySelector('[data-ls]');
      var list = root.querySelector('[data-ls-list]');
      var items = Array.prototype.slice.call(root.querySelectorAll('[data-ls-item]'));
      var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-ls-btn]'));
      var kicker = root.querySelector('[data-ls-kicker]');
      var big = root.querySelector('[data-ls-big]');
      var desc = root.querySelector('[data-ls-desc]');
      var falloffBtn = root.querySelector('[data-act="falloff"]');
      var markersBtn = root.querySelector('[data-act="markers"]');
      var reduce = V.reduced();
      var active = 1, curveIdx = 0, falloff = 'smooth', markers = true;
      var radius = 100, maxShift = 26;
      var targets = items.map(function () { return 0; });
      var current = items.map(function () { return 0; });
      var raf = 0, last = 0, alive = true;

      function render() {
        for (var i = 0; i < items.length; i++) items[i].style.setProperty('--effect', current[i].toFixed(4));
      }
      function tick(now) {
        raf = 0;
        if (!alive) return;
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        var tau = 100 / 1000;
        var k = reduce ? 1 : 1 - Math.exp(-dt / tau);
        var moving = false;
        for (var i = 0; i < items.length; i++) {
          var target = Math.max(targets[i] || 0, active === i ? 1 : 0);
          var cur = current[i] || 0;
          var next = cur + (target - cur) * k;
          var settled = Math.abs(target - next) < 0.0015;
          var value = settled ? target : next;
          current[i] = value;
          items[i].style.setProperty('--effect', value.toFixed(4));
          if (!settled) moving = true;
        }
        render();
        if (moving) raf = requestAnimationFrame(tick);
      }
      function wake() {
        if (raf || !alive) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
      function applyActive(i, announce) {
        active = i;
        for (var j = 0; j < items.length; j++) items[j].setAttribute('aria-current', j === i ? 'true' : 'false');
        kicker.textContent = (i + 1 < 10 ? '0' : '') + (i + 1) + ' / ' + ITEMS[i].label.toUpperCase();
        big.textContent = ITEMS[i].label;
        desc.textContent = ITEMS[i].desc;
        targets = targets.map(function () { return 0; });
        wake();
        if (announce && out) out('line_sidebar → ' + ITEMS[i].label.toLowerCase());
      }
      function onMove(e) {
        var rect = list.getBoundingClientRect();
        var pointerY = e.clientY - rect.top;
        var ease = CURVES[falloff] || CURVES.linear;
        for (var i = 0; i < items.length; i++) {
          var r = items[i].getBoundingClientRect();
          var center = r.top - rect.top + r.height / 2;
          var distance = Math.abs(pointerY - center);
          targets[i] = ease(Math.max(0, 1 - distance / radius));
        }
        wake();
      }
      function onLeave() {
        targets = targets.map(function () { return 0; });
        wake();
      }
      function onFalloff() {
        curveIdx = (curveIdx + 1) % NAMES.length;
        falloff = NAMES[curveIdx];
        falloffBtn.textContent = 'Falloff: ' + falloff.charAt(0).toUpperCase() + falloff.slice(1);
        falloffBtn.classList.toggle('on', curveIdx !== 0);
        if (out) out('line_sidebar → falloff ' + falloff);
      }
      function onMarkers() {
        markers = !markers;
        nav.toggleAttribute('data-nomarkers', !markers);
        markersBtn.textContent = 'Markers: ' + (markers ? 'On' : 'Off');
        markersBtn.classList.toggle('on', !markers);
        if (out) out('line_sidebar → markers ' + (markers ? 'on' : 'off'));
      }

      list.addEventListener('pointermove', onMove);
      list.addEventListener('pointerleave', onLeave);
      buttons.forEach(function (btn, i) {
        btn.addEventListener('click', function () { applyActive(i, true); });
      });
      falloffBtn.addEventListener('click', onFalloff);
      markersBtn.addEventListener('click', onMarkers);

      if (reduce) {
        current = current.map(function (_, i) { return Math.max(targets[i] || 0, active === i ? 1 : 0); });
        render();
      } else {
        items.forEach(function (_, i) { current[i] = 0; });
        render();
        wake();
      }

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        list.removeEventListener('pointermove', onMove);
        list.removeEventListener('pointerleave', onLeave);
        falloffBtn.removeEventListener('click', onFalloff);
        markersBtn.removeEventListener('click', onMarkers);
      };
    }
  };
})();
