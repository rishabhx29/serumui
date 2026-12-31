/* SerumUI — Round 09 demo: Warm Tooltip
 * Ported from React Bits (WarmTooltip + WarmTooltipGroup) via reactbits.dev (MIT).
 * A group-aware tooltip: the first hover waits out a cold delay with a visible
 * fuse line, then the group stays "warm" for a short window so sweeping across
 * neighbouring triggers swaps the tooltip instantly, gliding from anchor to
 * anchor and leaning into the direction of travel. Touch devices get a
 * long-press fuse instead of hover. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var SIGN = { top: 1, bottom: -1, left: -1, right: 1 };
  var ORIGIN = { top: 'center bottom', bottom: 'center top', left: 'right center', right: 'left center' };
  var SIZES = { sm: { font: 12, px: 9, py: 6 }, md: { font: 13, px: 11, py: 7 }, lg: { font: 14, px: 13, py: 8 } };
  var MARGIN = 8, HOLD_SLOP = 10, SWAP_MS = 140, SWAP_SHIFT = 10, RISE = 4, GRACE = 80;

  function svg(body, size) {
    return '<svg width="' + (size || 17) + '" height="' + (size || 17) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  var ICONS = {
    left: svg('<path d="M4 6h16M4 10.5h10M4 14.5h16M4 18.5h10"/>'),
    center: svg('<path d="M4 6h16M7 10.5h10M4 14.5h16M7 18.5h10"/>'),
    right: svg('<path d="M4 6h16M10 10.5h10M4 14.5h16M10 18.5h10"/>'),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    up: svg('<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>'),
    leftArrow: svg('<path d="M19 12H6M11.5 6.5 6 12l5.5 5.5"/>'),
    rightArrow: svg('<path d="M5 12h13M12.5 6.5 18 12l-5.5 5.5"/>'),
    down: svg('<path d="M12 5v13M6.5 12.5 12 18l5.5-5.5"/>')
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function horizontal(side) { return side === 'top' || side === 'bottom'; }
  function anchorOf(rect, side, gap) {
    if (side === 'top') return [rect.left + rect.width / 2, rect.top - gap];
    if (side === 'bottom') return [rect.left + rect.width / 2, rect.bottom + gap];
    if (side === 'left') return [rect.left - gap, rect.top + rect.height / 2];
    return [rect.right + gap, rect.top + rect.height / 2];
  }
  function layoutOf(x, y, width, height, side) {
    if (horizontal(side)) {
      var X = clamp(x - width / 2, MARGIN, Math.max(MARGIN, window.innerWidth - MARGIN - width));
      return [X, side === 'top' ? y - height : y];
    }
    var Y = clamp(y - height / 2, MARGIN, Math.max(MARGIN, window.innerHeight - MARGIN - height));
    return [side === 'left' ? x - width : x, Y];
  }

  function triggerHTML(cls, attrs, body, extra) {
    return '<span class="v9-wt-trigger">' +
      '<button type="button" class="' + cls + '" ' + attrs + (extra || '') + '>' + body + '</button>' +
    '</span>';
  }

  window.V04_DEMOS.warm_tooltip = {
    html: function () {
      var group = '<div class="v9-wt-group">' +
        triggerHTML('v9-wt-btn', 'data-tip="Align left" data-shortcut="\u2318\u21e7L" data-side="top" aria-label="Align left"', ICONS.left) +
        triggerHTML('v9-wt-btn', 'data-tip="Align center" data-shortcut="\u2318\u21e7C" data-side="top" aria-label="Align center"', ICONS.center) +
        triggerHTML('v9-wt-btn', 'data-tip="Align right" data-shortcut="\u2318\u21e7R" data-side="top" aria-label="Align right"', ICONS.right) +
        triggerHTML('v9-wt-btn', 'data-tip="Copy selection" data-shortcut="\u2318C" data-side="bottom" aria-label="Copy selection"', ICONS.copy) +
      '</div>';
      var pills = triggerHTML('v9-wt-pill', 'data-tip="Publish changes" data-shortcut="\u2318\u21b5" data-side="top"', 'Publish changes') +
        triggerHTML('v9-wt-pill v9-wt-pill--ghost', 'data-tip="Preview \u00b7 hold on touch" data-side="bottom" data-longpress="520" data-fuse', 'Preview');
      var sides = triggerHTML('v9-wt-side', 'data-tip="Shows above" data-side="top" aria-label="Tooltip on top"', ICONS.up) +
        triggerHTML('v9-wt-side', 'data-tip="Shows to the left" data-shortcut="\u2325\u2190" data-side="left" aria-label="Tooltip on the left"', ICONS.leftArrow) +
        triggerHTML('v9-wt-side', 'data-tip="Shows to the right" data-shortcut="\u2325\u2192" data-side="right" aria-label="Tooltip on the right"', ICONS.rightArrow) +
        triggerHTML('v9-wt-side', 'data-tip="Shows below" data-side="bottom" data-longpress="480" aria-label="Tooltip on the bottom"', ICONS.down);
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene">' +
            '<div class="v9-wt-scene">' +
              '<div class="v9-wt-toolbar">' + group + pills + '</div>' +
              '<div class="v9-wt-row">' + sides + '</div>' +
              '<div class="v9-wt-readout" data-wt-readout><i></i><span>Tooltip group: <b data-wt-warm>cold</b> &middot; hover one trigger, then sweep across</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Warm tooltip controls">' +
            '<span class="v9-dock-label">Warm tooltip</span>' +
            '<button type="button" data-act="travel" class="on">Travel: On</button>' +
            '<button type="button" data-act="reset">Reset warmth</button>' +
          '</div>' +
          '<p class="v9-hint">The first hover arms a 400 ms fuse, then the tooltip pops. While the group stays warm, moving to the next trigger swaps instantly and the tooltip glides between anchors, leaning into its direction of travel. On touch, press and hold a trigger.</p>' +
          '<p class="v9-readout" data-out>warm_tooltip &middot; idle</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var cfg = { delay: 400, warmWindow: 300, travel: 320, lean: 8, popDuration: 160, popScale: 0.94, popBlur: 4, gap: 8, radius: 10, arrow: true };
      var alive = true;

      var readout = root.querySelector('[data-wt-readout]');
      var warmEl = root.querySelector('[data-wt-warm]');
      var travelBtn = root.querySelector('[data-act="travel"]');
      var resetBtn = root.querySelector('[data-act="reset"]');

      var tipId = 'v9-wt-tip';
      var tip = document.createElement('span');
      tip.className = 'v9-wt-tooltip';
      tip.id = tipId;
      tip.setAttribute('role', 'tooltip');
      tip.setAttribute('data-side', 'top');
      tip.innerHTML = '<span class="v9-wt-box" data-wt-box><span class="v9-wt-layer" data-wt-layer><span class="v9-wt-text" data-wt-text></span></span><span class="v9-wt-arrow" data-wt-arrow data-side="top" aria-hidden="true"></span></span>';
      tip.style.display = 'none';
      document.body.appendChild(tip);
      var boxEl = tip.querySelector('[data-wt-box]');
      var layerEl = tip.querySelector('[data-wt-layer]');
      var textEl = tip.querySelector('[data-wt-text]');
      var arrowEl = tip.querySelector('[data-wt-arrow]');

      var measureEl = document.createElement('span');
      measureEl.className = 'v9-wt-measure';
      measureEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(measureEl);

      var st = {
        state: 'closed', cur: null, mode: 'cold', instant: false,
        warmUntil: -Infinity, warm: false, swap: { dir: 0, across: false },
        closeTimer: 0, leaveTimer: 0, warmTimer: 0
      };
      var mv = { ax: 0, ay: 0, w: 0, h: 0, presence: 0, leanUnit: 0, leanVel: 0, dest: 0, destX: 0, destY: 0, destW: 0, destH: 0, vax: 0, vay: 0, vw: 0, vh: 0, glide: false, gk: 0, gc: 0 };
      var tw = { active: false, from: 0, to: 0, t: 1, dur: 0.16 };
      var raf = 0, last = 0;

      function wake() {
        if (raf || !alive) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
      function startTween(to, dur) {
        var from = mv.presence;
        if (reduce || dur <= 0) { mv.presence = to; tw.active = false; return; }
        tw.from = from; tw.to = to; tw.t = 0; tw.dur = Math.max(0.001, dur); tw.active = true;
        wake();
      }
      function isWarm() { return st.state !== 'closed' || performance.now() < st.warmUntil; }
      function notify() {
        var next = isWarm();
        if (next === st.warm) return;
        st.warm = next;
        if (readout) readout.setAttribute('data-warm', next ? 'true' : 'false');
        if (warmEl) warmEl.textContent = next ? 'warm' : 'cold';
      }

      function finishClose() {
        var c = st.cur;
        if (c) {
          c.active = false;
          c.button.removeAttribute('aria-describedby');
        }
        st.state = 'closed';
        st.cur = null;
        tip.style.display = 'none';
        mv.glide = false;
        tw.active = false;
        notify();
      }
      function beginClose(instant) {
        var c = st.cur;
        if (!c || st.state !== 'open') return;
        st.state = 'closing';
        st.warmUntil = performance.now() + cfg.warmWindow;
        clearTimeout(st.warmTimer);
        st.warmTimer = setTimeout(function () { st.warmTimer = 0; if (alive) notify(); }, cfg.warmWindow + 1);
        if (instant || reduce) { mv.presence = 0; finishClose(); return; }
        var closeMs = Math.round(cfg.popDuration * 0.8);
        startTween(0, closeMs / 1000);
        clearTimeout(st.closeTimer);
        st.closeTimer = setTimeout(function () { st.closeTimer = 0; if (alive) finishClose(); }, closeMs);
      }
      function hide(id, instant) {
        var c = st.cur;
        if (!c || c.id !== id || st.state !== 'open') return;
        clearTimeout(st.leaveTimer);
        if (instant || reduce || st.instant) { beginClose(true); return; }
        st.leaveTimer = setTimeout(function () {
          st.leaveTimer = 0;
          if (alive) beginClose(false);
        }, GRACE);
      }

      function render() {
        var c = st.cur;
        if (!c) return;
        var side = c.side;
        var horiz = horizontal(side);
        var pos = layoutOf(mv.ax, mv.ay, mv.w, mv.h, side);
        var X = pos[0], Y = pos[1];
        tip.style.width = mv.w.toFixed(2) + 'px';
        tip.style.height = mv.h.toFixed(2) + 'px';
        tip.style.transform = 'translate(' + X.toFixed(2) + 'px, ' + Y.toFixed(2) + 'px)';
        var p = clamp(mv.presence, 0, 1);
        if (reduce) {
          boxEl.style.transform = 'none';
          boxEl.style.opacity = p.toFixed(3);
          boxEl.style.filter = 'none';
        } else {
          var scale = cfg.popScale + (1 - cfg.popScale) * p;
          var sgn = SIGN[side] || 1;
          var rise = (1 - p) * RISE * sgn * (side === 'left' ? -1 : 1);
          var rotate = mv.leanUnit * cfg.lean * sgn;
          var tx = horiz ? 0 : rise, ty = horiz ? rise : 0;
          boxEl.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ') rotate(' + rotate.toFixed(3) + 'deg)';
          boxEl.style.opacity = p.toFixed(3);
          boxEl.style.filter = 'blur(' + (cfg.popBlur * (1 - p)).toFixed(2) + 'px)';
        }
        if (cfg.arrow) {
          arrowEl.style.display = '';
          if (horiz) {
            arrowEl.style.left = clamp(mv.ax - X, 10, Math.max(10, mv.w - 10)).toFixed(2) + 'px';
            arrowEl.style.top = '';
          } else {
            arrowEl.style.top = clamp(mv.ay - Y, 10, Math.max(10, mv.h - 10)).toFixed(2) + 'px';
            arrowEl.style.left = '';
          }
        } else {
          arrowEl.style.display = 'none';
        }
      }

      function frame(now) {
        raf = 0;
        if (!alive) return;
        var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        var busy = false;
        if (tw.active) {
          tw.t = Math.min(1, tw.t + dt / tw.dur);
          mv.presence = tw.from + (tw.to - tw.from) * V.easeOutCubic(tw.t);
          if (tw.t < 1) busy = true; else tw.active = false;
        }
        if (mv.glide) {
          var steps = 4, h = dt / steps;
          for (var s = 0; s < steps; s++) {
            mv.vax += (-mv.gk * (mv.ax - mv.destX) - mv.gc * mv.vax) * h;
            mv.ax += mv.vax * h;
            mv.vay += (-mv.gk * (mv.ay - mv.destY) - mv.gc * mv.vay) * h;
            mv.ay += mv.vay * h;
            mv.vw += (-mv.gk * (mv.w - mv.destW) - mv.gc * mv.vw) * h;
            mv.w += mv.vw * h;
            mv.vh += (-mv.gk * (mv.h - mv.destH) - mv.gc * mv.vh) * h;
            mv.h += mv.vh * h;
          }
          var moving = Math.abs(mv.ax - mv.destX) > 0.05 || Math.abs(mv.ay - mv.destY) > 0.05 ||
            Math.abs(mv.w - mv.destW) > 0.05 || Math.abs(mv.h - mv.destH) > 0.05 ||
            Math.abs(mv.vax) > 0.5 || Math.abs(mv.vay) > 0.5 || Math.abs(mv.vw) > 0.5 || Math.abs(mv.vh) > 0.5;
          if (moving) busy = true;
          else {
            mv.ax = mv.destX; mv.ay = mv.destY; mv.w = mv.destW; mv.h = mv.destH;
            mv.vax = mv.vay = mv.vw = mv.vh = 0;
            mv.glide = false;
          }
        }
        var c = st.cur;
        if (c && st.state !== 'closed' && !reduce && cfg.lean) {
          var targetLean = Math.tanh(((horizontal(c.side) ? mv.ax : mv.ay) - mv.dest) / 46);
          var n = Math.max(1, Math.ceil(dt / 0.005)), hs = dt / n;
          for (var i = 0; i < n; i++) {
            var acc = (-320 * (mv.leanUnit - targetLean) - 22 * mv.leanVel) / 0.62;
            mv.leanVel += acc * hs;
            mv.leanUnit += mv.leanVel * hs;
          }
          if (Math.abs(mv.leanUnit - targetLean) > 0.002 || Math.abs(mv.leanVel) > 0.01) busy = true;
          else { mv.leanUnit = targetLean; mv.leanVel = 0; }
        }
        render();
        if (busy) raf = requestAnimationFrame(frame);
      }

      function setLayer(rec) {
        var inner = esc(rec.content) + (rec.shortcut ? '<kbd class="v9-wt-kbd">' + esc(rec.shortcut) + '</kbd>' : '');
        var swap = st.swap;
        var animateSwap = swap.dir !== 0 && !reduce && !st.instant && cfg.travel > 0;
        if (animateSwap && layerEl.innerHTML) {
          var old = document.createElement('span');
          old.className = 'v9-wt-layer';
          old.setAttribute('aria-hidden', 'true');
          old.innerHTML = layerEl.innerHTML;
          old.style.pointerEvents = 'none';
          boxEl.insertBefore(old, layerEl);
          var ox = swap.across ? 0 : -SWAP_SHIFT * swap.dir;
          var oy = swap.across ? -SWAP_SHIFT * swap.dir : 0;
          try {
            var anim = old.animate([
              { opacity: 1, transform: 'translate(0px, 0px)', filter: 'blur(0px)' },
              { opacity: 0, transform: 'translate(' + ox + 'px, ' + oy + 'px)', filter: 'blur(3px)' }
            ], { duration: SWAP_MS, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
            anim.onfinish = function () { if (old.parentNode) old.parentNode.removeChild(old); };
            anim.oncancel = function () { if (old.parentNode) old.parentNode.removeChild(old); };
          } catch (err) { if (old.parentNode) old.parentNode.removeChild(old); }
        }
        textEl.innerHTML = inner;
        if (animateSwap) {
          var ix = swap.across ? 0 : SWAP_SHIFT * swap.dir;
          var iy = swap.across ? SWAP_SHIFT * swap.dir : 0;
          try {
            layerEl.animate([
              { opacity: 0, transform: 'translate(' + ix + 'px, ' + iy + 'px)', filter: 'blur(3px)' },
              { opacity: 1, transform: 'translate(0px, 0px)', filter: 'blur(0px)' }
            ], { duration: SWAP_MS, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
          } catch (err) {}
        }
      }

      function place(rec, mode) {
        var preset = SIZES[rec.size] || SIZES.md;
        tip.style.setProperty('--wt-font', preset.font + 'px');
        tip.style.setProperty('--wt-radius', cfg.radius + 'px');
        tip.style.setProperty('--wt-origin', ORIGIN[rec.side] || ORIGIN.top);
        tip.setAttribute('data-side', rec.side);
        arrowEl.setAttribute('data-side', rec.side);

        var inner = esc(rec.content) + (rec.shortcut ? '<kbd class="v9-wt-kbd">' + esc(rec.shortcut) + '</kbd>' : '');
        measureEl.style.fontSize = preset.font + 'px';
        measureEl.innerHTML = inner;
        var tw2 = measureEl.offsetWidth + preset.px * 2;
        var th = measureEl.offsetHeight + preset.py * 2;

        var rect = rec.trigger.getBoundingClientRect();
        var a = anchorOf(rect, rec.side, rec.gap);
        var tx = a[0], ty = a[1];
        tip.style.display = '';
        setLayer(rec);

        if (mode === 'move' && !reduce && cfg.travel > 0) {
          var freq = 6000 / cfg.travel;
          mv.gk = freq * freq;
          mv.gc = 1.76 * freq;
          mv.destX = tx; mv.destY = ty; mv.destW = tw2; mv.destH = th;
          mv.dest = horizontal(rec.side) ? tx : ty;
          mv.glide = true;
          startTween(1, 0.12);
          wake();
          return;
        }
        mv.glide = false;
        mv.vax = mv.vay = mv.vw = mv.vh = 0;
        mv.ax = mv.destX = tx; mv.ay = mv.destY = ty;
        mv.w = mv.destW = tw2; mv.h = mv.destH = th;
        mv.dest = horizontal(rec.side) ? tx : ty;
        mv.leanUnit = 0; mv.leanVel = 0;
        if (mode === 'cold' && !reduce) {
          startTween(1, cfg.popDuration / 1000);
        } else {
          tw.active = false;
          mv.presence = 1;
        }
        wake();
      }

      function show(rec, mode) {
        clearTimeout(st.closeTimer);
        clearTimeout(st.leaveTimer);
        var prev = st.cur;
        var fresh = st.state === 'closed';
        if (prev && prev.id !== rec.id && mode !== 'instant' && !reduce && cfg.travel > 0) {
          var pr = prev.trigger.getBoundingClientRect(), nr = rec.trigger.getBoundingClientRect();
          var pa = anchorOf(pr, prev.side, prev.gap), na = anchorOf(nr, rec.side, rec.gap);
          var across = !horizontal(rec.side);
          st.swap = { dir: Math.sign(across ? na[1] - pa[1] : na[0] - pa[0]) || 1, across: across };
        } else {
          st.swap = { dir: 0, across: !horizontal(rec.side) };
        }
        if (prev && prev.id !== rec.id) {
          prev.active = false;
          prev.button.removeAttribute('aria-describedby');
        }
        st.mode = fresh ? mode : (mode === 'instant' ? 'instant' : 'move');
        st.instant = mode === 'instant';
        st.cur = rec;
        st.state = 'open';
        rec.active = true;
        rec.button.setAttribute('aria-describedby', tipId);
        place(rec, st.mode);
        notify();
        if (out) out('warm_tooltip \u2192 ' + rec.content.toLowerCase() + ' (' + rec.side + ')');
      }

      // ---- triggers ----
      var recs = [];
      var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-tip]'));
      buttons.forEach(function (btn, i) {
        var wrapper = btn.closest ? btn.closest('.v9-wt-trigger') : null;
        if (!wrapper) wrapper = btn;
        var side = btn.getAttribute('data-side') || 'top';
        var fuseEl = document.createElement('span');
        fuseEl.className = 'v9-wt-fuse';
        fuseEl.setAttribute('data-side', side);
        fuseEl.setAttribute('data-fuse', 'idle');
        fuseEl.setAttribute('aria-hidden', 'true');
        wrapper.appendChild(fuseEl);
        var rec = {
          id: 't' + i, trigger: wrapper, button: btn,
          content: btn.getAttribute('data-tip') || '', shortcut: btn.getAttribute('data-shortcut') || '',
          side: side, gap: cfg.gap, size: btn.getAttribute('data-size') || 'md',
          longPress: Number(btn.getAttribute('data-longpress')) || 500,
          fuseEl: fuseEl, armTimer: 0, pressTimer: 0, press0: null, suppressClick: false, pressing: false, active: false
        };
        recs.push(rec);

        function setFuse(state, ms) {
          if (ms != null) wrapper.style.setProperty('--wt-fuse-ms', ms + 'ms');
          fuseEl.setAttribute('data-fuse', state);
        }
        function cancelArm() {
          clearTimeout(rec.armTimer);
          rec.armTimer = 0;
          if (!rec.pressing) setFuse('idle');
        }
        function cancelPress() {
          clearTimeout(rec.pressTimer);
          rec.pressTimer = 0;
          if (!rec.press0) return;
          rec.press0 = null;
          rec.pressing = false;
          wrapper.removeAttribute('data-pressing');
          setFuse('idle');
        }
        function arm() {
          if (rec.armTimer || (st.cur === rec && st.state === 'open')) return;
          if (isWarm()) { show(rec, 'warm'); return; }
          setFuse('arming', cfg.delay);
          rec.armTimer = setTimeout(function () {
            rec.armTimer = 0;
            setFuse('idle');
            if (alive && !rec.press0) show(rec, 'cold');
          }, cfg.delay);
        }

        wrapper.addEventListener('pointerenter', function (e) {
          if (e.pointerType === 'touch') return;
          if (e.buttons === 0) arm();
        });
        wrapper.addEventListener('pointerleave', function (e) {
          if (e.pointerType === 'touch') return;
          cancelArm();
          hide(rec.id, false);
        });
        wrapper.addEventListener('pointerdown', function (e) {
          if (e.pointerType === 'mouse') {
            cancelArm();
            hide(rec.id, false);
            return;
          }
          try { wrapper.setPointerCapture(e.pointerId); } catch (err) {}
          rec.press0 = { x: e.clientX, y: e.clientY, id: e.pointerId };
          rec.pressing = true;
          wrapper.setAttribute('data-pressing', '');
          setFuse('arming', rec.longPress);
          clearTimeout(rec.pressTimer);
          rec.pressTimer = setTimeout(function () {
            rec.pressTimer = 0;
            rec.suppressClick = true;
            rec.press0 = null;
            rec.pressing = false;
            wrapper.removeAttribute('data-pressing');
            setFuse('idle');
            if (alive) show(rec, 'cold');
          }, rec.longPress);
        });
        wrapper.addEventListener('pointermove', function (e) {
          var p = rec.press0;
          if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > HOLD_SLOP) cancelPress();
        });
        wrapper.addEventListener('pointerup', cancelPress);
        wrapper.addEventListener('pointercancel', cancelPress);
        wrapper.addEventListener('contextmenu', function (e) { if (rec.press0) e.preventDefault(); });
        wrapper.addEventListener('click', function (e) {
          if (!rec.suppressClick) return;
          rec.suppressClick = false;
          e.preventDefault();
          e.stopPropagation();
        }, true);
        btn.addEventListener('focus', function () {
          var fv = false;
          try { fv = btn.matches(':focus-visible'); } catch (err) {}
          if (!fv) return;
          clearTimeout(rec.armTimer);
          rec.armTimer = 0;
          setFuse('idle');
          if (alive) show(rec, 'instant');
        });
        btn.addEventListener('blur', function () {
          cancelArm();
          hide(rec.id, true);
        });
        btn.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') hide(rec.id, true);
        });
      });

      // ---- global listeners ----
      function onDocDown(e) {
        var c = st.cur;
        if (!c || st.state === 'closed') return;
        if (!c.trigger.contains(e.target)) hide(c.id, false);
      }
      function onDocKey(e) {
        if (e.key === 'Escape' && st.cur) hide(st.cur.id, true);
      }
      function follow() {
        var c = st.cur;
        if (!c) return;
        var rect = c.trigger.getBoundingClientRect();
        var a = anchorOf(rect, c.side, c.gap);
        mv.glide = false;
        mv.vax = mv.vay = mv.vw = mv.vh = 0;
        mv.ax = mv.destX = a[0];
        mv.ay = mv.destY = a[1];
        mv.dest = horizontal(c.side) ? a[0] : a[1];
        mv.leanUnit = 0; mv.leanVel = 0;
        render();
      }
      function onVisibility() {
        if (document.visibilityState === 'hidden' && st.cur) hide(st.cur.id, true);
      }
      document.addEventListener('pointerdown', onDocDown, true);
      document.addEventListener('keydown', onDocKey);
      window.addEventListener('scroll', follow, true);
      window.addEventListener('resize', follow);
      document.addEventListener('visibilitychange', onVisibility);

      // ---- dock ----
      function resetWarmth() {
        recs.forEach(function (r) {
          clearTimeout(r.armTimer); r.armTimer = 0;
          clearTimeout(r.pressTimer); r.pressTimer = 0;
          r.press0 = null; r.pressing = false;
          r.trigger.removeAttribute('data-pressing');
          if (r.fuseEl) r.fuseEl.setAttribute('data-fuse', 'idle');
        });
        if (st.cur) hide(st.cur.id, true);
        st.warmUntil = -Infinity;
        clearTimeout(st.warmTimer);
        notify();
        if (out) out('warm_tooltip \u2192 warmth reset');
      }
      resetBtn.addEventListener('click', resetWarmth);
      travelBtn.addEventListener('click', function () {
        cfg.travel = cfg.travel ? 0 : 320;
        travelBtn.textContent = 'Travel: ' + (cfg.travel ? 'On' : 'Off');
        travelBtn.classList.toggle('on', !!cfg.travel);
        if (out) out('warm_tooltip \u2192 travel ' + (cfg.travel ? 'on' : 'off'));
      });

      notify();

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        clearTimeout(st.closeTimer);
        clearTimeout(st.leaveTimer);
        clearTimeout(st.warmTimer);
        recs.forEach(function (r) {
          clearTimeout(r.armTimer);
          clearTimeout(r.pressTimer);
          if (r.button) r.button.removeAttribute('aria-describedby');
        });
        document.removeEventListener('pointerdown', onDocDown, true);
        document.removeEventListener('keydown', onDocKey);
        window.removeEventListener('scroll', follow, true);
        window.removeEventListener('resize', follow);
        document.removeEventListener('visibilitychange', onVisibility);
        if (tip.parentNode) tip.parentNode.removeChild(tip);
        if (measureEl.parentNode) measureEl.parentNode.removeChild(measureEl);
      };
    }
  };
})();
