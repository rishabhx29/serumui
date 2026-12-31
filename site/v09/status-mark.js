/* SerumUI — Round 09 demo: Status Mark
 * Ported from React Bits (StatusMark) via reactbits.dev (MIT).
 * A single glyph that expresses a task's state: a dashed idle ring, a spinning
 * indeterminate arc, a determinate progress arc, or a checked / crossed
 * completion mark with a strike-through on the struck label. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var CHECK = 'M7.5 12.25 10.5 15.25 16.75 8.75';
  var CROSS = 'M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5';
  var TEXT = { pending: 'Pending', running: 'In progress', done: 'Completed', failed: 'Failed', cancelled: 'Cancelled' };
  var IDLE_DASH = 0.3;
  var R = 9, C = 2 * Math.PI * R, P = C / 8;
  var MORPH = [0.77, 0, 0.175, 1];

  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function bezier(x1, y1, x2, y2) {
    function axis(t, a, b) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; }
    return function (x) {
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 16; i++) {
        t = (lo + hi) / 2;
        if (axis(t, x1, x2) < x) lo = t; else hi = t;
      }
      return axis(t, y1, y2);
    };
  }
  var easeMorph = bezier(MORPH[0], MORPH[1], MORPH[2], MORPH[3]);

  function ringDash(mode, arc) {
    var dash = IDLE_DASH * P + (arc * C - IDLE_DASH * P) * mode;
    var gap = (1 - IDLE_DASH) * P + ((1 - arc) * C - (1 - IDLE_DASH) * P) * mode;
    return [Math.max(0, dash), Math.max(0, gap)];
  }
  function markHTML(o) {
    var mode = (o.status === 'running' || o.status === 'done' || o.status === 'failed') ? 1 : 0;
    var arc = o.status === 'running' ? (o.progress == null ? 0.68 : clamp01(o.progress)) : 1;
    var d = ringDash(mode, arc);
    var size = o.size || 20;
    var label = o.label != null
      ? '<span class="v9-st-label"><span data-st-text>' + o.label + '</span><span class="v9-st-strike" aria-hidden="true"></span></span>'
      : '';
    return '<span class="v9-st"' + (o.attr || '') + ' data-size="' + (o.sizeKey || 'md') + '" data-status="' + o.status + '"' + (o.strike ? ' data-strike' : '') + ' role="' + (o.role || 'status') + '"' + (o.aria ? ' aria-label="' + o.aria + '"' : '') + '>' +
      '<svg class="v9-st-glyph" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' +
        '<circle class="v9-st-track" cx="12" cy="12" r="' + R + '" transform="rotate(-90 12 12)"/>' +
        '<circle class="v9-st-ring" data-st-ring cx="12" cy="12" r="' + R + '" transform="rotate(-90 12 12)"' + (d[0] <= 0.01 ? ' style="opacity:0"' : '') + ' stroke-dasharray="' + d[0].toFixed(2) + ' ' + d[1].toFixed(2) + '"/>' +
        '<path class="v9-st-check" d="' + CHECK + '" pathLength="1"/>' +
        '<path class="v9-st-cross" d="' + CROSS + '" pathLength="1"/>' +
      '</svg>' +
      (o.sr ? '<span class="v9-st-sr" data-st-sr></span>' : '') +
      label +
    '</span>';
  }

  function makeMark(el, cfg) {
    var ring = el.querySelector('[data-st-ring]');
    var textEl = el.querySelector('[data-st-text]');
    var srEl = el.querySelector('[data-st-sr]');
    var reduced = window.V09.reduced();
    var dashes = cfg.dashes || 8;
    var P = C / dashes;
    var arcLen = cfg.arcLength == null ? 0.68 : cfg.arcLength;
    var spinDur = (cfg.spinDuration || 1100) / 1000;
    var alive = true;

    var mode = 0, arc = 1, travel = 0;
    var modeFrom = 0, modeTo = 0, modeT = 1;
    var arcFrom = 1, arcTo = 1, arcT = 1;
    var travFrom = 0, travTo = 0, travT = 1;
    var spin = false, raf = 0, last = 0, gen = 0, determinate = false, indeterminate = false;
    var DUR = 0.3;

    function writeRing() {
      var dash = IDLE_DASH * P + (arc * C - IDLE_DASH * P) * mode;
      var gap = (1 - IDLE_DASH) * P + ((1 - arc) * C - (1 - IDLE_DASH) * P) * mode;
      ring.style.opacity = dash <= 0.01 ? '0' : '';
      ring.setAttribute('stroke-dasharray', Math.max(0, dash).toFixed(3) + ' ' + Math.max(0, gap).toFixed(3));
      ring.setAttribute('stroke-dashoffset', travel.toFixed(3));
    }
    function stopRaf() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function startRaf() {
      if (raf || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function frame(now) {
      raf = 0;
      if (!alive) return;
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      var busy = false;
      if (modeT < 1) {
        modeT = Math.min(1, modeT + dt / DUR);
        mode = modeFrom + (modeTo - modeFrom) * easeMorph(modeT);
        if (modeT < 1) busy = true;
      }
      if (arcT < 1) {
        arcT = Math.min(1, arcT + dt / DUR);
        arc = arcFrom + (arcTo - arcFrom) * window.V09.easeOutCubic(arcT);
        if (arcT < 1) busy = true;
      }
      if (travT < 1) {
        travT = Math.min(1, travT + dt / DUR);
        travel = travFrom + (travTo - travFrom) * window.V09.easeOutCubic(travT);
        if (travT >= 1) {
          busy = true;
          if (!spin) {
            travel = 0;
            travFrom = 0; travTo = 0; travT = 1;
          }
        } else busy = true;
      } else if (spin) {
        travel -= (dt * C) / spinDur;
        travel = ((travel % C) + C) % C;
        if (travel > C / 2) travel -= C;
        busy = true;
      }
      writeRing();
      if (busy) raf = requestAnimationFrame(frame);
    }

    function setStatus(status, progress, label, strike, instant) {
      determinate = status === 'running' && typeof progress === 'number' && isFinite(progress);
      indeterminate = status === 'running' && !determinate;
      var solid = status === 'running' || status === 'done' || status === 'failed';
      var targetArc = indeterminate ? clamp01(arcLen) : determinate ? clamp01(progress) : 1;
      el.setAttribute('data-status', status);
      if (strike) el.setAttribute('data-strike', ''); else el.removeAttribute('data-strike');
      if (indeterminate) el.setAttribute('data-indeterminate', ''); else el.removeAttribute('data-indeterminate');
      if (textEl && label != null) textEl.textContent = label;
      var spoken = TEXT[status] + (determinate ? ', ' + Math.round(clamp01(progress) * 100) + '%' : '');
      if (srEl) srEl.textContent = spoken + (label != null ? ':' : '');
      if (!label && cfg.aria !== false) el.setAttribute('aria-label', spoken);

      gen++;
      stopRaf();
      if (instant || reduced) {
        mode = modeFrom = modeTo = solid ? 1 : 0; modeT = 1;
        arc = arcFrom = arcTo = targetArc; arcT = 1;
        travel = travFrom = travTo = 0; travT = 1;
        spin = false;
        writeRing();
        return;
      }
      if (mode === 0) { arc = arcFrom = targetArc; arcT = 1; }
      modeFrom = mode; modeTo = solid ? 1 : 0; modeT = 0;
      arcFrom = arc; arcTo = targetArc; arcT = 0;
      if (indeterminate) {
        spin = true;
        travT = 1;
        startRaf();
        return;
      }
      spin = false;
      var unit = determinate ? C : P;
      travFrom = travel;
      travTo = Math.floor(travel / unit) * unit;
      travT = Math.abs(travTo - travFrom) < 0.01 ? 1 : 0;
      startRaf();
    }

    if (cfg.status) {
      setStatus(cfg.status, cfg.progress, cfg.label, cfg.strike !== false, true);
      if (indeterminate && !reduced) { spin = true; startRaf(); }
    }

    return {
      el: el,
      set: setStatus,
      destroy: function () { alive = false; stopRaf(); }
    };
  }

  var HERO_LABELS = {
    pending: 'Deploy queued',
    running: 'Deploying serum-ui@0.9.3',
    done: 'Deployed in 42s',
    failed: 'Deploy failed \u00b7 exit 1',
    cancelled: 'Deploy cancelled'
  };
  var CYCLE = ['pending', 'running', 'done', 'pending', 'running', 'failed', 'cancelled'];
  var STATUSES = ['pending', 'running', 'done', 'failed', 'cancelled'];

  window.V04_DEMOS.status_mark = {
    html: function () {
      var hero = markHTML({ status: 'pending', label: HERO_LABELS.pending, size: 28, sizeKey: 'lg', strike: true, attr: ' data-st-hero', sr: true });
      var specimens = [
        markHTML({ status: 'pending', label: 'Pending', size: 18, sizeKey: 'sm', role: 'img', aria: 'Pending' }),
        markHTML({ status: 'running', label: 'Running', size: 18, sizeKey: 'sm', role: 'img', aria: 'In progress' }),
        markHTML({ status: 'done', label: 'Complete', size: 18, sizeKey: 'sm', strike: true, role: 'img', aria: 'Completed' }),
        markHTML({ status: 'failed', label: 'Failed', size: 18, sizeKey: 'sm', role: 'img', aria: 'Failed' }),
        markHTML({ status: 'cancelled', label: 'Cancelled', size: 18, sizeKey: 'sm', role: 'img', aria: 'Cancelled' }),
        markHTML({ status: 'running', progress: 0.68, label: 'Uploading', size: 18, sizeKey: 'sm', role: 'img', aria: 'Uploading, 68%' })
      ].join('');
      var dockBtns = '';
      for (var i = 0; i < STATUSES.length; i++) {
        dockBtns += '<button type="button" data-st-set="' + STATUSES[i] + '"' + (STATUSES[i] === 'pending' ? ' class="on"' : '') + '>' + STATUSES[i].charAt(0).toUpperCase() + STATUSES[i].slice(1) + '</button>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene v9-st-scene">' +
            '<div class="v9-st-card">' +
              '<div class="v9-st-hero">' +
                '<div class="v9-st-hero-main">' +
                  '<span class="v9-st-hero-kicker">DEPLOY PIPELINE</span>' +
                  hero +
                '</div>' +
              '</div>' +
              '<div class="v9-st-sub">All states</div>' +
              '<div class="v9-st-specimen" data-st-specimen>' + specimens + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Status mark controls">' +
            '<span class="v9-dock-label">Status mark</span>' +
            dockBtns +
            '<button type="button" data-act="cycle">Play cycle</button>' +
            '<button type="button" data-act="strike" class="on">Strike: On</button>' +
          '</div>' +
          '<p class="v9-hint">Switch the deploy state above: the ring collapses into a spinning arc while running, then fills and draws a check or cross. Completed labels get a strike-through.</p>' +
          '<p class="v9-readout" data-out>status_mark &middot; pending</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var heroEl = root.querySelector('[data-st-hero]');
      var hero = makeMark(heroEl, { status: 'pending', label: HERO_LABELS.pending, strike: true, dashes: 8 });
      var specEls = Array.prototype.slice.call(root.querySelectorAll('[data-st-specimen] .v9-st'));
      var specMarks = specEls.map(function (el) {
        var status = el.getAttribute('data-status');
        var isProg = status === 'running' && el.querySelector('.v9-st-label') && /Uploading/.test(el.textContent);
        var m = makeMark(el, { status: status, progress: isProg ? 0.68 : undefined, dashes: 8, label: null });
        return m;
      });
      var setBtns = Array.prototype.slice.call(root.querySelectorAll('[data-st-set]'));
      var cycleBtn = root.querySelector('[data-act="cycle"]');
      var strikeBtn = root.querySelector('[data-act="strike"]');
      var alive = true;
      var status = 'pending', strike = true, cycleTimer = 0, cycleIdx = 0, playing = false;

      function setStatus(next) {
        status = next;
        hero.set(status, undefined, HERO_LABELS[status], strike, false);
        setBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-st-set') === status); });
        if (out) out('status_mark \u2192 ' + status);
      }
      setBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          stopCycle();
          setStatus(b.getAttribute('data-st-set'));
        });
      });

      function stopCycle() {
        if (cycleTimer) { clearInterval(cycleTimer); cycleTimer = 0; }
        playing = false;
        cycleBtn.textContent = 'Play cycle';
        cycleBtn.classList.remove('on');
      }
      function startCycle() {
        playing = true;
        cycleBtn.textContent = 'Pause cycle';
        cycleBtn.classList.add('on');
        cycleIdx = 0;
        setStatus(CYCLE[0]);
        cycleTimer = setInterval(function () {
          if (!alive) return;
          cycleIdx = (cycleIdx + 1) % CYCLE.length;
          setStatus(CYCLE[cycleIdx]);
        }, 1250);
      }
      cycleBtn.addEventListener('click', function () {
        if (playing) stopCycle(); else startCycle();
      });
      strikeBtn.addEventListener('click', function () {
        strike = !strike;
        strikeBtn.textContent = 'Strike: ' + (strike ? 'On' : 'Off');
        strikeBtn.classList.toggle('on', strike);
        hero.set(status, undefined, HERO_LABELS[status], strike, true);
        // refresh static "Complete" specimen strike too
        if (specMarks[2]) {
          if (strike) specEls[2].setAttribute('data-strike', ''); else specEls[2].removeAttribute('data-strike');
        }
        if (out) out('status_mark \u2192 strike ' + (strike ? 'on' : 'off'));
      });

      return function cleanup() {
        alive = false;
        stopCycle();
        hero.destroy();
        specMarks.forEach(function (m) { m.destroy(); });
      };
    }
  };
})();
