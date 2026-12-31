/* SerumUI — Round 09 demo: Sling Button
 * Ported from React Bits (SlingButton) via reactbits.dev (MIT).
 * Send button you pull back like a slingshot and release to fire. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var SIZE = 76;
  var STROKE = 3.6;
  var GAP = 4;
  var ARM_AT = 48;
  var MAX_PULL = 160;
  var FLIGHT = 66;
  var PARTICLES = 5;
  var SPREAD = 32;
  var DOT_MS = 300;
  var EASE_OUT = 'cubic-bezier(0.23,1,0.32,1)';
  var R = MAX_PULL;
  var ARM = Math.min(ARM_AT, 0.8 * R);
  var WELL_R = SIZE / 2 + GAP + STROKE;
  var PAD_R = SIZE / 2 - STROKE / 2;
  var ARC_R = WELL_R;
  var H = WELL_R + STROKE + 2;
  var DOT = Math.max(6, Math.round(SIZE / 7));

  var ICON_ARROW = '<svg viewBox="0 0 24 24" width="' + Math.round(SIZE * 0.4) + '" height="' + Math.round(SIZE * 0.4) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function slingHTML() {
    var dots = '';
    for (var i = 0; i < PARTICLES; i++) dots += '<span class="v9-sl-dot" aria-hidden="true"></span>';
    var guide = '';
    [1, 0.72, 0.46, 0.24].forEach(function (alpha, i) {
      guide += '<circle cx="' + (i * SIZE * 0.18).toFixed(2) + '" r="' + Math.max(1.3, SIZE * 0.035).toFixed(2) + '" opacity="' + alpha + '"/>';
    });
    return '<span class="v9-sl" data-sl>' +
      '<svg class="v9-sl-fx" viewBox="' + (-H) + ' ' + (-H) + ' ' + (2 * H) + ' ' + (2 * H) + '" aria-hidden="true">' +
        '<g class="v9-sl-guide">' + guide + '</g>' +
        '<g class="v9-sl-tension">' +
          '<path class="v9-sl-band"></path>' +
          '<path class="v9-sl-band v9-sl-band--hot"></path>' +
        '</g>' +
        '<circle class="v9-sl-well" r="' + WELL_R.toFixed(2) + '"></circle>' +
        '<circle class="v9-sl-arc" r="' + ARC_R.toFixed(2) + '" pathLength="1" stroke-dasharray="0 1"></circle>' +
      '</svg>' +
      '<span class="v9-sl-dots" aria-hidden="true">' + dots + '</span>' +
      '<span class="v9-sl-move">' +
        '<button type="button" class="v9-sl-pad" aria-label="Send — pull back and release, or press Enter">' +
          '<span class="v9-sl-face"><span class="v9-sl-icon">' + ICON_ARROW + '</span></span>' +
        '</button>' +
      '</span>' +
    '</span>';
  }

  window.V04_DEMOS.sling_button = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-sl-scene">' + slingHTML() + '</div>' +
          '<div class="v9-dock" role="group" aria-label="Sling button controls">' +
            '<span class="v9-dock-label">Sling</span>' +
            '<button type="button" data-act="auto">Auto-sling</button>' +
            '<button type="button" data-act="reset">Reset</button>' +
          '</div>' +
          '<p class="v9-hint">Grab the pad and pull it back past the arm point, then release to fire. A simple click sends straight up.</p>' +
          '<p class="v9-readout" data-sl-readout>pull 0% · idle</p>' +
          '<p class="v9-readout" data-out>sling_button · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var host = root.querySelector('[data-sl]');
      var fx = root.querySelector('.v9-sl-fx');
      var band = root.querySelector('.v9-sl-band');
      var hot = root.querySelector('.v9-sl-band--hot');
      var arc = root.querySelector('.v9-sl-arc');
      var guide = root.querySelector('.v9-sl-guide');
      var pad = root.querySelector('.v9-sl-pad');
      var move = root.querySelector('.v9-sl-move');
      var icon = root.querySelector('.v9-sl-icon');
      var dots = Array.prototype.slice.call(root.querySelectorAll('.v9-sl-dot'));
      var readout = root.querySelector('[data-sl-readout]');
      var autoBtn = root.querySelector('[data-act="auto"]');
      var resetBtn = root.querySelector('[data-act="reset"]');

      var px = 0, py = 0;
      var dir = { ux: 0, uy: -1 };
      var grip = null;
      var armed = false;
      var sentTimer = 0;
      var springRaf = 0;
      var autoRaf = 0;
      var flashTimer = 0;
      var destroyed = false;

      function updateReadout(power) {
        if (!readout) return;
        var pct = Math.round(clamp(power, 0, 1.5) * 100);
        var stateTxt = grip ? (armed ? 'armed' : 'pulling') : (host.hasAttribute('data-sent') ? 'sent' : 'idle');
        readout.textContent = 'pull ' + pct + '% · ' + stateTxt;
      }
      function paint() {
        var dist = Math.hypot(px, py);
        var proj = px * dir.ux + py * dir.uy;
        var p = clamp(proj / ARM, 0, 1);
        move.style.transform = 'translate(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px)';
        var d = '';
        if (dist > 0.5) {
          var a = Math.atan2(py, px);
          var b = Math.acos(clamp((WELL_R - PAD_R) / dist, -1, 1));
          [a + b, a - b].forEach(function (t) {
            var cx = Math.cos(t), cy = Math.sin(t);
            d += 'M' + (WELL_R * cx).toFixed(2) + ',' + (WELL_R * cy).toFixed(2) +
              'L' + (px + PAD_R * cx).toFixed(2) + ',' + (py + PAD_R * cy).toFixed(2);
          });
        }
        band.setAttribute('d', d);
        hot.setAttribute('d', d);
        hot.style.opacity = String(p);
        fx.style.opacity = String(clamp(proj / 6, 0, 1));
        arc.setAttribute('stroke-dasharray', p + ' ' + (1 - p));
        arc.setAttribute('stroke-dashoffset', String(p / 2));
        arc.style.opacity = p > 0.01 ? '1' : '0';
        var angle = Math.atan2(-dir.uy, -dir.ux) * 180 / Math.PI;
        guide.style.opacity = grip && !reduce ? String(p) : '0';
        guide.setAttribute('transform', 'rotate(' + angle + ') translate(' + (WELL_R + 9) + ') scale(' + (0.65 + p * 0.35) + ')');
        arc.setAttribute('transform', 'rotate(' + angle + ')');
        if (grip) {
          icon.style.transition = 'none';
          icon.style.transform = 'rotate(' + (angle + 90) * clamp(dist / 12, 0, 1) + 'deg)';
        }
        updateReadout(proj / ARM);
      }
      function relaxIcon() {
        icon.style.transition = reduce ? 'none' : 'transform 360ms cubic-bezier(0.23,1,0.32,1)';
        icon.style.transform = 'rotate(0deg)';
      }
      function launchDot(power) {
        if (reduce) return;
        var ux = dir.ux, uy = dir.uy;
        var base = Math.atan2(-uy, -ux);
        var cone = (SPREAD * Math.PI) / 180;
        var push = 0.85 + 0.35 * power;
        dots.forEach(function (dot, i) {
          var lead = i === 0;
          var angle = base + (lead ? 0 : (Math.random() + Math.random() - 1) * (cone / 2));
          var cx = Math.cos(angle), cy = Math.sin(angle);
          var reach = (lead ? FLIGHT : FLIGHT * (0.3 + Math.random())) * push;
          var drift = lead ? 0 : (Math.random() - 0.5) * FLIGHT * 0.4;
          var scale = lead ? 1 : 0.3 + Math.random() * 0.6;
          var shrink = lead ? 0.6 : scale * (0.2 + Math.random() * 0.4);
          var dur = lead ? DOT_MS : DOT_MS * (0.7 + Math.random());
          var delay = lead ? 0 : Math.random() * 70;
          var to = WELL_R + reach;
          if (!dot.animate) return;
          dot.animate([
            { transform: 'translate(' + (cx * WELL_R).toFixed(2) + 'px,' + (cy * WELL_R).toFixed(2) + 'px) scale(' + scale + ')' },
            { transform: 'translate(' + (cx * to - cy * drift).toFixed(2) + 'px,' + (cy * to + cx * drift).toFixed(2) + 'px) scale(' + shrink + ')' }
          ], { duration: dur, delay: delay, easing: EASE_OUT, fill: 'none' });
          dot.animate([
            { opacity: 1, offset: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 0, offset: 1 }
          ], { duration: dur, delay: delay, easing: 'linear', fill: 'none' });
        });
      }
      function flash() {
        clearTimeout(flashTimer);
        host.setAttribute('data-sent', '');
        flashTimer = setTimeout(function () { if (!destroyed) host.removeAttribute('data-sent'); }, 220);
      }
      function fire(power) {
        launchDot(power);
        flash();
        if (out) out('sling_button → sent (power ' + Math.round(clamp(power, 0, 1.5) * 100) + '%)');
      }
      function stopSpring() { if (springRaf) { cancelAnimationFrame(springRaf); springRaf = 0; } }

      function settle(vx0, vy0) {
        stopSpring();
        if (reduce) { px = 0; py = 0; dir = { ux: 0, uy: -1 }; paint(); return; }
        // Critically damped spring: x(t) = (x0 + (v0 + l*x0) t) e^(-l t)
        var x0 = px, y0 = py;
        var l = 11;
        var t0 = performance.now();
        var dur = 0.52;
        function step(now) {
          springRaf = 0;
          if (destroyed) return;
          var t = Math.min(dur, (now - t0) / 1000);
          var e = Math.exp(-l * t);
          px = (x0 + (vx0 + l * x0) * t) * e;
          py = (y0 + (vy0 + l * y0) * t) * e;
          paint();
          if (t < dur) springRaf = requestAnimationFrame(step);
          else { px = 0; py = 0; dir = { ux: 0, uy: -1 }; paint(); }
        }
        springRaf = requestAnimationFrame(step);
      }

      function onPointerDown(e) {
        if (e.button !== 0 || grip) return;
        stopSpring();
        if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; }
        var rect = host.getBoundingClientRect();
        var scale = rect.width / SIZE || 1;
        var dNow = Math.hypot(px, py);
        var raw = dNow > 0.5 ? (R * dNow) / Math.max(0.01, R - dNow) : 0;
        grip = {
          id: e.pointerId,
          startX: e.clientX, startY: e.clientY, scale: scale,
          moved: false, hist: [],
          rawX: dNow > 0.5 ? (raw * px) / dNow : 0,
          rawY: dNow > 0.5 ? (raw * py) / dNow : 0,
          slop: e.pointerType === 'touch' ? 8 : 4
        };
        try { pad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        host.setAttribute('data-held', '');
        pad.setAttribute('data-held', '');
        paint();
      }
      function onPointerMove(e) {
        if (!grip || grip.id !== e.pointerId) return;
        var dx = (e.clientX - grip.startX) / grip.scale;
        var dy = (e.clientY - grip.startY) / grip.scale;
        var rx = grip.rawX + dx, ry = grip.rawY + dy;
        if (!grip.moved && Math.hypot(dx, dy) > grip.slop) grip.moved = true;
        var raw = Math.hypot(rx, ry);
        if (raw < 0.01) {
          px = 0; py = 0; grip.hist = [];
          armed = false;
          host.removeAttribute('data-armed'); pad.removeAttribute('data-armed');
          paint();
          return;
        }
        var d = (R * raw) / (R + raw);
        var ux = rx / raw, uy = ry / raw;
        dir = { ux: ux, uy: uy };
        px = d * ux; py = d * uy;
        var t = performance.now();
        grip.hist.push({ x: px, y: py, t: t });
        while (grip.hist.length > 4 || (grip.hist.length > 1 && t - grip.hist[0].t > 80)) grip.hist.shift();
        var isArmed = d >= ARM;
        if (isArmed !== armed) {
          armed = isArmed;
          if (armed) { host.setAttribute('data-armed', ''); pad.setAttribute('data-armed', ''); }
          else { host.removeAttribute('data-armed'); pad.removeAttribute('data-armed'); }
        }
        paint();
      }
      function finishGrip(cancelled) {
        if (!grip) return null;
        var g = grip;
        grip = null;
        host.removeAttribute('data-held');
        pad.removeAttribute('data-held');
        guide.style.opacity = '0';
        var d = Math.hypot(px, py);
        var p = d / ARM;
        var wasArmed = armed;
        var ux = dir.ux, uy = dir.uy;
        armed = false;
        host.removeAttribute('data-armed'); pad.removeAttribute('data-armed');
        var vx = 0, vy = 0;
        if (!cancelled && g.hist.length > 1) {
          var a = g.hist[0], b = g.hist[g.hist.length - 1];
          var dt = b.t - a.t;
          if (dt > 0 && performance.now() - b.t < 60) {
            vx = ((b.x - a.x) / dt) * 1000;
            vy = ((b.y - a.y) / dt) * 1000;
          }
        }
        var fm = Math.hypot(vx, vy);
        if (fm > 3000) { vx *= 3000 / fm; vy *= 3000 / fm; }
        if (!g.moved) {
          relaxIcon();
          px = 0; py = 0; dir = { ux: 0, uy: -1 }; paint();
          if (!cancelled) {
            dir = { ux: 0, uy: 1 };
            fire(0);
            dir = { ux: 0, uy: -1 };
          }
          return { moved: false };
        }
        var fireNow = wasArmed && !cancelled;
        var launch = fireNow ? 2600 * Math.min(p, 1.5) : 1300 * Math.min(p, 1);
        var v0x = vx - ux * launch;
        var v0y = vy - uy * launch;
        var m = Math.hypot(v0x, v0y);
        if (m > 6000) { v0x *= 6000 / m; v0y *= 6000 / m; }
        if (!fireNow || reduce) relaxIcon();
        if (fireNow) fire(Math.min(p, 1.5));
        settle(v0x, v0y);
        return { moved: true, fired: fireNow };
      }
      function onPointerUp(e) {
        if (!grip || grip.id !== e.pointerId) return;
        try { pad.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        finishGrip(false);
      }
      function onPointerCancel(e) {
        if (!grip || grip.id !== e.pointerId) return;
        finishGrip(true);
      }
      function onLostCapture(e) {
        if (grip && grip.id === e.pointerId) finishGrip(true);
      }
      function onKeyDown(e) {
        if (e.key === 'Escape' && grip) { e.preventDefault(); finishGrip(true); }
      }
      function onClick(e) {
        if (e.detail !== 0 || grip) return; // keyboard activation only
        dir = { ux: 0, uy: 1 };
        fire(0);
        dir = { ux: 0, uy: -1 };
      }

      function runAuto() {
        if (grip) return;
        stopSpring();
        ringAuto(Math.min(ARM + 28, R * 0.6));
      }
      function ringAuto(target) {
        var t0 = performance.now();
        grip = { id: -1, moved: true, hist: [], slop: 0 };
        host.setAttribute('data-held', '');
        dir = { ux: 0, uy: 1 };
        function step(now) {
          if (destroyed) return;
          var t = Math.min(1, (now - t0) / 420);
          var e = 1 - Math.pow(1 - t, 3);
          px = 0; py = target * e;
          var isArmed = py >= ARM;
          if (isArmed !== armed) {
            armed = isArmed;
            if (armed) { host.setAttribute('data-armed', ''); pad.setAttribute('data-armed', ''); }
            else { host.removeAttribute('data-armed'); pad.removeAttribute('data-armed'); }
          }
          paint();
          if (t < 1) { autoRaf = requestAnimationFrame(step); return; }
          autoRaf = 0;
          // release upward from rest
          grip = null;
          host.removeAttribute('data-held');
          var p = Math.hypot(px, py) / ARM;
          armed = false;
          host.removeAttribute('data-armed'); pad.removeAttribute('data-armed');
          relaxIcon();
          fire(Math.min(p, 1.5));
          settle(0, -2600 * Math.min(p, 1.5));
        }
        autoRaf = requestAnimationFrame(step);
      }
      function onReset() {
        stopSpring();
        if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; }
        grip = null;
        armed = false;
        px = 0; py = 0; dir = { ux: 0, uy: -1 };
        host.removeAttribute('data-held'); host.removeAttribute('data-armed'); host.removeAttribute('data-sent');
        pad.removeAttribute('data-held'); pad.removeAttribute('data-armed');
        relaxIcon();
        paint();
        if (out) out('sling_button → reset');
      }

      pad.addEventListener('pointerdown', onPointerDown);
      pad.addEventListener('pointermove', onPointerMove);
      pad.addEventListener('pointerup', onPointerUp);
      pad.addEventListener('pointercancel', onPointerCancel);
      pad.addEventListener('lostpointercapture', onLostCapture);
      pad.addEventListener('keydown', onKeyDown);
      pad.addEventListener('click', onClick);
      autoBtn.addEventListener('click', runAuto);
      resetBtn.addEventListener('click', onReset);
      relaxIcon();
      paint();

      return function cleanup() {
        destroyed = true;
        clearTimeout(flashTimer);
        stopSpring();
        if (autoRaf) cancelAnimationFrame(autoRaf);
        pad.removeEventListener('pointerdown', onPointerDown);
        pad.removeEventListener('pointermove', onPointerMove);
        pad.removeEventListener('pointerup', onPointerUp);
        pad.removeEventListener('pointercancel', onPointerCancel);
        pad.removeEventListener('lostpointercapture', onLostCapture);
        pad.removeEventListener('keydown', onKeyDown);
        pad.removeEventListener('click', onClick);
        autoBtn.removeEventListener('click', runAuto);
        resetBtn.removeEventListener('click', onReset);
      };
    }
  };
})();
