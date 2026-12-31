/* SerumUI — Round 09 demo: Spring Check
 * Ported from React Bits (SpringCheck) via reactbits.dev (MIT).
 * A checkbox built around one spring value: the box swells past 1 and settles,
 * the tick draws itself, the label dims and a strike rule wipes through the
 * words. The same spring drives all five readings. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var VISUAL_DURATION = 0.24, RULE_END = 0.84, SWELL = 0.35;
  var ORIGIN = { left: 'left center', center: 'center', right: 'right center', none: 'left center' };
  var TICK_PATH = 'M5 12.6l4.4 4.4L19 7.4';
  var ROWS = [
    { label: 'Ship the build', on: true },
    { label: 'Review the shader pass', on: true },
    { label: 'Write the changelog', on: false },
    { label: 'Tag the release', on: false }
  ];

  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function zetaOf(bounce) { return bounce <= 0 ? 1 : -Math.log(bounce) / Math.sqrt(Math.PI * Math.PI + Math.pow(Math.log(bounce), 2)); }
  function readings(t, doneOpacity, strikeLag) {
    var held = clamp01(t);
    return {
      fill: Math.max(t, 0),
      box: 1 + SWELL * Math.max(0, t - 1),
      tick: 1 - clamp01((held - 0.26) / 0.74),
      word: 1 - (1 - doneOpacity) * held,
      rule: clamp01((held - strikeLag) / Math.max(0.01, RULE_END - strikeLag))
    };
  }

  window.V04_DEMOS.spring_check = {
    html: function () {
      var rows = '';
      for (var i = 0; i < ROWS.length; i++) {
        var r = ROWS[i];
        rows += '<button type="button" class="v9-sc" role="checkbox" aria-checked="' + (r.on ? 'true' : 'false') + '" data-sc="' + i + '">' +
          '<span class="v9-sc-press"><span class="v9-sc-box" data-sc-box>' +
            '<span class="v9-sc-ring" aria-hidden="true"></span>' +
            '<span class="v9-sc-fill" data-sc-fill aria-hidden="true"></span>' +
            '<svg class="v9-sc-tick" viewBox="0 0 24 24" aria-hidden="true"><path data-sc-tick d="' + TICK_PATH + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>' +
          '</span></span>' +
          '<span class="v9-sc-label"><span class="v9-sc-word" data-sc-word>' + r.label + '</span><span class="v9-sc-rule" data-sc-rule aria-hidden="true"></span></span>' +
        '</button>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene v9-sc-scene">' +
            '<div class="v9-sc-card">' +
              '<div class="v9-sc-head"><b>Release checklist</b><span data-sc-status>2 of 4 complete</span></div>' +
              rows +
              '<div class="v9-sc-progress">' +
                '<span><b data-sc-count>2</b> / 4 done</span>' +
                '<div class="v9-sc-bar"><i data-sc-bar></i></div>' +
                '<span data-sc-pct>50%</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Spring check controls">' +
            '<span class="v9-dock-label">Spring check</span>' +
            '<button type="button" data-act="bounce">Bounce: 0.20</button>' +
            '<button type="button" data-act="strike">Strike: Left</button>' +
            '<button type="button" data-act="all">Mark all</button>' +
          '</div>' +
          '<p class="v9-hint">Click a row to check it with a pointer spring, or press <kbd class="v9-kbd">Space</kbd> / <kbd class="v9-kbd">Enter</kbd> for an instant toggle. Overall bounce changes the overshoot.</p>' +
          '<p class="v9-readout" data-out>spring_check · 2 of 4 complete</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var countEl = root.querySelector('[data-sc-count]');
      var pctEl = root.querySelector('[data-sc-pct]');
      var barEl = root.querySelector('[data-sc-bar]');
      var statusEl = root.querySelector('[data-sc-status]');
      var bounceBtn = root.querySelector('[data-act="bounce"]');
      var strikeBtn = root.querySelector('[data-act="strike"]');
      var allBtn = root.querySelector('[data-act="all"]');
      var bounce = 0.2, strike = 'left', doneOpacity = 0.55, strikeLag = 0.12;
      var alive = true;

      function makeRow(el, cfg) {
        var box = el.querySelector('[data-sc-box]');
        var fill = el.querySelector('[data-sc-fill]');
        var tick = el.querySelector('[data-sc-tick]');
        var word = el.querySelector('[data-sc-word]');
        var rule = el.querySelector('[data-sc-rule]');
        var state = { t: cfg.on ? 1 : 0, v: 0, target: cfg.on ? 1 : 0, raf: 0, last: 0, on: cfg.on };

        function write(value) {
          var r = readings(value, doneOpacity, strikeLag);
          fill.style.transform = 'scale(' + r.fill.toFixed(4) + ')';
          box.style.transform = 'scale(' + r.box.toFixed(4) + ')';
          tick.style.strokeDashoffset = r.tick.toFixed(4);
          word.style.opacity = r.word.toFixed(4);
          rule.style.transform = 'scaleX(' + r.rule.toFixed(4) + ')';
        }
        function stop() { if (state.raf) cancelAnimationFrame(state.raf); state.raf = 0; }
        function frame(now) {
          state.raf = 0;
          if (!alive) return;
          var left = V.clamp((now - state.last) / 1000, 0, 1 / 20);
          state.last = now;
          var zeta = zetaOf(bounce);
          var omega = (2 * Math.PI) / VISUAL_DURATION;
          while (left > 1e-6) {
            var h = Math.min(left, 1 / 400);
            var a = -omega * omega * (state.t - state.target) - 2 * zeta * omega * state.v;
            state.v += a * h;
            state.t += state.v * h;
            left -= h;
          }
          if (Math.abs(state.t - state.target) < 0.0008 && Math.abs(state.v) < 0.004) {
            state.t = state.target; state.v = 0;
            write(state.t);
            return;
          }
          write(state.t);
          state.raf = requestAnimationFrame(frame);
        }
        function setOn(next, animate) {
          state.on = next;
          state.target = next ? 1 : 0;
          el.setAttribute('aria-checked', next ? 'true' : 'false');
          stop();
          if (!animate || reduce) {
            state.t = state.target; state.v = 0;
            write(state.t);
            return;
          }
          state.last = performance.now();
          state.raf = requestAnimationFrame(frame);
        }
        function toggle(viaPointer) {
          setOn(!state.on, viaPointer);
          sync();
          if (out) out('spring_check · ' + (state.on ? 'checked ' : 'unchecked ') + cfg.label.toLowerCase());
        }

        el.addEventListener('pointerdown', function (e) {
          if (e.button !== 0) return;
          if (!reduce) el.setAttribute('data-pressed', '');
        });
        function unpress() { el.removeAttribute('data-pressed'); }
        el.addEventListener('pointerup', unpress);
        el.addEventListener('pointercancel', unpress);
        el.addEventListener('pointerleave', unpress);
        el.addEventListener('click', function (e) {
          // Keyboard activation arrives as a click with detail 0.
          var viaPointer = e.detail !== 0;
          toggle(viaPointer);
        });

        rule.style.transformOrigin = ORIGIN[strike] || ORIGIN.left;
        el.style.setProperty('--sc-origin', ORIGIN[strike] || ORIGIN.left);
        write(state.t);

        return {
          el: el, state: state, setOn: setOn,
          refresh: function () {
            el.style.setProperty('--sc-origin', ORIGIN[strike] || ORIGIN.left);
            write(state.t);
          },
          destroy: stop
        };
      }

      function sync() {
        var n = 0;
        rows.forEach(function (r) { if (r.state.on) n++; });
        countEl.textContent = String(n);
        var pct = Math.round((n / rows.length) * 100);
        pctEl.textContent = pct + '%';
        barEl.style.width = pct + '%';
        statusEl.textContent = n + ' of ' + rows.length + ' complete';
        allBtn.textContent = n === rows.length ? 'Clear all' : 'Mark all';
        allBtn.classList.toggle('on', n > 0);
      }

      var rows = Array.prototype.slice.call(root.querySelectorAll('[data-sc]')).map(function (el, i) { return makeRow(el, ROWS[i]); });
      sync();

      function onBounce() {
        var order = [0.05, 0.2, 0.45];
        bounce = order[(order.indexOf(bounce) + 1) % order.length];
        bounceBtn.textContent = 'Bounce: ' + bounce.toFixed(2);
        bounceBtn.classList.toggle('on', bounce !== 0.2);
        if (out) out('spring_check → bounce ' + bounce.toFixed(2));
      }
      function onStrike() {
        var order = ['left', 'center', 'none'];
        strike = order[(order.indexOf(strike) + 1) % order.length];
        strikeBtn.textContent = 'Strike: ' + strike.charAt(0).toUpperCase() + strike.slice(1);
        strikeBtn.classList.toggle('on', strike !== 'left');
        rows.forEach(function (r) { r.refresh(); });
        if (out) out('spring_check → strike ' + strike);
      }
      function onAll() {
        var n = rows.filter(function (r) { return r.state.on; }).length;
        var target = n === rows.length ? false : true;
        rows.forEach(function (r) { if (r.state.on !== target) r.setOn(target, true); });
        sync();
        if (out) out('spring_check → ' + (target ? 'all checked' : 'all cleared'));
      }
      bounceBtn.addEventListener('click', onBounce);
      strikeBtn.addEventListener('click', onStrike);
      allBtn.addEventListener('click', onAll);

      return function cleanup() {
        alive = false;
        rows.forEach(function (r) { r.destroy(); });
      };
    }
  };
})();
