/* SerumUI — Round 09 demo: Bounce Cards
 * Ported from React Bits (BounceCards) via reactbits.dev (MIT).
 * A fanned hand of cards that springs apart on hover and bounces on click. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PATTERN = [1, 0.5, -0.3, -1, 0.2, 0.75, -0.6, 0.35, -0.85, 0.1];

  function art(name, idx) {
    if (idx === 0) {
      return '<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<rect width="200" height="200" class="v9-bc-fill-accent"/>' +
        '<circle cx="100" cy="86" r="46" class="v9-bc-fill-bg"/>' +
        '<circle cx="100" cy="86" r="62" fill="none" class="v9-bc-stroke-bg" stroke-width="1.5" stroke-opacity=".5"/>' +
        '<rect x="0" y="128" width="200" height="72" class="v9-bc-fill-sunken"/>' +
        '<rect x="0" y="126" width="200" height="2" class="v9-bc-fill-text" fill-opacity=".5"/>' +
        '<text x="16" y="178" class="v9-bc-t-mono v9-bc-fill-text" font-size="11" letter-spacing="2">SOLSTICE</text>' +
        '<text x="184" y="178" text-anchor="end" class="v9-bc-t-mono v9-bc-fill-muted" font-size="9">01</text>' +
      '</svg>';
    }
    if (idx === 1) {
      var dots = '';
      for (var r = 0; r < 7; r++) for (var c = 0; c < 7; c++) {
        dots += '<circle cx="' + (28 + c * 24) + '" cy="' + (28 + r * 24) + '" r="' + (r === 3 && c === 3 ? 6 : 2.2) + '" class="v9-bc-fill-sunken" fill-opacity="' + (r === 3 && c === 3 ? 1 : 0.55) + '"/>';
      }
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<rect width="200" height="200" class="v9-bc-fill-warn"/>' + dots +
        '<text x="100" y="116" text-anchor="middle" class="v9-bc-t-serif v9-bc-fill-sunken" font-size="58">09</text>' +
      '</svg>';
    }
    if (idx === 2) {
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<rect width="200" height="200" class="v9-bc-fill-sunken"/>' +
        '<ellipse cx="100" cy="100" rx="76" ry="30" fill="none" class="v9-bc-stroke-link" stroke-width="2" transform="rotate(-24 100 100)"/>' +
        '<ellipse cx="100" cy="100" rx="58" ry="22" fill="none" class="v9-bc-stroke-text" stroke-width="1.4" stroke-opacity=".55" transform="rotate(28 100 100)"/>' +
        '<circle cx="100" cy="100" r="24" class="v9-bc-fill-link"/>' +
        '<circle cx="92" cy="92" r="8" class="v9-bc-fill-sunken" fill-opacity=".35"/>' +
        '<circle cx="158" cy="70" r="4" class="v9-bc-fill-warn"/>' +
        '<text x="16" y="182" class="v9-bc-t-mono v9-bc-fill-muted" font-size="9" letter-spacing="2">ORBIT</text>' +
      '</svg>';
    }
    if (idx === 3) {
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<rect width="200" height="200" class="v9-bc-fill-text"/>' +
        '<text x="16" y="70" class="v9-bc-t-serif v9-bc-fill-bg" font-size="84">Aa</text>' +
        '<path d="M18 96 H182" class="v9-bc-stroke-bg" stroke-width="2"/>' +
        '<text x="18" y="122" class="v9-bc-t-mono v9-bc-fill-bg" font-size="10" letter-spacing="1.5">EDITORIAL / GROTESK</text>' +
        '<text x="18" y="140" class="v9-bc-t-mono v9-bc-fill-bg" font-size="10" letter-spacing="1.5" fill-opacity=".55">SERIF / MONO</text>' +
        '<rect x="18" y="158" width="44" height="18" rx="9" class="v9-bc-fill-accent"/>' +
        '<text x="40" y="171" text-anchor="middle" class="v9-bc-t-mono v9-bc-fill-bg" font-size="8" letter-spacing="1">TYPE</text>' +
      '</svg>';
    }
    var bars = '';
    for (var i = 0; i < 9; i++) {
      bars += '<rect x="' + (-30 + i * 28) + '" y="-20" width="12" height="260" class="v9-bc-fill-' + (i % 3 === 1 ? 'ok' : 'accent') + '" fill-opacity="' + (0.55 + (i % 3) * 0.2) + '" transform="rotate(24 100 100)"/>';
    }
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<rect width="200" height="200" class="v9-bc-fill-raised"/>' + bars +
      '<circle cx="100" cy="100" r="34" class="v9-bc-fill-sunken"/>' +
      '<path d="M100 78 v20 l14 10" fill="none" class="v9-bc-stroke-text" stroke-width="3" stroke-linecap="round"/>' +
      '<text x="184" y="184" text-anchor="end" class="v9-bc-t-mono v9-bc-fill-text" font-size="9" letter-spacing="2">SIGNAL</text>' +
    '</svg>';
  }

  var CARDS = [
    { name: 'Solstice' }, { name: 'Halftone' }, { name: 'Orbit' }, { name: 'Editorial' }, { name: 'Signal' }
  ];

  window.V04_DEMOS.bounce_cards = {
    html: function () {
      var cards = '';
      for (var i = 0; i < CARDS.length; i++) {
        cards += '<div class="v9-bc-card" role="button" tabindex="0" aria-label="' + CARDS[i].name + ' card" data-bc-card="' + i + '">' + art(CARDS[i].name, i) + '</div>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-bc" data-bc>' + cards + '</div>' +
          '<div class="v9-dock" role="group" aria-label="Bounce cards controls">' +
            '<span class="v9-dock-label">Bounce cards</span>' +
            '<button type="button" data-act="spread">Spread: 72</button>' +
            '<button type="button" data-act="rotation">Rotation: 10°</button>' +
            '<button type="button" data-act="deal">Deal again</button>' +
          '</div>' +
          '<p class="v9-hint">Hover a card to push its neighbours aside with spring physics. Click a card to make it bounce.</p>' +
          '<p class="v9-readout" data-out>bounce_cards · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var host = root.querySelector('[data-bc]');
      var els = Array.prototype.slice.call(root.querySelectorAll('[data-bc-card]'));
      var spreadBtn = root.querySelector('[data-act="spread"]');
      var rotBtn = root.querySelector('[data-act="rotation"]');
      var dealBtn = root.querySelector('[data-act="deal"]');
      var reduce = V.reduced();
      var params = { spread: 72, rotation: 10, cardSize: 168, delay: 0.3, stagger: 0.07, bounciness: 0.7, pushDistance: 150, hoverScale: 1.06 };
      var spreads = [72, 92, 54], spreadIdx = 0;
      var rots = [10, 0, 16], rotIdx = 0;
      var count = els.length;
      var middle = (count - 1) / 2;
      var reach = Math.max(1, middle);
      var slots = [];
      var bodies = [];
      var state = { hovered: -1, time: 0, layer: -1 };
      var raf = 0, last = performance.now(), alive = true;

      function computeSlots() {
        slots = [];
        for (var i = 0; i < count; i++) {
          var offset = i - middle;
          slots.push({ x: offset * params.spread, y: 0, rotate: params.rotation * PATTERN[i % PATTERN.length] });
        }
        if (bodies.length) {
          for (var j = 0; j < bodies.length; j++) {
            var b = bodies[j];
            b.x = slots[j].x; b.y = slots[j].y; b.rotate = slots[j].rotate;
            b.vx = 0; b.vy = 0; b.vr = 0;
          }
        }
        paintNow();
      }
      function body(i) {
        if (!bodies[i]) {
          var s = slots[i];
          bodies[i] = { x: s.x, y: s.y, rotate: s.rotate, scale: reduce ? 1 : 0, vx: 0, vy: 0, vr: 0, vs: 0, born: state.time };
        }
        return bodies[i];
      }
      function stepOne(value, velocity, target, stiffness, damping, dt) {
        var next = velocity + ((target - value) * stiffness - velocity * damping) * dt;
        return [value + next * dt, next];
      }
      function paintNow() {
        for (var i = 0; i < count; i++) {
          var b = body(i);
          els[i].style.transform = 'translate(-50%, -50%) translate3d(' + b.x.toFixed(2) + 'px, ' + b.y.toFixed(2) + 'px, 0) rotate(' + b.rotate.toFixed(3) + 'deg) scale(' + Math.max(0, b.scale).toFixed(4) + ')';
          els[i].style.zIndex = i === state.hovered ? String(count + 1) : String(i + 1);
          if (i === state.hovered) els[i].setAttribute('data-active', '');
          else els[i].removeAttribute('data-active');
        }
      }
      function frame(now) {
        raf = 0;
        if (!alive) return;
        var dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
        last = now;
        state.time += dt;
        var hovered = state.hovered;
        var popStiffness = 170;
        var popDamping = 2 * (1 - 0.85 * params.bounciness) * Math.sqrt(popStiffness);
        var moveStiffness = 210;
        var moveDamping = 2 * (reduce ? 1 : 0.72) * Math.sqrt(moveStiffness);
        var substeps = Math.ceil(dt / (1 / 240));
        var h = dt / substeps;
        var moving = 0;
        for (var i = 0; i < count; i++) {
          var card = body(i);
          var slot = slots[i];
          var appeared = reduce || state.time - card.born >= params.delay + i * params.stagger;
          var tx = slot.x, ty = slot.y, tr = slot.rotate, ts = appeared ? 1 : 0;
          if (hovered >= 0 && appeared) {
            if (i === hovered) {
              ty = slot.y - params.cardSize * 0.04;
              tr = 0;
              ts = params.hoverScale;
            } else {
              tx = slot.x + (i > hovered ? 1 : -1) * params.pushDistance;
            }
          }
          for (var k = 0; k < substeps; k++) {
            var rx = stepOne(card.x, card.vx, tx, moveStiffness, moveDamping, h); card.x = rx[0]; card.vx = rx[1];
            var ry = stepOne(card.y, card.vy, ty, moveStiffness, moveDamping, h); card.y = ry[0]; card.vy = ry[1];
            var rr = stepOne(card.rotate, card.vr, tr, moveStiffness, moveDamping, h); card.rotate = rr[0]; card.vr = rr[1];
            if (reduce) { card.scale = ts; card.vs = 0; }
            else { var rs = stepOne(card.scale, card.vs, ts, popStiffness, popDamping, h); card.scale = rs[0]; card.vs = rs[1]; }
          }
          moving += Math.abs(card.vx) + Math.abs(card.vy) + Math.abs(card.vr) + Math.abs(card.vs) * 100 +
            Math.abs(tx - card.x) + Math.abs(ty - card.y) + Math.abs(tr - card.rotate) + Math.abs(ts - card.scale) * 100 +
            (appeared ? 0 : 1);
          els[i].style.transform = 'translate(-50%, -50%) translate3d(' + card.x.toFixed(2) + 'px, ' + card.y.toFixed(2) + 'px, 0) rotate(' + card.rotate.toFixed(3) + 'deg) scale(' + Math.max(0, card.scale).toFixed(4) + ')';
        }
        if (state.layer !== hovered) {
          state.layer = hovered;
          for (var l = 0; l < count; l++) {
            els[l].style.zIndex = l === hovered ? String(count + 1) : String(l + 1);
            if (l === hovered) els[l].setAttribute('data-active', '');
            else els[l].removeAttribute('data-active');
          }
        }
        if (moving > 0.02) raf = requestAnimationFrame(frame);
      }
      function wake() {
        if (raf || !alive) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
      function pick(e) {
        var rect = host.getBoundingClientRect();
        var px = e.clientX - rect.left - rect.width / 2;
        var py = e.clientY - rect.top - rect.height / 2;
        var best = -1, distance = Infinity;
        for (var i = 0; i < slots.length; i++) {
          var gap = Math.abs(px - slots[i].x);
          if (gap < distance) { distance = gap; best = i; }
        }
        if (best < 0) return -1;
        var slot = slots[best], half = params.cardSize / 2;
        if (Math.abs(py - slot.y) > half + 12 || distance > half + 12) return -1;
        if (state.hovered >= 0 && state.hovered !== best) {
          var cur = slots[state.hovered];
          if (cur && Math.abs(px - cur.x) - distance < 6) return state.hovered;
        }
        return best;
      }
      function onMove(e) {
        var next = pick(e);
        if (next !== state.hovered) { state.hovered = next; wake(); }
      }
      function onLeave() {
        if (state.hovered !== -1) { state.hovered = -1; wake(); }
      }
      function onRootClick(e) {
        var idx = pick(e);
        if (idx < 0) return;
        var card = bodies[idx];
        if (card && !reduce) { card.vs -= 2.2; wake(); }
        if (out) out('bounce_cards → clicked ' + CARDS[idx].name);
      }
      function onFocus(e) {
        var idx = els.indexOf(e.target);
        if (idx >= 0) { state.hovered = idx; wake(); }
      }
      function onKey(e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var idx = els.indexOf(e.target);
        if (idx < 0) return;
        e.preventDefault();
        var card = bodies[idx];
        if (card && !reduce) { card.vs -= 2.2; wake(); }
        if (out) out('bounce_cards → opened ' + CARDS[idx].name);
      }
      function onSpread() {
        spreadIdx = (spreadIdx + 1) % spreads.length;
        params.spread = spreads[spreadIdx];
        spreadBtn.textContent = 'Spread: ' + params.spread;
        spreadBtn.classList.toggle('on', spreadIdx !== 0);
        computeSlots(); wake();
        if (out) out('bounce_cards → spread ' + params.spread);
      }
      function onRot() {
        rotIdx = (rotIdx + 1) % rots.length;
        params.rotation = rots[rotIdx];
        rotBtn.textContent = 'Rotation: ' + params.rotation + '°';
        rotBtn.classList.toggle('on', rotIdx !== 0);
        computeSlots(); wake();
        if (out) out('bounce_cards → rotation ' + params.rotation + '°');
      }
      function onDeal() {
        state.hovered = -1;
        for (var i = 0; i < count; i++) {
          var b = body(i);
          b.x = slots[i].x; b.y = slots[i].y; b.rotate = slots[i].rotate;
          b.vx = 0; b.vy = 0; b.vr = 0; b.scale = reduce ? 1 : 0; b.vs = 0;
          b.born = state.time + i * 0.035;
        }
        if (reduce) paintNow();
        wake();
        if (out) out('bounce_cards → dealt again');
      }

      computeSlots();
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerdown', onMove);
      host.addEventListener('pointerleave', onLeave);
      host.addEventListener('click', onRootClick);
      host.addEventListener('focusin', onFocus);
      host.addEventListener('focusout', onLeave);
      host.addEventListener('keydown', onKey);
      spreadBtn.addEventListener('click', onSpread);
      rotBtn.addEventListener('click', onRot);
      dealBtn.addEventListener('click', onDeal);
      wake();

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerdown', onMove);
        host.removeEventListener('pointerleave', onLeave);
        host.removeEventListener('click', onRootClick);
        host.removeEventListener('focusin', onFocus);
        host.removeEventListener('focusout', onLeave);
        host.removeEventListener('keydown', onKey);
        spreadBtn.removeEventListener('click', onSpread);
        rotBtn.removeEventListener('click', onRot);
        dealBtn.removeEventListener('click', onDeal);
      };
    }
  };
})();
