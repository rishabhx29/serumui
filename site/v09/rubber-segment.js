/* SerumUI — Round 09 demo: Rubber Segment
 * Ported from React Bits (RubberSegment) via reactbits.dev (MIT).
 * A segmented control whose accent thumb stretches between slots with a
 * rubber-band squash, can be dragged across the track with momentum and
 * flicks to the nearest slot. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var ITEMS = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' }
  ];
  var SIZES = {
    sm: { height: 28, font: 12, pad: 10, min: 36 },
    md: { height: 40, font: 13, pad: 15, min: 44 },
    lg: { height: 44, font: 14, pad: 18, min: 48 }
  };
  var DILATE = 0.19, HANDOFF = 0.105, FLICK = 110, MAX_VELOCITY = 2000, DEADZONE = 4, SLOP = 10, RUBBER = 0.55;
  var STRETCH = 100, SQUASH = 3, GLIDE = 75;
  var INK = 'rgba(255,255,255,0.96)';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function rubber(over, dim) { return (over * dim * RUBBER) / (dim + RUBBER * Math.abs(over)); }
  function project(v, glide) {
    var d = 1 - 0.1 * Math.pow(0.05, glide / 100);
    return ((v / 1000) * d) / (1 - d);
  }
  function velocityOf(hist, now) {
    var recent = hist.filter(function (p) { return now - p[0] <= 100; });
    if (recent.length < 2) return 0;
    var a = recent[0], b = recent[recent.length - 1];
    return b[0] - a[0] >= 8 ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0;
  }
  function nearestSlot(slots, x) {
    var best = 0;
    for (var i = 1; i < slots.length; i++) {
      if (Math.abs((slots[i].l + slots[i].r) / 2 - x) < Math.abs((slots[best].l + slots[best].r) / 2 - x)) best = i;
    }
    return best;
  }
  function sq(n) { return n * n; }

  window.V04_DEMOS.rubber_segment = {
    html: function () {
      var buttons = '', copies = '';
      for (var i = 0; i < ITEMS.length; i++) {
        var it = ITEMS[i];
        buttons += '<button type="button" class="v9-rs-item" role="radio" aria-checked="' + (i === 2 ? 'true' : 'false') + '" tabindex="' + (i === 2 ? '0' : '-1') + '" data-rs-item="' + i + '">' + it.label + '</button>';
        copies += '<span class="v9-rs-item v9-rs-copy">' + it.label + '</span>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene v9-rs-scene">' +
            '<div class="v9-rs-wrap">' +
              '<div class="v9-rs" data-rs role="radiogroup" aria-label="Billing period" data-draggable data-size="md">' +
                buttons +
                '<div class="v9-rs-thumb" data-rs-thumb aria-hidden="true">' + copies + '</div>' +
              '</div>' +
              '<p class="v9-rs-caption">Plan billed <b data-rs-period>monthly</b> · drag the pill across the track, or flick it</p>' +
              '<div class="v9-rs-summary"><i></i><span>Selected: <b data-rs-summary>Month</b></span></div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Rubber segment controls">' +
            '<span class="v9-dock-label">Rubber segment</span>' +
            '<button type="button" data-act="size">Size: Md</button>' +
            '<button type="button" data-act="drag" class="on">Draggable: On</button>' +
            '<button type="button" data-act="next">Next</button>' +
          '</div>' +
          '<p class="v9-hint">Click a slot or drag the thumb. Arrow keys move between options; pushing past the first or last slot stretches the rubber and snaps back.</p>' +
          '<p class="v9-readout" data-out>rubber_segment · month</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var track = root.querySelector('[data-rs]');
      var buttons = Array.prototype.slice.call(track.querySelectorAll('[data-rs-item]'));
      var thumb = root.querySelector('[data-rs-thumb]');
      var summary = root.querySelector('[data-rs-summary]');
      var period = root.querySelector('[data-rs-period]');
      var sizeBtn = root.querySelector('[data-act="size"]');
      var dragBtn = root.querySelector('[data-act="drag"]');
      var nextBtn = root.querySelector('[data-act="next"]');
      var reduce = V.reduced();

      var inset = 4, radius = 14, thumbRadius = radius - inset, speed = 1;
      var sliderSize = 'md', draggable = true;
      var index = 2, committed = 2, innerW = 0;
      var slots = [];
      var box = { left: 0, width: 0 };
      var edgeL = { x: 0, v: 0, target: 0, k: 100, c: 20, next: null };
      var edgeR = { x: 0, v: 0, target: 0, k: 100, c: 20, next: null };
      var gen = 0, handoff = 0, drag = null, raf = 0, last = 0, alive = true;

      function applyTheme(t) {
        track.style.setProperty('--rs-thumb', t.accentCss);
        track.style.setProperty('--rs-ink-active', V.luma(t.accent) > 0.56 ? '#111113' : INK);
      }
      applyTheme(V.theme());
      var stopTheme = V.watchTheme(applyTheme);

      function applySize() {
        var p = SIZES[sliderSize];
        track.style.setProperty('--rs-h', p.height + 'px');
        track.style.setProperty('--rs-font', p.font + 'px');
        track.style.setProperty('--rs-pad', p.pad + 'px');
        track.style.setProperty('--rs-min', p.min + 'px');
        track.style.setProperty('--rs-inset', inset + 'px');
        track.style.setProperty('--rs-radius', radius + 'px');
        track.style.setProperty('--rs-thumb-radius', thumbRadius + 'px');
        if (reduce) measure(true);
      }
      function paint() {
        var right = Math.max(0, innerW - edgeR.x);
        var left = Math.max(0, edgeL.x);
        thumb.style.clipPath = 'inset(0 ' + right.toFixed(2) + 'px 0 ' + left.toFixed(2) + 'px round ' + thumbRadius + 'px)';
      }
      function jumpTo(i) {
        var s = slots[i];
        if (!s) return;
        clearTimeout(handoff);
        gen++;
        edgeL.x = edgeL.target = s.l; edgeL.v = 0; edgeL.next = null;
        edgeR.x = edgeR.target = s.r; edgeR.v = 0; edgeR.next = null;
        paint();
      }
      function measure(jump) {
        var rect = track.getBoundingClientRect();
        box = rect;
        slots = ITEMS.map(function (_, i) {
          var r = buttons[i].getBoundingClientRect();
          return { l: r.left - rect.left - inset, r: r.right - rect.left - inset };
        });
        innerW = rect.width - inset * 2;
        if (jump || reduce) jumpTo(committed);
        paint();
      }
      function moveTo(edge, target, k, c, v) {
        edge.target = target; edge.k = k; edge.c = c; edge.next = null;
        if (v != null) edge.v = clamp(v, -MAX_VELOCITY, MAX_VELOCITY);
        wake();
      }
      function stepEdge(edge, dt) {
        var left = dt;
        var guard = 0;
        while (left > 1e-6 && guard++ < 80) {
          var h = Math.min(left, 1 / 300);
          var a = -edge.k * (edge.x - edge.target) - edge.c * edge.v;
          edge.v += a * h;
          edge.x += edge.v * h;
          left -= h;
        }
        if (Math.abs(edge.x - edge.target) < 0.04 && Math.abs(edge.v) < 1.5) {
          edge.x = edge.target; edge.v = 0;
          if (edge.next && edge.next.gen === gen) {
            var nx = edge.next; edge.next = null;
            edge.target = nx.x; edge.k = nx.k; edge.c = nx.c; edge.x += 0.001;
            return false;
          }
          return true;
        }
        return false;
      }
      function tick(now) {
        raf = 0;
        if (!alive) return;
        var dt = V.clamp((now - last) / 1000, 0, 1 / 20);
        last = now;
        var busy = false;
        if (drag && drag.live) busy = true;
        if (reduce) {
          edgeL.x = edgeL.target; edgeR.x = edgeR.target;
          edgeL.v = edgeR.v = 0; edgeL.next = edgeR.next = null;
        } else {
          var a = stepEdge(edgeL, dt), b = stepEdge(edgeR, dt);
          if (!a || !b) busy = true;
        }
        paint();
        if (busy && !drag) raf = requestAnimationFrame(tick);
      }
      function wake() {
        if (raf || !alive) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }

      function land(to, v, flick, withSquash) {
        var b = slots[to];
        if (!b) return;
        var g = ++gen;
        var dir = Math.sign((b.l + b.r) / 2 - (edgeL.x + edgeR.x) / 2) || 1;
        var lead = dir > 0 ? edgeR : edgeL;
        var trail = dir > 0 ? edgeL : edgeR;
        var leadTo = dir > 0 ? b.r : b.l;
        var trailTo = dir > 0 ? b.l : b.r;
        var kd = flick ? 0.4 : 0.3;
        var kLead = sq(6.2 / kd);
        var leadV = V.clamp(lead.v * 0.4 + (flick && v != null ? v * 0.55 : 0), -MAX_VELOCITY, MAX_VELOCITY);
        moveTo(lead, leadTo, kLead, 2 * (flick ? 0.7 : 1) * Math.sqrt(kLead), leadV);
        var kTrail = sq(6.2 / 0.3);
        var trailV = V.clamp(trail.v, -MAX_VELOCITY, MAX_VELOCITY);
        if (!withSquash || SQUASH <= 0) {
          moveTo(trail, trailTo, kTrail, 2 * Math.sqrt(kTrail), trailV);
          return;
        }
        trail.target = trailTo + dir * SQUASH; trail.k = kTrail; trail.c = 2 * Math.sqrt(kTrail); trail.v = trailV;
        trail.next = { x: trailTo, k: sq(6.2 / 0.16), c: 2 * Math.sqrt(sq(6.2 / 0.16)), gen: g };
        wake();
      }
      function travel(from, to) {
        var a = slots[from], b = slots[to];
        if (!a || !b) return;
        clearTimeout(handoff);
        gen++;
        if (reduce) { jumpTo(to); return; }
        var u = STRETCH / (100 * Math.sqrt(Math.abs(to - from) || 1));
        var k = sq(6.2 / DILATE);
        moveTo(edgeL, b.l + (Math.min(a.l, b.l) - b.l) * u, k, 2 * Math.sqrt(k));
        moveTo(edgeR, b.r + (Math.max(a.r, b.r) - b.r) * u, k, 2 * Math.sqrt(k));
        handoff = setTimeout(function () { land(to, null, false, true); }, HANDOFF * 1000 / speed);
      }
      function commit(i) {
        if (i === committed) return;
        committed = i;
        index = i;
        for (var j = 0; j < buttons.length; j++) {
          buttons[j].setAttribute('aria-checked', j === i ? 'true' : 'false');
          buttons[j].tabIndex = j === i ? 0 : -1;
        }
        var it = ITEMS[i];
        if (summary) summary.textContent = it.label;
        if (period) period.textContent = it.label.toLowerCase() + 'ly';
        if (out) out('rubber_segment · ' + it.label.toLowerCase());
      }

      function localX(e) { return e.clientX - box.left - inset; }
      function stopEdge(edge) { edge.target = edge.x; edge.v = 0; edge.next = null; }
      function onDown(e) {
        if (!draggable && !slots.length) { /* still allow click travel */ }
        if (drag || e.button !== 0) return;
        box = track.getBoundingClientRect();
        try { track.setPointerCapture(e.pointerId); } catch (err) {}
        var x = localX(e);
        var onThumb = draggable && x >= edgeL.x && x <= edgeR.x;
        var slot = Number(buttons.indexOf(e.target.closest ? e.target.closest('[data-rs-item]') : null));
        if (slot < 0) slot = nearestSlot(slots, x);
        drag = { id: e.pointerId, x0: x, slot: slot, onThumb: !!onThumb, live: false, offset: 0, w: 0, hist: [[e.timeStamp, x]] };
        if (onThumb) {
          clearTimeout(handoff);
          gen++;
          stopEdge(edgeL); stopEdge(edgeR);
        } else if (!reduce && buttons[slot]) {
          buttons[slot].setAttribute('data-pressed', '');
          setTimeout(function () { if (buttons[slot]) buttons[slot].removeAttribute('data-pressed'); }, 130);
        }
      }
      function onMove(e) {
        var d = drag;
        if (!d || e.pointerId !== d.id || !d.onThumb) return;
        var x = localX(e);
        d.hist.push([e.timeStamp, x]);
        if (d.hist.length > 8) d.hist.shift();
        if (!d.live) {
          if (Math.abs(x - d.x0) < DEADZONE) return;
          d.live = true;
          d.offset = d.x0 - edgeL.x;
          d.w = Math.max(8, edgeR.x - edgeL.x);
          track.setAttribute('data-held', '');
        }
        var width = innerW;
        var l = x - d.offset;
        var maxL = width - d.w;
        if (reduce) {
          var c = clamp(l, 0, maxL);
          edgeL.x = c; edgeR.x = c + d.w;
        } else if (l < 0) {
          edgeL.x = 0;
          edgeR.x = d.w - rubber(-l, d.w);
        } else if (l > maxL) {
          edgeR.x = width;
          edgeL.x = maxL + rubber(l - maxL, d.w);
        } else {
          edgeL.x = l; edgeR.x = l + d.w;
        }
        paint();
      }
      function release() {
        var d = drag;
        drag = null;
        track.removeAttribute('data-held');
        if (!d) return null;
        if (buttons[d.slot]) buttons[d.slot].removeAttribute('data-pressed');
        return d;
      }
      function onUp(e) {
        var d = drag;
        if (!d || e.pointerId !== d.id) return;
        release();
        var x = localX(e);
        if (!d.live) {
          if (Math.abs(x - d.x0) <= SLOP && d.slot !== committed) {
            var from = committed;
            commit(d.slot);
            travel(from, d.slot);
          } else if (d.onThumb) {
            if (reduce) jumpTo(committed);
            else land(committed, null, false, false);
          }
          return;
        }
        var v = velocityOf(d.hist, e.timeStamp);
        var flick = Math.abs(v) > FLICK;
        var to = nearestSlot(slots, (edgeL.x + edgeR.x) / 2 + project(v, GLIDE));
        if (flick && to === committed) to = clamp(to + Math.sign(v), 0, ITEMS.length - 1);
        commit(to);
        if (reduce) jumpTo(to);
        else land(to, v, flick, flick);
      }
      function onCancel(e) {
        var d = drag;
        if (!d || e.pointerId !== d.id) return;
        release();
        if (!d.onThumb) return;
        if (reduce) jumpTo(committed);
        else land(committed, null, false, false);
      }
      function onKey(e) {
        var lastIdx = ITEMS.length - 1, next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = clamp(index + 1, 0, lastIdx);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = clamp(index - 1, 0, lastIdx);
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = lastIdx;
        if (next === null) return;
        e.preventDefault();
        if (next === index) {
          if (!reduce && drag === null) {
            /* bump at the edge for feel */
            var b = slots[next];
            if (b) {
              var from = next;
              edgeL.x = b.l; edgeR.x = b.r; paint();
              travel(from, next);
            }
          }
          return;
        }
        var prev = index;
        commit(next);
        travel(prev, next);
        buttons[next].focus();
      }

      track.addEventListener('pointerdown', onDown);
      track.addEventListener('pointermove', onMove);
      track.addEventListener('pointerup', onUp);
      track.addEventListener('pointercancel', onCancel);
      track.addEventListener('lostpointercapture', onCancel);
      buttons.forEach(function (btn, i) {
        btn.addEventListener('keydown', onKey);
        btn.addEventListener('click', function (e) {
          if (e.detail !== 0 || i === committed) return;
          var from = committed;
          commit(i);
          travel(from, i);
        });
      });

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { measure(!drag); }) : null;
      if (ro) ro.observe(track);

      function onSize() {
        var order = ['sm', 'md', 'lg'], names = ['Sm', 'Md', 'Lg'];
        sliderSize = order[(order.indexOf(sliderSize) + 1) % order.length];
        sizeBtn.textContent = 'Size: ' + names[order.indexOf(sliderSize)];
        sizeBtn.classList.toggle('on', sliderSize !== 'md');
        track.setAttribute('data-size', sliderSize);
        applySize();
        measure(true);
        if (out) out('rubber_segment → size ' + sliderSize);
      }
      function onDrag() {
        draggable = !draggable;
        dragBtn.textContent = 'Draggable: ' + (draggable ? 'On' : 'Off');
        dragBtn.classList.toggle('on', draggable);
        if (draggable) track.setAttribute('data-draggable', ''); else track.removeAttribute('data-draggable');
        if (out) out('rubber_segment → draggable ' + (draggable ? 'on' : 'off'));
      }
      function onNext() {
        var next = (committed + 1) % ITEMS.length;
        var from = committed;
        commit(next);
        travel(from, next);
      }
      sizeBtn.addEventListener('click', onSize);
      dragBtn.addEventListener('click', onDrag);
      nextBtn.addEventListener('click', onNext);

      applySize();
      measure(true);

      return function cleanup() {
        alive = false;
        clearTimeout(handoff);
        cancelAnimationFrame(raf);
        stopTheme();
        if (ro) ro.disconnect();
      };
    }
  };
})();
