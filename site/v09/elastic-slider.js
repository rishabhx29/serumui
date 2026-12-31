/* SerumUI — Round 09 demo: Elastic Slider
 * Ported from React Bits (ElasticSlider) via reactbits.dev (MIT).
 * A slider whose track thickens and stretches past its ends with a rubber
 * band, then rings back like elastic. Value can sit on top or in a bubble. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var SVG_LOW = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/></svg>';
  var SVG_HIGH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  var TAU = Math.PI * 2;

  function rubber(distance, limit) {
    return limit > 0 ? 2 * (1 / (1 + Math.exp(-distance / limit)) - 0.5) * limit : 0;
  }

  window.V04_DEMOS.elastic_slider = {
    html: function () {
      var ticks = '', fillTicks = '';
      for (var i = 1; i < 10; i++) {
        var style = ' style="left:' + (i * 10) + '%"';
        ticks += '<span class="v9-es-tick"' + style + '></span>';
        fillTicks += '<span class="v9-es-tick v9-es-tick--fill"' + style + '></span>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene">' +
            '<div class="v9-es-panel">' +
              '<div class="v9-es" data-es data-place="top">' +
                '<span class="v9-es-value" data-es-value aria-hidden="true">40</span>' +
                '<div class="v9-es-body" data-es-body>' +
                  '<span class="v9-es-icon" data-es-start aria-hidden="true"><span class="v9-es-icon-inner">' + SVG_LOW + '</span></span>' +
                  '<div class="v9-es-hit" data-es-hit role="slider" tabindex="0" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-valuetext="40">' +
                    '<div class="v9-es-track" data-es-track>' +
                      ticks +
                      '<div class="v9-es-range" data-es-range>' +
                        fillTicks +
                      '</div>' +
                    '</div>' +
                    '<span class="v9-es-thumb" data-es-thumb aria-hidden="true"></span>' +
                    '<span class="v9-es-bubble" data-es-bubble aria-hidden="true"><span class="v9-es-bubble-text" data-es-bubble-text>40</span></span>' +
                  '</div>' +
                  '<span class="v9-es-icon" data-es-end aria-hidden="true"><span class="v9-es-icon-inner">' + SVG_HIGH + '</span></span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Elastic slider controls">' +
            '<span class="v9-dock-label">Elastic slider</span>' +
            '<button type="button" data-act="place">Value: Top</button>' +
            '<button type="button" data-act="thumb" class="on">Thumb: On</button>' +
            '<button type="button" data-act="step">Stepped: Off</button>' +
          '</div>' +
          '<p class="v9-hint">Drag the track — pull <em>past</em> either end to stretch it like a rubber band, then let go. Arrow keys nudge, <kbd class="v9-kbd">Shift</kbd> for big steps.</p>' +
          '<p class="v9-readout" data-out>elastic_slider · 40</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var el = root.querySelector('[data-es]');
      var valueEl = root.querySelector('[data-es-value]');
      var body = root.querySelector('[data-es-body]');
      var startIcon = root.querySelector('[data-es-start]');
      var endIcon = root.querySelector('[data-es-end]');
      var hit = root.querySelector('[data-es-hit]');
      var track = root.querySelector('[data-es-track]');
      var range = root.querySelector('[data-es-range]');
      var thumb = root.querySelector('[data-es-thumb]');
      var bubble = root.querySelector('[data-es-bubble]');
      var bubbleText = root.querySelector('[data-es-bubble-text]');
      var placeBtn = root.querySelector('[data-act="place"]');
      var thumbBtn = root.querySelector('[data-act="thumb"]');
      var stepBtn = root.querySelector('[data-act="step"]');
      var reduce = V.reduced();

      var lo = 0, hi = 100, span = 100;
      var step = 0, thickness = 6, activeThickness = 12, restOpacity = 0.7;
      var maxStretch = 50, bounce = 0.5, jumpToClick = true, place = 'top', showThumb = true;
      var current = 40;
      var m = { p: 0.4, vp: 0, target: 0.4, s: 0, vs: 0, side: 1, held: false, a: 0, va: 0, goal: 0, length: 0, dragging: false, hovered: false, focused: false, raf: 0, last: 0 };
      var drag = null, alive = true;

      function label(v) { return String(Math.round(v)); }
      function applyTheme(t) {
        el.style.setProperty('--es-range', t.accentCss);
        el.style.setProperty('--es-fill-content', V.luma(t.accent) > 0.56 ? 'rgba(18,15,23,0.9)' : 'rgba(255,255,255,0.96)');
      }
      applyTheme(V.theme());
      var stopTheme = V.watchTheme(applyTheme);

      function snap(raw) {
        var next = V.clamp(raw, lo, hi);
        if (step) next = V.clamp(lo + Math.round((next - lo) / step) * step, lo, hi);
        return Number(next.toFixed(10));
      }

      function paint() {
        var thick = thickness + (activeThickness - thickness) * m.a;
        track.style.height = thick.toFixed(2) + 'px';
        track.style.setProperty('--es-reveal', V.clamp((thick - 14) / 10, 0, 1).toFixed(3));
        var length = Math.max(1, m.length);
        var along = 1 + m.s / length;
        var across = 1 - 0.22 * V.clamp(m.s / Math.max(1, maxStretch), -1, 1);
        var atEnd = m.side > 0;
        track.style.transformOrigin = atEnd ? '0% 50%' : '100% 50%';
        var scaleX = along, scaleY = across;
        track.style.transform = 'scale(' + scaleX.toFixed(4) + ', ' + scaleY.toFixed(4) + ')';
        track.style.setProperty('--es-unscale', 'scale(' + (1 / scaleX).toFixed(4) + ', ' + (1 / scaleY).toFixed(4) + ')');
        var p = V.clamp(m.p, 0, 1);
        var from = (Math.min(0, p) * 100).toFixed(3);
        var to = ((1 - Math.max(0, p)) * 100).toFixed(3);
        var round = (thick / 2).toFixed(2);
        range.style.clipPath = 'inset(0 ' + to + '% 0 ' + from + '% round ' + round + 'px)';
        var position = atEnd ? p * length * along : length - (1 - p) * length * along;
        var shift = 'translate3d(' + position.toFixed(2) + 'px, 0, 0)';
        thumb.style.transform = shift + ' scale(' + (1 + 0.12 * m.a).toFixed(3) + ')';
        if (place === 'bubble') {
          bubble.style.transform = shift + ' translate(-50%, 0) scale(' + (0.7 + 0.3 * m.a).toFixed(3) + ')';
          bubble.style.opacity = V.clamp(m.a * 1.4 - 0.2, 0, 1).toFixed(3);
        }
        var startShift = atEnd ? 0 : m.s;
        var endShift = atEnd ? m.s : 0;
        var iconScale = (1 + 0.08 * m.a).toFixed(3);
        startIcon.style.transform = 'translate3d(' + (-startShift).toFixed(2) + 'px, 0, 0) scale(' + iconScale + ')';
        endIcon.style.transform = 'translate3d(' + endShift.toFixed(2) + 'px, 0, 0) scale(' + iconScale + ')';
        body.style.opacity = restOpacity < 1 ? (restOpacity + (1 - restOpacity) * m.a).toFixed(3) : '';
      }

      function frame(now) {
        m.raf = 0;
        if (!alive) return;
        var elapsed = V.clamp((now - m.last) / 1000, 0, 1 / 20);
        m.last = now;
        if (reduce) {
          m.p = m.target; m.vp = 0;
          if (!m.held) { m.s = 0; m.vs = 0; }
          m.a = m.goal; m.va = 0;
        } else {
          var steps = Math.max(1, Math.ceil(elapsed / (1 / 240)));
          var dt = elapsed / steps;
          var fillOmega = TAU / (m.dragging ? 0.09 : 0.3);
          var fillZeta = m.dragging ? 1 : 0.86;
          var stretchOmega = TAU / 0.42;
          var stretchZeta = 1 - 0.9 * bounce;
          var activeOmega = TAU / 0.32;
          for (var i = 0; i < steps; i++) {
            m.vp += (-fillOmega * fillOmega * (m.p - m.target) - 2 * fillZeta * fillOmega * m.vp) * dt;
            m.p += m.vp * dt;
            if (!m.held) {
              m.vs += (-stretchOmega * stretchOmega * m.s - 2 * stretchZeta * stretchOmega * m.vs) * dt;
              m.s += m.vs * dt;
            }
            m.va += (-activeOmega * activeOmega * (m.a - m.goal) - 2 * 0.9 * activeOmega * m.va) * dt;
            m.a += m.va * dt;
          }
        }
        var settled = Math.abs(m.p - m.target) < 0.0004 && Math.abs(m.vp) < 0.002 &&
          (m.held || (Math.abs(m.s) < 0.05 && Math.abs(m.vs) < 0.5)) &&
          Math.abs(m.a - m.goal) < 0.002 && Math.abs(m.va) < 0.005;
        if (settled) {
          m.p = m.target; m.vp = 0; m.a = m.goal; m.va = 0;
          if (!m.held) { m.s = 0; m.vs = 0; }
        }
        paint();
        if (!settled || m.dragging) m.raf = requestAnimationFrame(frame);
      }
      function kick() {
        if (m.raf || !alive) return;
        m.last = performance.now();
        m.raf = requestAnimationFrame(frame);
      }
      function refreshGoal() {
        m.goal = (m.hovered && true) || m.dragging || m.focused ? 1 : 0;
        kick();
      }
      function pulse(side) {
        if (reduce) return;
        var icon = (side > 0 ? endIcon : startIcon).querySelector('.v9-es-icon-inner');
        if (icon && icon.animate) {
          icon.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
            { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
        }
      }
      function bump(side) {
        if (!maxStretch || m.held || Math.abs(m.vs) > 40 || Math.abs(m.s) > 2) return;
        m.side = side;
        m.vs = maxStretch * 5.5;
        pulse(side);
        kick();
      }
      function commit(next) {
        m.target = (next - lo) / span;
        kick();
        if (next === current) return;
        current = next;
        var text = label(next);
        valueEl.textContent = text;
        bubbleText.textContent = text;
        hit.setAttribute('aria-valuenow', String(next));
        hit.setAttribute('aria-valuetext', text);
        if (out) out('elastic_slider · ' + text);
      }

      function measure() {
        m.length = hit.clientWidth;
        paint();
      }
      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
      if (ro) ro.observe(hit);

      function along(e) {
        var r = hit.getBoundingClientRect();
        return e.clientX - r.left;
      }
      function follow(e) {
        if (!drag) return;
        var length = Math.max(1, m.length);
        var position = along(e);
        var fraction = drag.from === null ? position / length : drag.from + (position - drag.origin) / length;
        var over = fraction < 0 ? -fraction * length : fraction > 1 ? (fraction - 1) * length : 0;
        if (over > 0 && maxStretch > 0) {
          var side = fraction < 0 ? -1 : 1;
          if (!m.held || m.side !== side) pulse(side);
          m.held = true;
          m.side = side;
          m.s = rubber(over, maxStretch);
          m.vs = 0;
          kick();
        } else if (m.held) {
          m.held = false;
          kick();
        }
        commit(snap(lo + V.clamp(fraction, 0, 1) * span));
      }
      function onDown(e) {
        if (e.button !== 0) return;
        try { hit.setPointerCapture(e.pointerId); } catch (err) {}
        drag = { id: e.pointerId, origin: along(e), from: jumpToClick ? null : m.target };
        m.dragging = true;
        hit.setAttribute('data-dragging', '');
        refreshGoal();
        if (jumpToClick) commit(snap(lo + V.clamp(along(e) / Math.max(1, m.length), 0, 1) * span));
      }
      function onMove(e) {
        if (!drag || drag.id !== e.pointerId) return;
        follow(e);
      }
      function release() {
        if (!drag) return;
        drag = null;
        m.dragging = false;
        m.held = false;
        hit.removeAttribute('data-dragging');
        refreshGoal();
      }
      function onKey(e) {
        var unit = step || span / 100;
        var large = Math.max(unit, span / 10);
        var mult = e.shiftKey ? 5 : 1;
        var now = current;
        var keys = {
          ArrowRight: now + unit * mult, ArrowUp: now + unit * mult,
          ArrowLeft: now - unit * mult, ArrowDown: now - unit * mult,
          PageUp: now + large, PageDown: now - large,
          Home: lo, End: hi
        };
        if (!(e.key in keys)) return;
        e.preventDefault();
        var wanted = keys[e.key];
        var next = snap(wanted);
        if (next === now) { if (wanted !== now) bump(wanted > now ? 1 : -1); return; }
        commit(next);
      }
      function onEnter(e) {
        if (e.pointerType === 'touch') return;
        m.hovered = true;
        refreshGoal();
      }
      function onLeave() { m.hovered = false; refreshGoal(); }
      function onFocus() {
        var vis = false;
        try { vis = hit.matches(':focus-visible'); } catch (err) { vis = true; }
        m.focused = vis;
        refreshGoal();
      }
      function onBlur() { m.focused = false; refreshGoal(); }

      function onPlace() {
        place = place === 'top' ? 'bubble' : 'top';
        el.setAttribute('data-place', place);
        placeBtn.textContent = 'Value: ' + (place === 'top' ? 'Top' : 'Bubble');
        placeBtn.classList.toggle('on', place === 'bubble');
        if (place === 'top') bubble.style.opacity = '0';
        paint();
        if (out) out('elastic_slider → value ' + place);
      }
      function onThumb() {
        showThumb = !showThumb;
        thumb.style.display = showThumb ? '' : 'none';
        thumbBtn.textContent = 'Thumb: ' + (showThumb ? 'On' : 'Off');
        thumbBtn.classList.toggle('on', showThumb);
        if (out) out('elastic_slider → thumb ' + (showThumb ? 'on' : 'off'));
      }
      function onStep() {
        step = step ? 0 : 10;
        stepBtn.textContent = 'Stepped: ' + (step ? 'On ×10' : 'Off');
        stepBtn.classList.toggle('on', !!step);
        if (step) { commit(snap(current)); renderTicks(); }
        if (out) out('elastic_slider → stepped ' + (step ? 'on' : 'off'));
      }
      function renderTicks() {
        var marks = [].slice.call(track.querySelectorAll(':scope > .v9-es-tick'));
        var count = step ? Math.round(span / step) : 10;
        marks.forEach(function (t, i) {
          var frac = step ? (i + 1) / (count + 1) : (i + 1) / 10;
          t.style.left = (frac * 100).toFixed(2) + '%';
        });
        var fillMarks = [].slice.call(range.querySelectorAll('.v9-es-tick'));
        fillMarks.forEach(function (t, i) { t.style.left = marks[i].style.left; });
      }

      hit.addEventListener('pointerdown', onDown);
      hit.addEventListener('pointermove', onMove);
      hit.addEventListener('pointerup', release);
      hit.addEventListener('pointercancel', release);
      hit.addEventListener('lostpointercapture', release);
      hit.addEventListener('keydown', onKey);
      hit.addEventListener('focus', onFocus);
      hit.addEventListener('blur', onBlur);
      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointerleave', onLeave);
      placeBtn.addEventListener('click', onPlace);
      thumbBtn.addEventListener('click', onThumb);
      stepBtn.addEventListener('click', onStep);

      measure();
      m.p = m.target = (current - lo) / span;
      valueEl.textContent = label(current);
      bubbleText.textContent = label(current);
      hit.setAttribute('aria-valuenow', String(current));
      hit.setAttribute('aria-valuetext', label(current));
      paint();

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(m.raf);
        stopTheme();
        if (ro) ro.disconnect();
      };
    }
  };
})();
