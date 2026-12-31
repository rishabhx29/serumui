/* SerumUI — Round 09 demo: Scrub Field
 * Ported from React Bits (ScrubField) via reactbits.dev (MIT).
 * A compact numeric input you drag sideways to scrub: it bends past its
 * bounds with a rubber-band lean, shows a live delta chip, and lets you type
 * an exact value by clicking. Shift drags coarse, Alt drags fine. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var GRIP = '<svg width="9" height="14" viewBox="0 0 9 14" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.25"/><circle cx="7" cy="2" r="1.25"/><circle cx="2" cy="7" r="1.25"/><circle cx="7" cy="7" r="1.25"/><circle cx="2" cy="12" r="1.25"/><circle cx="7" cy="12" r="1.25"/></svg>';
  var SENSITIVITY = 2, RUBBER_REACH = 8, LEAN = 4, COARSE = 10, FINE = 0.1, RETURN_MS = 300;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function decimalsOf(n) {
    var s = String(n), i = s.indexOf('.');
    return i < 0 ? 0 : s.length - i - 1;
  }

  function fieldHTML(cfg, idx) {
    var id = 'v9-sf-' + cfg.key;
    return '<div class="v9-sf" data-sf="' + cfg.key + '" data-dirty="false" data-dragging="false" data-typing="false" data-over="false" style="--sf-w:' + (cfg.width || 152) + 'px">' +
      '<span class="v9-sf-track" aria-hidden="true"><span class="v9-sf-fill" data-sf-fill></span></span>' +
      '<label class="v9-sf-handle" data-sf-handle for="' + id + '">' + GRIP + cfg.label + '</label>' +
      '<input id="' + id + '" class="v9-sf-input" data-sf-input type="text" inputmode="decimal" role="spinbutton" autocomplete="off" spellcheck="false" aria-valuenow="' + cfg.value + '" aria-valuemin="' + cfg.min + '" aria-valuemax="' + cfg.max + '" aria-valuetext="' + cfg.value + ' ' + cfg.suffix + '" value="' + cfg.value + '">' +
      '<span class="v9-sf-suffix" aria-hidden="true">' + cfg.suffix + '</span>' +
      '<span class="v9-sf-ghost" data-sf-ghost aria-hidden="true"></span>' +
    '</div>';
  }

  window.V04_DEMOS.scrub_field = {
    html: function () {
      var cfgs = [
        { key: 'radius', label: 'Radius', value: 24, min: 0, max: 48, suffix: 'px', width: 150 },
        { key: 'size', label: 'Size', value: 92, min: 56, max: 140, suffix: 'px', width: 140 },
        { key: 'glow', label: 'Glow', value: 26, min: 0, max: 60, suffix: 'px', width: 136 }
      ];
      var fields = '';
      for (var i = 0; i < cfgs.length; i++) fields += fieldHTML(cfgs[i], i);
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene">' +
            '<div class="v9-sf-demo">' +
              '<div class="v9-sf-swatch">' +
                '<div class="v9-sf-shape" data-sf-shape></div>' +
                '<div class="v9-sf-meta">' +
                  '<b>Shape tokens</b>' +
                  '<span data-sf-echo>border-radius: 24px · size: 92px · glow: 26px</span>' +
                '</div>' +
              '</div>' +
              '<div class="v9-sf-row">' + fields + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Scrub field controls">' +
            '<span class="v9-dock-label">Scrub field</span>' +
            '<button type="button" data-act="reset">Reset tokens</button>' +
            '<button type="button" data-act="ping">Nudge size</button>' +
          '</div>' +
          '<p class="v9-hint">Drag any chip sideways to scrub its value. <kbd class="v9-kbd">Shift</kbd> scrubs ×10, <kbd class="v9-kbd">Alt</kbd> scrubs fine. Click once to type an exact number; <kbd class="v9-kbd">Esc</kbd> cancels a drag.</p>' +
          '<p class="v9-readout" data-out>scrub_field · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var shape = root.querySelector('[data-sf-shape]');
      var echo = root.querySelector('[data-sf-echo]');
      var resetBtn = root.querySelector('[data-act="reset"]');
      var pingBtn = root.querySelector('[data-act="ping"]');
      var alive = true;

      function makeField(el, cfg) {
        var input = el.querySelector('[data-sf-input]');
        var fill = el.querySelector('[data-sf-fill]');
        var ghost = el.querySelector('[data-sf-ghost]');
        var handle = el.querySelector('[data-sf-handle]');
        var baseDecimals = decimalsOf(cfg.step || 1);
        var fineDecimals = Math.min(6, baseDecimals + decimalsOf(FINE));
        var reach = (RUBBER_REACH / 100) * Math.max(cfg.max - cfg.min, Number.EPSILON);

        var value = cfg.value;
        var display = { x: value, target: value, v: 0, raf: 0, on: false, last: 0 };
        var dragging = false, typing = false, draft = null, drag = null, escFn = null, movedFlag = false;

        function fmt(v) {
          var scaled = v * Math.pow(10, baseDecimals);
          return v.toFixed(Math.abs(scaled - Math.round(scaled)) < 1e-6 ? baseDecimals : fineDecimals);
        }
        function signed(d) { return (d < 0 ? '\u2212' : '+') + fmt(Math.abs(d)); }
        function bend(raw) { return reach ? Math.sign(raw) * reach * Math.log1p(Math.abs(raw) / reach) : 0; }
        function unbend(over) { return reach ? Math.sign(over) * reach * Math.expm1(Math.abs(over) / reach) : 0; }
        function toShown(raw) { var c = clamp(raw, cfg.min, cfg.max); return c + bend(raw - c); }
        function toRaw(shown) { var c = clamp(shown, cfg.min, cfg.max); return c + unbend(shown - c); }
        function multOf(e) { return e.shiftKey ? COARSE : e.altKey ? FINE : 1; }

        function applyDisplay(d) {
          if (!typing) input.value = fmt(d);
          el.setAttribute('data-over', d < cfg.min || d > cfg.max ? 'true' : 'false');
          var c = clamp(d, cfg.min, cfg.max);
          var lean = reduce || !reach ? 0 : clamp((d - c) / reach, -1, 1) * LEAN;
          el.style.transform = 'translateX(' + lean.toFixed(2) + 'px)';
          fill.style.width = (((c - cfg.min) / Math.max(cfg.max - cfg.min, Number.EPSILON)) * 100).toFixed(2) + '%';
        }
        function syncAria() {
          input.setAttribute('aria-valuenow', String(value));
          input.setAttribute('aria-valuetext', fmt(value) + ' ' + cfg.suffix);
          el.setAttribute('data-dirty', value !== cfg.value ? 'true' : 'false');
        }
        function commit(raw) {
          var rounded = clamp(Number(raw.toFixed(fineDecimals)), cfg.min, cfg.max);
          el.setAttribute('data-dirty', rounded !== cfg.value ? 'true' : 'false');
          if (rounded === value) return;
          value = rounded;
          syncAria();
          if (cfg.onChange) cfg.onChange(value);
          if (out) out('scrub_field · ' + cfg.key + ' ' + fmt(value) + cfg.suffix);
        }

        function stopSpring() { if (display.raf) cancelAnimationFrame(display.raf); display.raf = 0; display.on = false; }
        function springTo(target) {
          stopSpring();
          if (reduce) { display.x = target; display.v = 0; applyDisplay(target); return; }
          display.target = target; display.v = 0; display.on = true; display.last = performance.now();
          var omega = (2 * Math.PI / (RETURN_MS / 1000)) * 0.9;
          function frame(now) {
            display.raf = 0;
            if (!alive || !display.on) return;
            var left = clamp((now - display.last) / 1000, 0, 1 / 20);
            display.last = now;
            while (left > 1e-6) {
              var h = Math.min(left, 1 / 300);
              var a = -omega * omega * (display.x - display.target) - 2 * omega * display.v;
              display.v += a * h;
              display.x += display.v * h;
              left -= h;
            }
            if (Math.abs(display.x - display.target) < 0.002 && Math.abs(display.v) < 0.02) {
              display.x = display.target; display.v = 0; display.on = false;
              applyDisplay(display.x);
              return;
            }
            applyDisplay(display.x);
            display.raf = requestAnimationFrame(frame);
          }
          display.raf = requestAnimationFrame(frame);
        }
        function jumpDisplay(next) {
          stopSpring();
          display.x = next; display.v = 0;
          applyDisplay(next);
        }

        function leaveTyping() {
          typing = false;
          draft = null;
          el.setAttribute('data-typing', 'false');
          input.value = fmt(value);
        }
        function onDown(e) {
          if (dragging || e.button !== 0 || typing) return;
          if (e.pointerType !== 'touch') e.preventDefault();
          stopSpring();
          movedFlag = false;
          drag = {
            id: e.pointerId, x: e.clientX, raw: toRaw(display.x), mult: multOf(e), moved: false,
            before: value, slack: e.pointerType === 'touch' ? 8 : 3, left: el.getBoundingClientRect().left
          };
          try { el.setPointerCapture(e.pointerId); } catch (err) {}
          escFn = function (ev) { if (ev.key === 'Escape') end(true); };
          window.addEventListener('keydown', escFn);
        }
        function onMove(e) {
          var g = drag;
          if (!g || e.pointerId !== g.id) return;
          if (!g.moved) {
            if (Math.abs(e.clientX - g.x) < g.slack) return;
            g.moved = true;
            movedFlag = true;
            g.x = e.clientX;
            dragging = true;
            el.setAttribute('data-dragging', 'true');
            document.documentElement.style.cursor = 'ew-resize';
          }
          var m = multOf(e);
          if (m !== g.mult) {
            g.mult = m;
            g.raw = toRaw(display.x);
            g.x = e.clientX;
          }
          var raw = g.raw + Math.round((e.clientX - g.x) / SENSITIVITY) * (cfg.step || 1) * m;
          var shown = toShown(raw);
          display.x = shown; display.v = 0;
          applyDisplay(shown);
          commit(clamp(raw, cfg.min, cfg.max));
          ghost.style.translate = 'calc(' + (e.clientX - g.left) + 'px - 50%) -100%';
          ghost.textContent = signed(shown - g.before);
        }
        function end(cancel) {
          var g = drag;
          if (!g) return;
          drag = null;
          dragging = false;
          el.setAttribute('data-dragging', 'false');
          document.documentElement.style.cursor = '';
          if (escFn) { window.removeEventListener('keydown', escFn); escFn = null; }
          if (cancel) {
            commit(g.before);
            jumpDisplay(g.before);
            return;
          }
          if (!g.moved) {
            input.focus();
            return;
          }
          var bound = clamp(display.x, cfg.min, cfg.max);
          if (display.x !== bound) springTo(bound);
          if (value !== g.before) syncAria();
        }
        function onUp(e) { end(false); }
        function onCancel(e) { end(true); }
        function onFocus() {
          typing = true;
          draft = input.value;
          el.setAttribute('data-typing', 'true');
          input.select();
        }
        function onInput() {
          typing = true;
          draft = input.value;
        }
        function onKey(e) {
          var typed = draft !== null && String(draft).trim() !== '' ? Number(draft) : NaN;
          var from = isNaN(typed) ? value : typed;
          var deltas = {
            ArrowUp: (cfg.step || 1) * multOf(e), ArrowDown: -(cfg.step || 1) * multOf(e),
            PageUp: (cfg.step || 1) * COARSE, PageDown: -(cfg.step || 1) * COARSE
          };
          var delta = deltas[e.key];
          if (delta !== undefined || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            leaveTyping();
            commit(delta !== undefined ? from + delta : e.key === 'Home' ? cfg.min : cfg.max);
            jumpDisplay(value);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            input.blur();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            leaveTyping();
            input.blur();
          }
        }
        function onBlur() {
          var n = !typing || draft === null ? NaN : parseFloat(String(draft).replace(/[^\d.-]/g, ''));
          if (!isNaN(n)) commit(n);
          leaveTyping();
          jumpDisplay(value);
        }
        function onHandleClick(e) { if (movedFlag) { e.preventDefault(); movedFlag = false; } }

        el.addEventListener('pointerdown', onDown);
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onCancel);
        el.addEventListener('lostpointercapture', onCancel);
        input.addEventListener('focus', onFocus);
        input.addEventListener('input', onInput);
        input.addEventListener('keydown', onKey);
        input.addEventListener('blur', onBlur);
        handle.addEventListener('click', onHandleClick);

        applyDisplay(value);
        syncAria();

        return {
          cfg: cfg,
          get value() { return value; },
          set: function (next) {
            commit(next);
            jumpDisplay(value);
            input.value = fmt(value);
          },
          destroy: function () {
            stopSpring();
            if (escFn) window.removeEventListener('keydown', escFn);
            document.documentElement.style.cursor = '';
          }
        };
      }

      var fields = [];
      function onChange() {
        var rad = fields[0].value, siz = fields[1].value, glow = fields[2].value;
        shape.style.borderRadius = rad + 'px';
        shape.style.width = siz + 'px';
        shape.style.height = siz + 'px';
        shape.style.boxShadow = '0 16px ' + (glow + 14) + 'px -14px rgba(0,0,0,0.75), 0 0 ' + glow + 'px color-mix(in srgb, var(--accent) ' + Math.round(glow * 0.8) + '%, transparent)';
        echo.textContent = 'border-radius: ' + rad + 'px · size: ' + siz + 'px · glow: ' + glow + 'px';
      }
      var els = Array.prototype.slice.call(root.querySelectorAll('[data-sf]'));
      var cfgs = [
        { key: 'radius', label: 'Radius', value: 24, min: 0, max: 48, suffix: 'px', step: 1 },
        { key: 'size', label: 'Size', value: 92, min: 56, max: 140, suffix: 'px', step: 1 },
        { key: 'glow', label: 'Glow', value: 26, min: 0, max: 60, suffix: 'px', step: 1 }
      ];
      for (var i = 0; i < els.length; i++) {
        var c = cfgs[i];
        c.onChange = onChange;
        fields.push(makeField(els[i], c));
      }
      onChange();

      function onReset() {
        fields[0].set(24); fields[1].set(92); fields[2].set(26);
        onChange();
        if (out) out('scrub_field → reset');
      }
      function onPing() {
        var next = fields[1].value >= 120 ? 72 : fields[1].value + 16;
        fields[1].set(next);
        onChange();
      }
      resetBtn.addEventListener('click', onReset);
      pingBtn.addEventListener('click', onPing);

      return function cleanup() {
        alive = false;
        fields.forEach(function (f) { f.destroy(); });
      };
    }
  };
})();
