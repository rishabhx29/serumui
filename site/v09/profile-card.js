/* SerumUI — Round 09 demo: Profile Card
 * Ported from React Bits (ProfileCard) via reactbits.dev (MIT).
 * Glass profile card with 3D tilt, pointer parallax portrait, holographic
 * foil and a glare that tracks the cursor. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAIL_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.4"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>';

  var PORTRAIT =
    '<svg class="v9-pr-photo" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Portrait of Ada Sterling">' +
      '<defs>' +
        '<linearGradient id="v9prBg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" class="v9-pr-s1"/><stop offset="0.55" class="v9-pr-s2"/><stop offset="1" class="v9-pr-s3"/>' +
        '</linearGradient>' +
        '<linearGradient id="v9prFig" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#23212d"/><stop offset="0.6" stop-color="#12111a"/><stop offset="1" stop-color="#08080d"/>' +
        '</linearGradient>' +
        '<radialGradient id="v9prSun" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="v9prRim" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#ffffff" stop-opacity="0.7"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.05"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="400" height="500" fill="url(#v9prBg)"/>' +
      '<circle cx="276" cy="142" r="128" fill="url(#v9prSun)"/>' +
      '<circle cx="276" cy="142" r="66" fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-width="1.4"/>' +
      '<circle cx="276" cy="142" r="96" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="2 7"/>' +
      '<path d="M0 352 C70 318 132 336 200 322 C270 308 332 326 400 300 L400 500 L0 500 Z" fill="#ffffff" fill-opacity="0.07"/>' +
      '<path d="M20 500 C38 408 116 368 200 368 C284 368 362 408 380 500 Z" fill="url(#v9prFig)"/>' +
      '<path d="M34 500 C52 418 124 382 200 382 C216 382 230 384 244 388 C168 398 110 436 92 500 Z" fill="#ffffff" fill-opacity="0.06"/>' +
      '<path d="M170 306 h60 v62 c-18 16 -42 16 -60 0 z" fill="#13121b"/>' +
      '<ellipse cx="200" cy="238" rx="60" ry="74" fill="url(#v9prFig)"/>' +
      '<path d="M142 228 C142 154 252 146 258 214 C236 188 180 180 142 228 Z" fill="#1d1c28"/>' +
      '<path d="M244 174 C266 194 272 224 264 258" fill="none" stroke="url(#v9prRim)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M148 232 C140 256 146 280 158 296" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M176 334 C192 344 208 344 224 334" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.6" stroke-linecap="round"/>' +
      '<g fill="#ffffff" fill-opacity="0.55">' +
        '<circle cx="52" cy="64" r="1.4"/><circle cx="88" cy="132" r="1"/><circle cx="36" cy="214" r="1.2"/>' +
        '<circle cx="330" cy="60" r="1.2"/><circle cx="356" cy="262" r="1"/><circle cx="112" cy="48" r="0.9"/>' +
      '</g>' +
    '</svg>';

  window.V04_DEMOS.profile_card = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-pr-card" data-pr-card>' +
            '<div class="v9-pr-body">' +
              '<div class="v9-pr-tile">' +
                '<span class="v9-pr-sheen" aria-hidden="true"></span>' +
                '<span class="v9-pr-holo" aria-hidden="true">' +
                  '<span class="v9-pr-holo-glow"></span>' +
                  '<span class="v9-pr-holo-shift"></span>' +
                '</span>' +
                PORTRAIT +
                '<span class="v9-pr-scrim" aria-hidden="true"></span>' +
                '<div class="v9-pr-info">' +
                  '<h3 class="v9-pr-name">Ada Sterling</h3>' +
                  '<p class="v9-pr-title">Systems Designer</p>' +
                '</div>' +
                '<span class="v9-pr-tile-rim" aria-hidden="true"></span>' +
              '</div>' +
              '<div class="v9-pr-footer">' +
                '<span class="v9-pr-avatar" aria-hidden="true">' + PORTRAIT.replace('v9-pr-photo', 'v9-pr-mini').replace(/v9pr/g, 'v9prm') + '</span>' +
                '<div class="v9-pr-meta">' +
                  '<span class="v9-pr-handle">@ada.sterling</span>' +
                  '<span class="v9-pr-status">Online</span>' +
                '</div>' +
                '<button type="button" class="v9-pr-contact">' + MAIL_ICON + 'Contact</button>' +
              '</div>' +
            '</div>' +
            '<span class="v9-pr-glare" aria-hidden="true"></span>' +
            '<span class="v9-pr-shade" aria-hidden="true"></span>' +
            '<span class="v9-pr-rim" aria-hidden="true"></span>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Profile card controls">' +
            '<span class="v9-dock-label">Profile</span>' +
            '<button type="button" data-act="tilt">Tilt: 12°</button>' +
            '<button type="button" data-act="holo">Holo: 0.8</button>' +
            '<button type="button" data-act="reset">Reset view</button>' +
          '</div>' +
          '<p class="v9-hint">Move your cursor across the card — it tilts toward you, the portrait shifts with parallax and the holo foil catches the light.</p>' +
          '<p class="v9-readout" data-out>profile_card · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var card = root.querySelector('[data-pr-card]');
      var tiltBtn = root.querySelector('[data-act="tilt"]');
      var holoBtn = root.querySelector('[data-act="holo"]');
      var resetBtn = root.querySelector('[data-act="reset"]');
      var contactBtn = root.querySelector('.v9-pr-contact');
      var scene = card.querySelector('.v9-pr-body');
      var reduced = V.reduced();
      var size = { width: card.offsetWidth || 340, height: card.offsetHeight || 430 };
      var x = { p: 0, v: 0, target: 0 };
      var y = { p: 0, v: 0, target: 0 };
      var light = { p: 0, target: 0 };
      var raf = 0, last = 0, slowUntil = 0, touchId = null;
      var alive = true;
      var settings = { tilt: 12, holo: 0.8, parallax: 8 };
      var tiltSteps = [12, 0, 20], tiltIdx = 0;
      var holoSteps = [0.8, 1.25, 0.25], holoIdx = 0;

      card.style.setProperty('--pc-holo', settings.holo);
      card.style.setProperty('--pc-glare', '0.5');
      card.style.setProperty('--pc-parallax', settings.parallax + 'px');

      function write() {
        var angle = !reduced ? settings.tilt : 0;
        var tilt = Math.min(1, Math.hypot(x.p, y.p));
        var s = card.style;
        s.setProperty('--pc-light-x', ((x.p + 1) * 0.5 * size.width).toFixed(1) + 'px');
        s.setProperty('--pc-light-y', ((y.p + 1) * 0.5 * size.height).toFixed(1) + 'px');
        s.setProperty('--pc-pointer-x', ((x.p + 1) * 50).toFixed(2) + '%');
        s.setProperty('--pc-pointer-y', ((y.p + 1) * 50).toFixed(2) + '%');
        s.setProperty('--pc-band-x', (50 + x.p * 15).toFixed(2) + '%');
        s.setProperty('--pc-band-y', (50 + y.p * 15).toFixed(2) + '%');
        s.setProperty('--pc-rotate-x', (y.p * angle).toFixed(3) + 'deg');
        s.setProperty('--pc-rotate-y', (-x.p * angle).toFixed(3) + 'deg');
        s.setProperty('--pc-shift-x', (x.p * (reduced ? 0 : settings.parallax)).toFixed(2) + 'px');
        s.setProperty('--pc-shift-y', (y.p * (reduced ? 0 : settings.parallax)).toFixed(2) + 'px');
        s.setProperty('--pc-reach', tilt.toFixed(4));
        s.setProperty('--pc-tilt', (tilt * light.p).toFixed(4));
        s.setProperty('--pc-active', light.p.toFixed(4));
      }
      function frame(now) {
        raf = 0;
        if (!alive) return;
        var dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;
        var slow = now < slowUntil;
        var stiffness = slow ? 24 : 120;
        var damping = slow ? 9 : 16;
        var steps = Math.max(1, Math.ceil(dt / (1 / 120)));
        var h = dt / steps;
        for (var i = 0; i < steps; i++) {
          x.v += (stiffness * (x.target - x.p) - damping * x.v) * h;
          x.p += x.v * h;
          y.v += (stiffness * (y.target - y.p) - damping * y.v) * h;
          y.p += y.v * h;
        }
        var tau = light.target > light.p ? 0.18 : slow ? 0.9 : 0.45;
        light.p += (light.target - light.p) * (1 - Math.exp(-dt / tau));
        write();
        var moving = Math.abs(x.target - x.p) > 0.0005 || Math.abs(y.target - y.p) > 0.0005 ||
          Math.abs(x.v) > 0.0005 || Math.abs(y.v) > 0.0005 || Math.abs(light.target - light.p) > 0.002;
        if (moving) {
          raf = requestAnimationFrame(frame);
        } else {
          x.p = x.target; y.p = y.target; light.p = light.target;
          write();
        }
      }
      function wake() {
        if (raf || !alive) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
      function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
      function aim(nx, ny, on) {
        x.target = clamp(nx, -1, 1);
        y.target = clamp(ny, -1, 1);
        light.target = on === false ? 0 : 1;
        slowUntil = 0;
        wake();
      }
      function aimAt(e) {
        var rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        aim(((e.clientX - rect.left) / rect.width) * 2 - 1, ((e.clientY - rect.top) / rect.height) * 2 - 1, true);
      }
      function release() { aim(0, 0, false); }
      function onEnter(e) { if (e.pointerType === 'mouse') aimAt(e); }
      function onMove(e) { if (e.pointerType === 'mouse' || e.pointerId === touchId) aimAt(e); }
      function onLeave(e) { if (e.pointerType === 'mouse') release(); }
      function onDown(e) { if (e.pointerType === 'mouse') return; touchId = e.pointerId; aimAt(e); }
      function onUp(e) { if (e.pointerId !== touchId) return; touchId = null; release(); }

      card.addEventListener('pointerenter', onEnter);
      card.addEventListener('pointermove', onMove);
      card.addEventListener('pointerleave', onLeave);
      card.addEventListener('pointerdown', onDown);
      card.addEventListener('pointerup', onUp);
      card.addEventListener('pointercancel', onUp);
      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
        size.width = card.offsetWidth; size.height = card.offsetHeight; write();
      }) : null;
      if (ro) ro.observe(card);

      if (!reduced) {
        x.p = 0.62; y.p = -0.55; light.p = 1;
        slowUntil = performance.now() + 1400;
        write();
        wake();
      } else {
        write();
      }

      function onTilt() {
        tiltIdx = (tiltIdx + 1) % tiltSteps.length;
        settings.tilt = tiltSteps[tiltIdx];
        tiltBtn.textContent = 'Tilt: ' + settings.tilt + '°';
        tiltBtn.classList.toggle('on', tiltIdx !== 0);
        write(); wake();
        if (out) out('profile_card → tilt ' + settings.tilt + '°');
      }
      function onHolo() {
        holoIdx = (holoIdx + 1) % holoSteps.length;
        settings.holo = holoSteps[holoIdx];
        card.style.setProperty('--pc-holo', settings.holo);
        holoBtn.textContent = 'Holo: ' + settings.holo;
        holoBtn.classList.toggle('on', holoIdx !== 0);
        if (out) out('profile_card → holo ' + settings.holo);
      }
      function onReset() {
        tiltIdx = 0; holoIdx = 0;
        settings.tilt = tiltSteps[0]; settings.holo = holoSteps[0];
        card.style.setProperty('--pc-holo', settings.holo);
        tiltBtn.textContent = 'Tilt: 12°'; tiltBtn.classList.remove('on');
        holoBtn.textContent = 'Holo: 0.8'; holoBtn.classList.remove('on');
        x.p = 0; x.v = 0; x.target = 0; y.p = 0; y.v = 0; y.target = 0;
        light.p = 0; light.target = 0; slowUntil = 0;
        write();
        if (out) out('profile_card → view reset');
      }
      function onContact() { if (out) out('profile_card → contact Ada Sterling'); }

      tiltBtn.addEventListener('click', onTilt);
      holoBtn.addEventListener('click', onHolo);
      resetBtn.addEventListener('click', onReset);
      contactBtn.addEventListener('click', onContact);

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        card.removeEventListener('pointerenter', onEnter);
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
        card.removeEventListener('pointerdown', onDown);
        card.removeEventListener('pointerup', onUp);
        card.removeEventListener('pointercancel', onUp);
        tiltBtn.removeEventListener('click', onTilt);
        holoBtn.removeEventListener('click', onHolo);
        resetBtn.removeEventListener('click', onReset);
        contactBtn.removeEventListener('click', onContact);
      };
    }
  };
})();
