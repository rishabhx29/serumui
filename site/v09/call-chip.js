/* SerumUI — Round 09 demo: Call Chip
 * Ported from React Bits (CallChip) via reactbits.dev (MIT).
 * A compact tool-call pill: the slot icon rolls between the tool glyph, a
 * check and a retry arrow; a translucent fill tracks the expected duration,
 * washes green on success or red on failure, and the whole chip shakes on
 * error. In the error state the chip itself becomes the retry button. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var SHAKE = [0, -1, 1, -0.66, 0.66, -0.33, 0];
  var WORDS = { running: 'running', done: 'done', error: 'failed', idle: 'queued' };
  var HOLD_AT = 0.9;

  function svg(size, sw, body) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  var ICONS = {
    terminal: function (s) { return svg(s, 1.9, '<path d="m5 8.5 4.5 3.5L5 15.5"/><path d="M11.5 15.5h4"/>'); },
    file: function (s) { return svg(s, 1.9, '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/>'); },
    search: function (s) { return svg(s, 1.9, '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/>'); },
    edit: function (s) { return svg(s, 1.9, '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 7.5l3 3"/>'); },
    check: function (s) { return svg(s, 2.3, '<path d="M20 6.5 9.5 17 4.5 12"/>'); },
    retry: function (s) { return svg(s, 2.1, '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v4.5h-4.5"/>'); }
  };

  function glyphHTML(icon, size) {
    return '<span class="v9-cc-glyph" data-glyph="tool">' + (ICONS[icon] || ICONS.terminal)(size) + '</span>' +
      '<span class="v9-cc-glyph" data-glyph="check">' + ICONS.check(size) + '</span>' +
      '<span class="v9-cc-glyph" data-glyph="retry">' + ICONS.retry(size) + '</span>';
  }

  function chipHTML(o) {
    var size = o.size || 36;
    var font = Math.max(11, Math.round(size * 0.375));
    var style = '--cc-size:' + size + 'px;--cc-font:' + font + 'px;--cc-pad:' + Math.round(size * 0.36) + 'px;--cc-gap:' + Math.round(font * 0.55) + 'px;--cc-expected:' + (o.expectedMs || 2400) + 'ms';
    return '<span class="v9-cc"' + (o.attr ? ' ' + o.attr : '') + ' role="status" data-status="' + (o.status || 'running') + '" style="' + style + '">' +
      '<span class="v9-cc-fill" data-cc-fill aria-hidden="true"></span>' +
      '<span class="v9-cc-slot" aria-hidden="true">' + glyphHTML(o.icon || 'terminal', font + 1) + '</span>' +
      '<span class="v9-cc-name" aria-hidden="true">' + o.name + '</span>' +
      '<span class="v9-cc-arg" aria-hidden="true">' + o.argument + '</span>' +
      '<span class="v9-cc-timer" data-cc-timer aria-hidden="true">' + (o.timer || '0 ms') + '</span>' +
      '<button type="button" class="v9-cc-retry" data-cc-retry aria-label="Retry ' + o.name + ' ' + o.argument + '"></button>' +
      '<span class="v9-cc-sr" data-cc-sr></span>' +
    '</span>';
  }

  function staticChip(o) {
    var size = 32, font = Math.round(size * 0.375);
    var isRunning = o.status === 'running', isDone = o.status === 'done', isError = o.status === 'error';
    var cur = isDone ? 'check' : isError ? 'retry' : 'tool';
    var fill = isDone ? 'scaleX(1)' : isRunning ? 'scaleX(' + (o.fill || 0.45) + ')' : 'scaleX(0)';
    var glyphs = ['tool', 'check', 'retry'].map(function (g) {
      var html = g === 'tool' ? (ICONS[o.icon] || ICONS.terminal)(font + 1) : g === 'check' ? ICONS.check(font + 1) : ICONS.retry(font + 1);
      return '<span class="v9-cc-glyph" data-glyph="' + g + '"' + (g === cur ? ' data-state="in"' : '') + '>' + html + '</span>';
    }).join('');
    var style = '--cc-size:' + size + 'px;--cc-font:' + font + 'px;--cc-pad:12px;--cc-gap:7px;';
    if (isRunning) style += '--cc-expected:0ms;';
    return '<span class="v9-cc" data-status="' + o.status + '" aria-hidden="true" style="' + style + '">' +
      '<span class="v9-cc-fill" style="transform:' + fill + '" aria-hidden="true"></span>' +
      '<span class="v9-cc-slot">' + glyphs + '</span>' +
      '<span class="v9-cc-name">' + o.name + '</span>' +
      '<span class="v9-cc-arg">' + o.argument + '</span>' +
      '<span class="v9-cc-timer">' + o.timer + '</span>' +
    '</span>';
  }

  function fmt(ms) { return ms < 10000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s'; }

  function makeChip(el, cfg) {
    var V = window.V09;
    var fill = el.querySelector('[data-cc-fill]');
    var timerEl = el.querySelector('[data-cc-timer]');
    var srEl = el.querySelector('[data-cc-sr]');
    var glyphEls = {};
    Array.prototype.forEach.call(el.querySelectorAll('[data-glyph]'), function (g) { glyphEls[g.getAttribute('data-glyph')] = g; });
    var status = cfg.status || 'running';
    var roll = { cur: glyphOf(status), prev: null };
    var fraction = 0, clockMs = 0, interval = 0, startedAt = 0, shakeAnim = null, alive = true, mounted = false;

    function glyphOf(s) { return s === 'done' ? 'check' : s === 'error' ? 'retry' : 'tool'; }
    function setFraction(f, instant) {
      fraction = f;
      if (instant) fill.style.transition = 'none';
      fill.style.transform = 'scaleX(' + f + ')';
      if (instant) {
        void fill.getBoundingClientRect();
        fill.style.transition = '';
      }
    }
    function paintGlyphs() {
      Object.keys(glyphEls).forEach(function (k) {
        if (k === roll.cur) glyphEls[k].setAttribute('data-state', 'in');
        else if (k === roll.prev) glyphEls[k].setAttribute('data-state', 'out');
        else glyphEls[k].removeAttribute('data-state');
      });
    }
    function write(ms) {
      clockMs = ms;
      if (timerEl) timerEl.textContent = fmt(ms);
    }

    function set(next, animate) {
      var prevStatus = status;
      status = next;
      el.setAttribute('data-status', next);
      if (next === 'running') el.setAttribute('aria-busy', 'true'); else el.removeAttribute('aria-busy');
      var g = glyphOf(next);
      if (g !== roll.cur) roll = { cur: g, prev: roll.cur };
      paintGlyphs();
      if (next === 'running') {
        if (shakeAnim) { try { shakeAnim.cancel(); } catch (err) {} shakeAnim = null; }
        setFraction(0, true);
        if (animate) setFraction(HOLD_AT, false);
      } else if (next === 'done') {
        setFraction(1, !animate);
      } else if (next === 'error') {
        var live = fraction;
        try { live = new DOMMatrix(getComputedStyle(fill).transform).a; } catch (err) {}
        if (!isFinite(live)) live = fraction;
        setFraction(Math.min(1, Math.max(0, live)), true);
        if (animate && cfg.shake && !V.reduced() && el.animate) {
          var kf = SHAKE.map(function (k) {
            return { transform: 'translateX(' + (k * cfg.shake) + 'px)', easing: 'cubic-bezier(0.77, 0, 0.175, 1)' };
          });
          try { shakeAnim = el.animate(kf, { duration: 450, composite: 'add' }); } catch (err2) { shakeAnim = null; }
        }
      } else {
        setFraction(0, true);
      }

      if (interval) { clearInterval(interval); interval = 0; }
      if (prevStatus === 'running' && startedAt) {
        write(performance.now() - startedAt);
        startedAt = 0;
      }
      if (next === 'running') {
        startedAt = performance.now();
        write(0);
        interval = setInterval(function () {
          if (!alive) return;
          write(performance.now() - startedAt);
        }, V.reduced() ? 200 : 50);
      } else if (next === 'idle' || !clockMs) {
        if (timerEl) timerEl.textContent = '\u2014';
      } else {
        write(clockMs);
      }

      var ms = clockMs ? Math.round(clockMs) : 0;
      var when = next === 'done' && ms ? ' in ' + ms + ' ms' : next === 'error' && ms ? ' after ' + ms + ' ms' : '';
      if (srEl) srEl.textContent = cfg.name + ' ' + cfg.argument + ', ' + WORDS[next] + when;
      if (mounted && cfg.onChange) cfg.onChange(next, clockMs);
    }

    set(status, false);
    void el.offsetWidth;
    mounted = true;
    el.setAttribute('data-mounted', '');

    var retry = el.querySelector('[data-cc-retry]');
    retry.addEventListener('pointerdown', function (e) {
      if (status !== 'error') return;
      try { retry.setPointerCapture(e.pointerId); } catch (err) {}
      el.setAttribute('data-pressed', '');
    });
    function unpress() { el.removeAttribute('data-pressed'); }
    retry.addEventListener('pointerup', unpress);
    retry.addEventListener('pointercancel', unpress);
    retry.addEventListener('click', function () {
      if (status === 'error' && cfg.onRetry) cfg.onRetry();
    });

    return {
      el: el,
      set: set,
      status: function () { return status; },
      destroy: function () {
        alive = false;
        if (interval) clearInterval(interval);
        if (shakeAnim) { try { shakeAnim.cancel(); } catch (err) {} }
      }
    };
  }

  window.V04_DEMOS.call_chip = {
    html: function () {
      var hero = chipHTML({ icon: 'terminal', name: 'bash', argument: 'npm test', status: 'idle', expectedMs: 2400, timer: '\u2014', attr: 'data-cc-hero' });
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene">' +
            '<div class="v9-cc-card">' +
              '<div class="v9-cc-head"><b>TOOL CALLS</b><span>live chip &middot; click to retry on failure</span></div>' +
              '<div class="v9-cc-line" data-cc-line>' + hero + '</div>' +
              '<div class="v9-cc-sub">Specimens</div>' +
              '<div class="v9-cc-row">' +
                staticChip({ status: 'done', icon: 'file', name: 'read', argument: 'README.md', timer: '240 ms' }) +
                staticChip({ status: 'running', icon: 'search', name: 'grep', argument: 'TODO src/', timer: '1.2 s', fill: 0.45 }) +
                staticChip({ status: 'idle', icon: 'edit', name: 'edit', argument: 'CHANGELOG.md', timer: '\u2014' }) +
              '</div>' +
              '<div class="v9-cc-log"><b>bash</b> npm test &middot; <span data-cc-log>queued</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Call chip controls">' +
            '<span class="v9-dock-label">Call chip</span>' +
            '<button type="button" data-act="run">Run</button>' +
            '<button type="button" data-act="fail">Fail</button>' +
            '<button type="button" data-act="idle">Queue</button>' +
          '</div>' +
          '<p class="v9-hint">Press <b>Run</b> and the fill sweeps to 90% over the expected 2.4 s, then snaps to a green wash and a check. <b>Fail</b> shakes the chip and turns it into a retry button &mdash; click it to try again.</p>' +
          '<p class="v9-readout" data-out>call_chip &middot; queued</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var heroEl = root.querySelector('[data-cc-hero]');
      var logEl = root.querySelector('[data-cc-log]');
      var runBtn = root.querySelector('[data-act="run"]');
      var failBtn = root.querySelector('[data-act="fail"]');
      var idleBtn = root.querySelector('[data-act="idle"]');
      var EXPECTED = 2400;
      var alive = true, autoTimer = 0, autoKind = '';

      function clearAuto() {
        if (autoTimer) { clearTimeout(autoTimer); autoTimer = 0; }
        autoKind = '';
      }
      function onChange(status, ms) {
        if (logEl) {
          var word = WORDS[status];
          var when = status === 'done' && ms ? ' in ' + fmt(ms) : status === 'error' && ms ? ' after ' + fmt(ms) : '';
          logEl.textContent = word + when;
        }
        if (out) out('call_chip \u2192 ' + status + (ms && status !== 'running' ? ' ' + fmt(ms) : ''));
      }
      var chip = makeChip(heroEl, {
        name: 'bash', argument: 'npm test', icon: 'terminal', expectedMs: EXPECTED, shake: 6, status: 'idle',
        onChange: onChange,
        onRetry: function () { startRun(); }
      });

      function startRun() {
        clearAuto();
        chip.set('running', true);
        autoKind = 'run';
        autoTimer = setTimeout(function () {
          autoTimer = 0;
          if (alive && chip.status() === 'running') chip.set('done', true);
        }, EXPECTED);
      }
      function startFail() {
        clearAuto();
        chip.set('running', true);
        autoKind = 'fail';
        autoTimer = setTimeout(function () {
          autoTimer = 0;
          if (alive && chip.status() === 'running') chip.set('error', true);
        }, 1100);
      }
      function startIdle() {
        clearAuto();
        chip.set('idle', true);
      }
      runBtn.addEventListener('click', startRun);
      failBtn.addEventListener('click', startFail);
      idleBtn.addEventListener('click', startIdle);

      return function cleanup() {
        alive = false;
        clearAuto();
        chip.destroy();
      };
    }
  };
})();
