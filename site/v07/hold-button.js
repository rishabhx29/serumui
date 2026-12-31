/* SerumUI — Hold Button (ported from React Bits HoldButton, MIT).
   Press-and-hold pointer + keyboard (Space/Enter) confirmation button with
   a rising liquid fill wave, snap-back ease-out on early release, pulse ring,
   confirmed state, and Reset control. Zero external dependencies. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var STYLE_ID = 'v7-hb-styles';
  var TAP_MS = 250;
  var HIT_PAD = 10;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = [
      '.v7-hb-stage { gap: 20px; min-height: 290px; }',
      '.v7-hb-btn {',
      '  position: relative; display: inline-grid; place-items: center; isolation: isolate;',
      '  min-width: 236px; height: 54px; padding: 0 28px; border-radius: 14px;',
      '  border: 1px solid color-mix(in srgb, var(--border) 88%, var(--text) 12%);',
      '  background: var(--surface); color: var(--text);',
      '  font: 600 15px/1 var(--font); letter-spacing: -0.015em;',
      '  cursor: pointer; outline: none; overflow: visible;',
      '  user-select: none; -webkit-user-select: none; touch-action: manipulation;',
      '  box-shadow: 0 4px 12px -6px color-mix(in srgb, var(--bg) 80%, #000);',
      '  transition: transform 160ms cubic-bezier(.23,1,.32,1), border-color 180ms ease, box-shadow 220ms ease;',
      '}',
      '.v7-hb-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--accent) 55%, var(--border)); }',
      '.v7-hb-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 60%, transparent); outline-offset: 3px; }',
      '.v7-hb-btn[data-phase="holding"] { transform: scale(0.97); border-color: var(--accent); box-shadow: 0 8px 26px -8px color-mix(in srgb, var(--accent) 48%, transparent); }',
      '.v7-hb-btn[data-phase="done"] { border-color: var(--ok); box-shadow: 0 8px 26px -8px color-mix(in srgb, var(--ok) 45%, transparent); }',
      '.v7-hb-pulse {',
      '  position: absolute; inset: -1px; border-radius: 14px; pointer-events: none; opacity: 0;',
      '}',
      '.v7-hb-btn[data-phase="done"] .v7-hb-pulse { animation: v7HbPulse 620ms cubic-bezier(.23,1,.32,1) forwards; }',
      '@keyframes v7HbPulse {',
      '  from { opacity: 1; box-shadow: 0 0 0 0 color-mix(in srgb, var(--ok) 55%, transparent); }',
      '  to { opacity: 0; box-shadow: 0 0 0 18px color-mix(in srgb, var(--ok) 0%, transparent); }',
      '}',
      '.v7-hb-clip {',
      '  position: absolute; inset: 0; border-radius: 13px; overflow: hidden; pointer-events: none; z-index: 1;',
      '}',
      '.v7-hb-canvas { display: block; width: 100%; height: 100%; }',
      '.v7-hb-label {',
      '  position: relative; z-index: 2; display: inline-flex; align-items: center; gap: 9px;',
      '  white-space: nowrap; pointer-events: none;',
      '}',
      '.v7-hb-label--fill {',
      '  position: absolute; inset: 0; display: grid; place-items: center; z-index: 3;',
      '  color: var(--bg); clip-path: inset(100% 0 0 0);',
      '}',
      '.v7-hb-label--fill > span { display: inline-flex; align-items: center; gap: 9px; white-space: nowrap; }',
      '.v7-hb-meter-wrap { width: min(100%, 260px); display: flex; flex-direction: column; gap: 7px; }',
      '.v7-hb-meter { height: 4px; border-radius: 999px; background: color-mix(in srgb, var(--border) 60%, transparent); overflow: hidden; }',
      '.v7-hb-meter-fill { height: 100%; width: 0%; border-radius: inherit; background: var(--accent); transition: background-color 180ms ease; }',
      '.v7-hb-meter-fill.done { background: var(--ok); }',
      '.v7-hb-stats { display: flex; justify-content: space-between; font: 500 10px/1 var(--mono); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }',
      '.v7-hb-kbd {',
      '  display: inline-block; padding: 2px 6px; border-radius: 4px;',
      '  border: 1px solid var(--border); background: var(--surface);',
      '  font: 500 10px/1.2 var(--mono); color: var(--text);',
      '}'
    ].join('\n');
    document.head.appendChild(el);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function parseColor(val, fallback) {
    var s = String(val || '').trim();
    var hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (hex) {
      var full = hex[1].length === 3 ? hex[1].replace(/./g, function (c) { return c + c; }) : hex[1];
      return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
    }
    var rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
    if (rgb) return [Math.round(+rgb[1]), Math.round(+rgb[2]), Math.round(+rgb[3])];
    return fallback;
  }

  function luma(rgb) { return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255; }

  function inkFor(bgRgb, lightBg, darkBg) {
    return luma(bgRgb) > 0.54 ? darkBg : lightBg;
  }

  var ICON_HOLD = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 8v4l3 2"/></svg>';
  var ICON_DONE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var DURATIONS = [1200, 1800, 2600];

  window.V04_DEMOS.hold_button = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage v7-hb-stage">' +
          '<button type="button" class="v7-hb-btn" id="v7HbBtn" data-phase="idle" aria-live="polite">' +
            '<span class="v7-hb-pulse" aria-hidden="true"></span>' +
            '<span class="v7-hb-clip" aria-hidden="true"><canvas class="v7-hb-canvas" id="v7HbCanvas"></canvas></span>' +
            '<span class="v7-hb-label" id="v7HbBase">' + ICON_HOLD + '<span>Hold to confirm</span></span>' +
            '<span class="v7-hb-label--fill" id="v7HbFill" aria-hidden="true"><span>' + ICON_HOLD + '<span>Hold to confirm</span></span></span>' +
          '</button>' +
          '<div class="v7-hb-meter-wrap">' +
            '<div class="v7-hb-meter"><div class="v7-hb-meter-fill" id="v7HbMeter"></div></div>' +
            '<div class="v7-hb-stats">' +
              '<span id="v7HbPct">Fill: 0%</span>' +
              '<span id="v7HbCounts">Confirmed: 0 · Taps: 0</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Press and hold with pointer, or focus &amp; hold <span class="v7-hb-kbd">Space</span> / <span class="v7-hb-kbd">Enter</span></div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">HOLD BUTTON</span>' +
          '<span class="v7-grow"></span>' +
          '<button class="v7-btn" id="v7HbDir" type="button">Wave: Up</button>' +
          '<button class="v7-btn" id="v7HbDur" type="button">Hold: 1.8s</button>' +
          '<button class="v7-btn" id="v7HbAuto" type="button">Auto-reset: Off</button>' +
          '<button class="v7-btn on" id="v7HbReset" type="button">Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>idle · hold 1.8s to fill wave and confirm</div>' +
      '</div>';
    },
    mount: function (root, out) {
      ensureStyles();
      var btn = root.querySelector('#v7HbBtn');
      var canvas = root.querySelector('#v7HbCanvas');
      var baseEl = root.querySelector('#v7HbBase');
      var fillEl = root.querySelector('#v7HbFill');
      var meterEl = root.querySelector('#v7HbMeter');
      var pctEl = root.querySelector('#v7HbPct');
      var countsEl = root.querySelector('#v7HbCounts');
      var dirBtn = root.querySelector('#v7HbDir');
      var durBtn = root.querySelector('#v7HbDur');
      var autoBtn = root.querySelector('#v7HbAuto');
      var resetBtn = root.querySelector('#v7HbReset');
      if (!btn || !canvas) return null;
      var ctx = canvas.getContext('2d');
      if (!ctx) return null;

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var direction = 'up';
      var durIdx = 1;
      var autoReset = false;
      var phase = 'idle';
      var inputKind = null;
      var pointerId = null;
      var startRect = null;
      var holdStart = 0;
      var confirmedCount = 0;
      var tapCount = 0;
      var releaseTime = 240;

      var p = 0;
      var fromP = 0;
      var toP = 0;
      var animStart = 0;
      var animDur = 0;
      var wavePhase = 0;
      var lastTs = performance.now();
      var raf = 0;
      var resetTimer = 0;
      var size = { w: 236, h: 54, dpr: 1 };

      function syncSize() {
        var w = Math.max(120, Math.round(btn.offsetWidth));
        var h = Math.max(36, Math.round(btn.offsetHeight));
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        size = { w: w, h: h, dpr: dpr };
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      function setLabel(isDone) {
        var html = isDone ? (ICON_DONE + '<span>Confirmed</span>') : (ICON_HOLD + '<span>Hold to confirm</span>');
        baseEl.innerHTML = html;
        fillEl.innerHTML = '<span>' + html + '</span>';
      }

      function updateStats() {
        var pct = Math.round(clamp(p, 0, 1) * 100);
        meterEl.style.width = pct + '%';
        meterEl.classList.toggle('done', phase === 'done');
        pctEl.textContent = 'Fill: ' + pct + '%';
        countsEl.textContent = 'Confirmed: ' + confirmedCount + ' · Taps: ' + tapCount;
      }

      function drawWave() {
        var cs = getComputedStyle(root);
        var accentStr = cs.getPropertyValue('--accent').trim() || '#e8605b';
        var okStr = cs.getPropertyValue('--ok').trim() || '#7ccd8e';
        var bgStr = cs.getPropertyValue('--bg').trim() || '#080b0f';
        var textStr = cs.getPropertyValue('--text').trim() || '#dee2e7';
        var fillStr = phase === 'done' ? okStr : accentStr;
        var fillRgb = parseColor(fillStr, [232, 96, 91]);
        var contrastInk = inkFor(fillRgb, textStr, bgStr);
        if (luma(fillRgb) <= 0.54 && luma(parseColor(textStr, [222, 226, 231])) < 0.6) {
          contrastInk = '#ffffff';
        }
        fillEl.style.color = contrastInk;

        var w = size.w;
        var h = size.h;
        ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        if (p <= 0.002) {
          fillEl.style.clipPath = 'inset(100% 0 0 0)';
          return;
        }

        var amp = (reduced || phase === 'done' || p >= 0.995) ? 0 : (5.5 * Math.sin(Math.min(1, p) * Math.PI * 0.95));
        var segs = 28;

        if (direction === 'up') {
          var baseY = h * (1 - p);
          // Back translucent crest wave
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (var i = 0; i <= segs; i++) {
            var u = i / segs;
            var yBack = baseY + Math.sin(u * Math.PI * 2.2 - wavePhase * 1.15 + 1.4) * (amp * 0.85) - amp * 0.25;
            ctx.lineTo(u * w, clamp(yBack, 0, h));
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = fillStr;
          ctx.fill();

          // Front primary wave body + polygon clip for dual-color text
          var poly = [];
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (var j = 0; j <= segs; j++) {
            var u2 = j / segs;
            var yFront = clamp(baseY + Math.sin(u2 * Math.PI * 2 + wavePhase) * amp, 0, h);
            ctx.lineTo(u2 * w, yFront);
            poly.push((u2 * 100).toFixed(2) + '% ' + ((yFront / h) * 100).toFixed(2) + '%');
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.globalAlpha = 1;
          ctx.fillStyle = fillStr;
          ctx.fill();

          if (amp > 0.35) {
            ctx.beginPath();
            for (var k = 0; k <= segs; k++) {
              var u3 = k / segs;
              var yLine = clamp(baseY + Math.sin(u3 * Math.PI * 2 + wavePhase) * amp, 0, h);
              if (k === 0) ctx.moveTo(u3 * w, yLine);
              else ctx.lineTo(u3 * w, yLine);
            }
            ctx.strokeStyle = 'rgba(255,255,255,0.48)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          poly.push('100% 100%', '0% 100%');
          fillEl.style.clipPath = 'polygon(' + poly.join(',') + ')';
        } else {
          var baseX = w * p;
          // Back wave
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (var a = 0; a <= segs; a++) {
            var v = a / segs;
            var xBack = clamp(baseX + Math.sin(v * Math.PI * 2.1 - wavePhase * 1.15 + 1.2) * (amp * 0.9) + amp * 0.25, 0, w);
            ctx.lineTo(xBack, v * h);
          }
          ctx.lineTo(0, h);
          ctx.closePath();
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = fillStr;
          ctx.fill();

          // Front wave
          var polyR = ['0% 0%'];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (var b = 0; b <= segs; b++) {
            var v2 = b / segs;
            var xFront = clamp(baseX + Math.sin(v2 * Math.PI * 2 + wavePhase) * amp, 0, w);
            ctx.lineTo(xFront, v2 * h);
            polyR.push(((xFront / w) * 100).toFixed(2) + '% ' + (v2 * 100).toFixed(2) + '%');
          }
          ctx.lineTo(0, h);
          ctx.closePath();
          ctx.globalAlpha = 1;
          ctx.fillStyle = fillStr;
          ctx.fill();

          if (amp > 0.35) {
            ctx.beginPath();
            for (var c = 0; c <= segs; c++) {
              var v3 = c / segs;
              var xLine = clamp(baseX + Math.sin(v3 * Math.PI * 2 + wavePhase) * amp, 0, w);
              if (c === 0) ctx.moveTo(xLine, v3 * h);
              else ctx.lineTo(xLine, v3 * h);
            }
            ctx.strokeStyle = 'rgba(255,255,255,0.48)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          polyR.push('0% 100%');
          fillEl.style.clipPath = 'polygon(' + polyR.join(',') + ')';
        }
      }

      function stopRaf() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      }

      function step(now) {
        raf = 0;
        var dt = clamp((now - lastTs) / 1000 || 0, 0, 0.05);
        lastTs = now;
        wavePhase += dt * (phase === 'holding' ? 6.4 : 3.2);

        var t = animDur > 0 ? Math.min(1, (now - animStart) / animDur) : 1;
        var eased = toP === 1 ? t : easeOutCubic(t);
        p = fromP + (toP - fromP) * eased;

        drawWave();
        updateStats();

        if (t < 1) {
          raf = requestAnimationFrame(step);
          return;
        }
        if (toP === 1 && phase === 'holding') {
          complete();
        }
      }

      function drive(target, duration) {
        stopRaf();
        fromP = p;
        toP = target;
        animStart = performance.now();
        animDur = duration;
        lastTs = animStart;
        raf = requestAnimationFrame(step);
      }

      function setPhase(next) {
        phase = next;
        btn.setAttribute('data-phase', next);
      }

      function complete() {
        if (phase !== 'holding') return;
        clearTimeout(resetTimer);
        confirmedCount += 1;
        p = 1;
        setPhase('done');
        setLabel(true);
        drawWave();
        updateStats();
        if (out) out('confirmed! · press Reset or enable Auto-reset');
        if (autoReset) {
          resetTimer = setTimeout(function () { doReset(true); }, 1400);
        }
      }

      function doReset(silent) {
        clearTimeout(resetTimer);
        pointerId = null;
        inputKind = null;
        setPhase('idle');
        setLabel(false);
        drive(0, releaseTime);
        if (!silent && out) out('reset · hold ' + (DURATIONS[durIdx] / 1000).toFixed(1) + 's to confirm');
      }

      function begin(kind) {
        if (phase !== 'idle') return false;
        clearTimeout(resetTimer);
        inputKind = kind;
        holdStart = performance.now();
        startRect = btn.getBoundingClientRect();
        setPhase('holding');
        drive(1, DURATIONS[durIdx] * (1 - p));
        if (out) out('holding (' + kind + ') · keep pressing to confirm');
        return true;
      }

      function release(drifted) {
        if (phase !== 'holding') return;
        var held = performance.now() - holdStart;
        pointerId = null;
        inputKind = null;
        setPhase('idle');
        drive(0, releaseTime);
        if (!drifted && held < TAP_MS) {
          tapCount += 1;
          updateStats();
          if (out) out('short tap (' + Math.round(held) + 'ms) — keep holding for ' + (DURATIONS[durIdx] / 1000).toFixed(1) + 's');
        } else {
          if (out) out('released early at ' + Math.round(p * 100) + '% · snapped back');
        }
      }

      function onPointerDown(e) {
        if (e.button !== 0 || !e.isPrimary || pointerId !== null) return;
        if (phase === 'done') return;
        btn.focus({ preventScroll: true });
        if (!begin('pointer')) return;
        pointerId = e.pointerId;
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      }

      function endPointer(e, drifted) {
        if (e.pointerId !== pointerId) return;
        pointerId = null;
        try {
          if (btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId);
        } catch (_) {}
        release(drifted);
      }

      function onPointerMove(e) {
        if (e.pointerId !== pointerId || !startRect) return;
        var outOfBounds = e.clientX < startRect.left - HIT_PAD || e.clientX > startRect.right + HIT_PAD ||
                          e.clientY < startRect.top - HIT_PAD || e.clientY > startRect.bottom + HIT_PAD;
        if (outOfBounds) endPointer(e, true);
      }

      function onPointerUp(e) { endPointer(e, false); }
      function onPointerCancel(e) { endPointer(e, true); }
      function onPointerLeave(e) { if (e.pointerType !== 'touch') endPointer(e, true); }

      function onKeyDown(e) {
        if (e.key === 'Escape') {
          release(true);
          return;
        }
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (!e.repeat && phase === 'idle') begin('keyboard');
        }
      }

      function onKeyUp(e) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (inputKind === 'keyboard') release(false);
        }
      }

      function onBlur() { release(true); }
      function onVis() { if (document.hidden) release(true); }

      function onDir() {
        direction = direction === 'up' ? 'right' : 'up';
        dirBtn.textContent = 'Wave: ' + (direction === 'up' ? 'Up' : 'Right');
        dirBtn.classList.toggle('on', direction === 'right');
        drawWave();
        if (out) out('wave direction set to ' + direction);
      }

      function onDur() {
        durIdx = (durIdx + 1) % DURATIONS.length;
        durBtn.textContent = 'Hold: ' + (DURATIONS[durIdx] / 1000).toFixed(1) + 's';
        if (out) out('hold duration set to ' + (DURATIONS[durIdx] / 1000).toFixed(1) + 's');
      }

      function onAuto() {
        autoReset = !autoReset;
        autoBtn.textContent = 'Auto-reset: ' + (autoReset ? 'On' : 'Off');
        autoBtn.classList.toggle('on', autoReset);
        if (out) out('auto-reset ' + (autoReset ? 'enabled (1.4s after confirm)' : 'disabled'));
      }

      function onResetClick() { doReset(false); }

      var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function () { syncSize(); drawWave(); }) : null;
      if (ro) ro.observe(btn);

      btn.addEventListener('pointerdown', onPointerDown);
      btn.addEventListener('pointermove', onPointerMove);
      btn.addEventListener('pointerup', onPointerUp);
      btn.addEventListener('pointercancel', onPointerCancel);
      btn.addEventListener('lostpointercapture', onPointerCancel);
      btn.addEventListener('pointerleave', onPointerLeave);
      btn.addEventListener('keydown', onKeyDown);
      btn.addEventListener('keyup', onKeyUp);
      btn.addEventListener('blur', onBlur);
      document.addEventListener('visibilitychange', onVis);
      dirBtn.addEventListener('click', onDir);
      durBtn.addEventListener('click', onDur);
      autoBtn.addEventListener('click', onAuto);
      resetBtn.addEventListener('click', onResetClick);

      syncSize();
      drawWave();
      updateStats();

      return function () {
        stopRaf();
        clearTimeout(resetTimer);
        if (ro) ro.disconnect();
        btn.removeEventListener('pointerdown', onPointerDown);
        btn.removeEventListener('pointermove', onPointerMove);
        btn.removeEventListener('pointerup', onPointerUp);
        btn.removeEventListener('pointercancel', onPointerCancel);
        btn.removeEventListener('lostpointercapture', onPointerCancel);
        btn.removeEventListener('pointerleave', onPointerLeave);
        btn.removeEventListener('keydown', onKeyDown);
        btn.removeEventListener('keyup', onKeyUp);
        btn.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        dirBtn.removeEventListener('click', onDir);
        durBtn.removeEventListener('click', onDur);
        autoBtn.removeEventListener('click', onAuto);
        resetBtn.removeEventListener('click', onResetClick);
      };
    }
  };
})();
