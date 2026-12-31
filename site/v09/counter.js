/* SerumUI — Round 09 demo: Counter
 * Ported from React Bits (Counter) via reactbits.dev (MIT).
 * An odometer-style number: every digit is a ten-numeral strip driven by one
 * damped spring (with optional motion blur), and inserted/removed digits fade
 * and slide their width in and out. Built on Intl.NumberFormat parts. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var TAU = Math.PI * 2;
  var NUMERIC = { integer: 1, group: 1, decimal: 1, fraction: 1 };
  var uidSeq = 0;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function mod(v, b) { return ((v % b) + b) % b; }
  function wrap(off) { return mod(off + 5, 10) - 5; }
  function stepBetween(from, to, dir) {
    var up = mod(to - from, 10);
    if (dir === 'up') return up;
    if (dir === 'down') return up === 0 ? 0 : up - 10;
    return up > 5 ? up - 10 : up;
  }
  function makeFormatter(locale, options) {
    try { return new Intl.NumberFormat(locale, options); }
    catch (err) { return new Intl.NumberFormat('en-US', options); }
  }
  function digitsFor(fmt) {
    var ro = fmt.resolvedOptions();
    var plain = makeFormatter(ro.locale, { numberingSystem: ro.numberingSystem, useGrouping: false });
    var out = [];
    for (var i = 0; i < 10; i++) out.push(plain.format(i));
    return out;
  }
  function slotsFor(fmt, digits, value) {
    var parts = fmt.formatToParts(value);
    var first = -1, last = -1, place = 0, fraction = 0, counts = {}, slots = [];
    parts.forEach(function (part, index) {
      if (!NUMERIC[part.type]) return;
      if (first < 0) first = index;
      last = index;
      if (part.type === 'integer') place += Array.from(part.value).length;
    });
    parts.forEach(function (part, index) {
      if (part.type === 'integer' || part.type === 'fraction') {
        Array.from(part.value).forEach(function (ch) {
          var digit = Math.max(0, digits.indexOf(ch));
          if (part.type === 'integer') {
            place -= 1;
            slots.push({ key: 'i' + place, kind: 'digit', digit: digit, text: '', rank: -2 * place });
          } else {
            slots.push({ key: 'f' + fraction, kind: 'digit', digit: digit, text: '', rank: 1 + fraction });
            fraction += 1;
          }
        });
      } else if (part.type === 'group') {
        slots.push({ key: 'g' + place, kind: 'symbol', digit: 0, text: part.value, rank: 1 - 2 * place });
      } else if (part.type === 'decimal') {
        slots.push({ key: 'd', kind: 'symbol', digit: 0, text: part.value, rank: 0.5 });
      } else {
        var before = first < 0 || index < first;
        var name = (before ? 'p' : 's') + '-' + part.type;
        counts[name] = (counts[name] || 0) + 1;
        slots.push({
          key: name + '-' + counts[name], kind: 'symbol', digit: 0, text: part.text || part.value,
          rank: before ? -10000 - (first - index) : 10000 + (index - last)
        });
      }
    });
    return slots;
  }
  function makeItem(slot, pos, shown) {
    return {
      kind: slot.kind, rank: slot.rank, pos: pos, vel: 0, target: pos,
      shown: shown, shownVel: 0, shownTarget: shown, wait: 0, exiting: false,
      natural: 0, el: null, numerals: null, strip: null, blur: null, filter: '', blurred: false
    };
  }

  window.V04_DEMOS.counter = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene">' +
            '<div class="v9-c-card">' +
              '<div class="v9-c-head"><span class="v9-c-kicker">REQUESTS &middot; THIS MONTH</span><span class="v9-c-live"><i></i>LIVE</span></div>' +
              '<span class="v9-c" data-c style="--c-fade:0.3em;--c-gap:0px;--c-pad:0px"><span class="v9-c-sr" data-c-sr>128,490</span><span class="v9-c-row" data-c-row aria-hidden="true"></span><span class="v9-c-measure" data-c-measure aria-hidden="true"></span></span>' +
              '<div class="v9-c-foot"><b data-c-delta>+3.8%</b><span data-c-note>vs. last month &middot; updated just now</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Counter controls">' +
            '<span class="v9-dock-label">Counter</span>' +
            '<button type="button" data-act="add128">+ 128</button>' +
            '<button type="button" data-act="add1240">+ 1,240</button>' +
            '<button type="button" data-act="sub560">&minus; 560</button>' +
            '<button type="button" data-act="reset">Reset</button>' +
          '</div>' +
          '<p class="v9-hint">Step the figure and watch each column roll on its own spring &mdash; digits that appear slide their width in, digits that leave fade out. <kbd class="v9-kbd">Space</kbd> adds 1,240.</p>' +
          '<p class="v9-readout" data-out>counter &middot; 128,490</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var uid = 'v9c' + (++uidSeq);
      var el = root.querySelector('[data-c]');
      var rowEl = root.querySelector('[data-c-row]');
      var measureEl = root.querySelector('[data-c-measure]');
      var srEl = root.querySelector('[data-c-sr]');
      var deltaEl = root.querySelector('[data-c-delta]');
      var noteEl = root.querySelector('[data-c-note]');
      var alive = true;

      var base = 128490;
      var value = base;
      var formatter = makeFormatter('en-US', {});
      var digits = digitsFor(formatter);
      var settings = { direction: 'auto', duration: 0.7, bounce: 0.2, stagger: 0.04, motionBlur: !V.reduced(), tabular: true };
      var engine = { items: new Map(), raf: 0, last: 0, ready: false, value: value, widths: [], em: 16 };
      var list = [];
      var introDone = false;

      function measureDigits() {
        engine.widths = Array.prototype.map.call(measureEl.children, function (ch) { return ch.getBoundingClientRect().width; });
        engine.em = parseFloat(getComputedStyle(el).fontSize) || 16;
      }

      function paint(item) {
        var node = item.el;
        if (!node) return;
        var shown = clamp(item.shown, 0, 1);
        var resting = item.pos === item.target && item.vel === 0;
        if (item.kind === 'digit') {
          if (item.numerals) {
            for (var n = 0; n < item.numerals.length; n++) {
              item.numerals[n].style.transform = 'translateY(' + (wrap(n - item.pos) * 100).toFixed(3) + '%)';
            }
          }
          if (shown >= 1 && (settings.tabular || resting)) {
            node.style.width = '';
          } else {
            var at = mod(item.pos, 10);
            var low = Math.floor(at);
            var from = engine.widths[low % 10] || 0;
            var to = engine.widths[(low + 1) % 10];
            if (to == null) to = from;
            node.style.width = ((from + (to - from) * (at - low)) * shown).toFixed(2) + 'px';
          }
          if (item.blur && item.strip) {
            var radius = settings.motionBlur ? clamp((Math.abs(item.vel) - 3) * 0.006, 0, 0.09) * engine.em : 0;
            if (radius > 0.25) {
              item.blur.setAttribute('stdDeviation', '0 ' + radius.toFixed(2));
              if (!item.blurred) {
                item.strip.style.filter = 'url(#' + item.filter + ')';
                item.blurred = true;
              }
            } else if (item.blurred) {
              item.strip.style.filter = '';
              item.blurred = false;
            }
          }
        } else {
          node.style.width = shown >= 1 ? '' : (item.natural * shown).toFixed(2) + 'px';
        }
        node.style.setProperty('--c-shown', shown >= 1 ? '' : shown.toFixed(3));
      }

      function rebuild() {
        var html = '';
        list.forEach(function (slot) {
          if (slot.kind === 'digit') {
            var nums = '';
            for (var n = 0; n < 10; n++) {
              nums += '<span class="v9-c-numeral" data-numeral style="transform:translateY(' + (wrap(n - slot.start) * 100) + '%)">' + digits[n] + '</span>';
            }
            var fid = uid + '-' + slot.key.replace(/[^a-zA-Z0-9]/g, '_');
            html += '<span class="v9-c-digit" data-slot="' + slot.key + '">' +
              '<span class="v9-c-sizer">' + digits[slot.digit] + '</span>' +
              '<span class="v9-c-window"><span class="v9-c-strip" data-strip>' + nums + '</span></span>' +
              (settings.motionBlur ? '<svg class="v9-c-blur" aria-hidden="true"><filter id="' + fid + '" x="-10%" y="-50%" width="120%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"></feGaussianBlur></filter></svg>' : '') +
            '</span>';
          } else {
            html += '<span class="v9-c-symbol" data-slot="' + slot.key + '"><span class="v9-c-symbol-text">' + slot.text + '</span></span>';
          }
        });
        rowEl.innerHTML = html;

        var nodes = rowEl.querySelectorAll('[data-slot]');
        for (var i = 0; i < nodes.length; i++) {
          var node = nodes[i];
          var item = engine.items.get(node.getAttribute('data-slot'));
          if (!item) continue;
          item.el = node;
          if (item.kind === 'digit') {
            item.numerals = node.querySelectorAll('[data-numeral]');
            item.strip = node.querySelector('[data-strip]');
            item.blur = node.querySelector('feGaussianBlur');
            var f = node.querySelector('filter');
            item.filter = f ? f.id : '';
            if (!item.blur && item.strip) item.strip.style.filter = '';
            item.blurred = !!(item.blur && item.strip && item.strip.style.filter);
          } else {
            var first = node.firstElementChild;
            item.natural = first ? first.getBoundingClientRect().width : 0;
          }
          paint(item);
        }
      }

      function stepItem(item, elapsed, reduced) {
        if (reduced) {
          item.wait = 0; item.pos = item.target; item.vel = 0;
          item.shown = item.shownTarget; item.shownVel = 0;
          return;
        }
        var omega = TAU / settings.duration;
        var zeta = 1 - settings.bounce;
        var presence = TAU / (settings.duration * 0.85);
        var left = elapsed;
        if (item.wait > 0) {
          var used = Math.min(item.wait, left);
          item.wait -= used;
          left -= used;
        }
        if (left > 0) {
          var steps = Math.ceil(left * 240);
          var dt = left / steps;
          for (var i = 0; i < steps; i++) {
            item.vel += (-omega * omega * (item.pos - item.target) - 2 * zeta * omega * item.vel) * dt;
            item.pos += item.vel * dt;
            item.shownVel += (-presence * presence * (item.shown - item.shownTarget) - 2 * presence * item.shownVel) * dt;
            item.shown += item.shownVel * dt;
          }
        }
      }

      function frame(now) {
        engine.raf = 0;
        if (!alive) return;
        var elapsed = clamp((now - engine.last) / 1000, 0, 1 / 20);
        engine.last = now;
        var reduced = V.reduced();
        var busy = false;
        var done = [];
        engine.items.forEach(function (item, key) {
          stepItem(item, elapsed, reduced);
          var settled = item.wait <= 0 &&
            Math.abs(item.pos - item.target) < 0.002 && Math.abs(item.vel) < 0.02 &&
            Math.abs(item.shown - item.shownTarget) < 0.002 && Math.abs(item.shownVel) < 0.02;
          if (settled) {
            item.target = mod(Math.round(item.target), 10);
            item.pos = item.target; item.vel = 0;
            item.shown = item.shownTarget; item.shownVel = 0;
            if (item.exiting) done.push(key);
          } else {
            busy = true;
          }
          paint(item);
        });
        if (done.length) {
          done.forEach(function (key) { engine.items.delete(key); });
          list = list.filter(function (slot) { return done.indexOf(slot.key) < 0; });
          rebuild();
        }
        if (busy) {
          engine.raf = requestAnimationFrame(frame);
        }
      }

      function kick() {
        if (engine.raf || !alive) return;
        engine.last = performance.now();
        engine.raf = requestAnimationFrame(frame);
      }

      function setValue(amount, animate) {
        var s = settings;
        var previous = engine.value;
        engine.value = amount;
        value = amount;
        var slots = slotsFor(formatter, digits, amount);
        var label = formatter.format(amount);
        srEl.textContent = label;
        if (!animate) {
          s.direction = 'auto';
          engine.items.clear();
          slots.forEach(function (slot) { engine.items.set(slot.key, makeItem(slot, slot.kind === 'digit' ? slot.digit : 0, 1)); });
          list = slots.map(function (slot) { return { key: slot.key, kind: slot.kind, digit: slot.digit, text: slot.text, start: slot.kind === 'digit' ? slot.digit : 0 }; });
          engine.ready = true;
          rebuild();
          return;
        }
        var trend = s.direction !== 'auto' ? s.direction
          : Math.abs(amount) > Math.abs(previous) ? 'up'
          : Math.abs(amount) < Math.abs(previous) ? 'down' : 'shortest';
        var next = {};
        slots.forEach(function (slot) { next[slot.key] = true; });
        var moving = [];
        slots.forEach(function (slot) {
          var item = engine.items.get(slot.key);
          if (!item) {
            item = makeItem(slot, 0, 0);
            engine.items.set(slot.key, item);
          }
          item.exiting = false;
          item.shownTarget = 1;
          item.rank = slot.rank;
          if (slot.kind !== 'digit') return;
          var step = stepBetween(mod(Math.round(item.target), 10), slot.digit, trend);
          if (step !== 0 || item.shown < 1) {
            item.target += step;
            moving.push(item);
          }
        });
        engine.items.forEach(function (item, key) {
          if (next[key] || item.exiting) return;
          item.exiting = true;
          item.shownTarget = 0;
          if (item.kind !== 'digit') return;
          item.target += stepBetween(mod(Math.round(item.target), 10), 0, trend);
          moving.push(item);
        });
        moving.sort(function (a, b) { return b.rank - a.rank; }).forEach(function (item, order) {
          item.wait = order * s.stagger;
        });
        engine.items.forEach(function (item, key) {
          if (item.kind !== 'symbol' || key.charAt(0) !== 'g') return;
          var owner = engine.items.get('i' + key.slice(1));
          if (owner && (owner.shown < 1 || owner.shownTarget < 1)) item.wait = owner.wait;
        });
        var known = {};
        list.forEach(function (slot) { known[slot.key] = slot; });
        var merged = slots.map(function (slot) {
          var prev = known[slot.key];
          return { key: slot.key, kind: slot.kind, digit: slot.digit, text: slot.text, start: prev ? prev.start : 0 };
        });
        list.forEach(function (slot) { if (!next[slot.key]) merged.push(slot); });
        list = merged;
        rebuild();
        kick();
      }

      function paintAll() {
        engine.items.forEach(function (item) { paint(item); });
      }

      engine.ready = true;
      measureEl.innerHTML = digits.map(function (d) { return '<span>' + d + '</span>'; }).join('');
      measureDigits();
      setValue(value, false);

      // Intro: roll every column in from one turn above the resting digit.
      function intro() {
        if (introDone || V.reduced() || !alive) return;
        introDone = true;
        var order = [];
        engine.items.forEach(function (item) {
          if (item.kind === 'digit' && !item.exiting) order.push(item);
        });
        order.sort(function (a, b) { return a.rank - b.rank; }).forEach(function (item, i) {
          item.target += 10;
          item.wait = i * settings.stagger;
        });
        kick();
      }
      var io = null;
      if (typeof IntersectionObserver === 'function') {
        io = new IntersectionObserver(function (entries) {
          if (entries.some(function (e) { return e.isIntersecting; })) {
            if (io) io.disconnect();
            io = null;
            intro();
          }
        }, { threshold: 0.5 });
        io.observe(el);
      } else {
        setTimeout(intro, 60);
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
        measureDigits();
        list.forEach(function (slot) {
          var item = engine.items.get(slot.key);
          if (item) paint(item);
        });
      }) : null;
      if (ro) ro.observe(measureEl);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive) { measureDigits(); paintAll(); } }).catch(function () {});

      // When a column finishes its roll, sync `start` so a later rebuild renders from the settled digit.
      function syncStarts() {
        list.forEach(function (slot) {
          if (slot.kind === 'digit') {
            var it = engine.items.get(slot.key);
            if (it && !it.exiting && Math.abs(it.shown - 1) < 0.01 && Math.abs(it.pos - it.target) < 0.01) slot.start = slot.digit;
          }
        });
      }

      function commit(next, note) {
        syncStarts();
        setValue(next, true);
        var pct = ((next - base) / base * 100);
        deltaEl.textContent = (pct >= 0 ? '+' : '\u2212') + Math.abs(pct).toFixed(1) + '%';
        noteEl.textContent = note || 'vs. last month \u00b7 updated just now';
        if (out) out('counter \u2192 ' + formatter.format(next));
      }

      var add128 = root.querySelector('[data-act="add128"]');
      var add1240 = root.querySelector('[data-act="add1240"]');
      var sub560 = root.querySelector('[data-act="sub560"]');
      var resetBtn = root.querySelector('[data-act="reset"]');
      add128.addEventListener('click', function () { commit(value + 128); });
      add1240.addEventListener('click', function () { commit(value + 1240); });
      sub560.addEventListener('click', function () { commit(value - 560); });
      resetBtn.addEventListener('click', function () { commit(base, 'vs. last month \u00b7 reset'); });

      function onKey(e) {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (e.code === 'Space') {
          e.preventDefault();
          commit(value + 1240);
        }
      }
      window.addEventListener('keydown', onKey);

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(engine.raf);
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        window.removeEventListener('keydown', onKey);
      };
    }
  };
})();
