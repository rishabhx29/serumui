/* SerumUI — Round 09 demo: Pill Nav
 * Ported from React Bits (PillNav) via reactbits.dev (MIT).
 * Glass pill navigation: rolling faces fill from the bottom on hover, a
 * springy dot tracks the active item, and the bar collapses into a burger
 * + morphing panel when compact. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var ITEMS = [
    { label: 'Home', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/></svg>' },
    { label: 'Work', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/></svg>' },
    { label: 'Studio', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/></svg>' },
    { label: 'Journal', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>' },
    { label: 'Contact', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>' }
  ];
  var LOGO = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5c1.1 4.9 3.1 7 8 8-4.9 1.1-6.9 3.2-8 8-1.1-4.8-3.1-6.9-8-8 4.9-1 6.9-3.1 8-8Z" fill="currentColor"/><circle cx="19" cy="18.5" r="2" fill="currentColor"/></svg>';
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  window.V04_DEMOS.pill_nav = {
    html: function () {
      var slots = '', rows = '', ink = '';
      for (var i = 0; i < ITEMS.length; i++) {
        var it = ITEMS[i];
        slots += '<li class="v9-pn-slot" data-pn-slot="' + i + '">' +
          '<button type="button" class="v9-pn-item" data-pn-item="' + i + '"' + (i === 0 ? ' aria-current="page"' : '') + '>' +
            '<span class="v9-pn-fill" aria-hidden="true"></span>' +
            '<span class="v9-pn-face">' + it.icon + it.label + '</span>' +
            '<span class="v9-pn-face-alt" aria-hidden="true">' + it.icon + it.label + '</span>' +
          '</button>' +
        '</li>';
        rows += '<li><button type="button" class="v9-pn-row" data-pn-row="' + i + '"' + (i === 0 ? ' aria-current="page"' : '') + '>' + it.icon + it.label + '</button></li>';
        ink += it.icon + it.label;
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage v9-nav-stage">' +
          '<div class="v9-pn-scene">' +
            '<div class="v9-pn-scene-top">' +
              '<div class="v9-pn-host" data-pn-host>' +
                '<nav class="v9-pn" data-pn aria-label="Pill navigation demo">' +
                  '<span class="v9-pn-logo v9-pn-surface">' +
                    '<a class="v9-pn-logo-link" href="#" data-pn-logo aria-label="Serum home"><span class="v9-pn-mark" data-pn-mark>' + LOGO + '</span></a>' +
                    '<span class="v9-pn-rim"></span>' +
                  '</span>' +
                  '<div class="v9-pn-bar v9-pn-surface" data-pn-bar>' +
                    '<div class="v9-pn-track" data-pn-track>' +
                      '<ul class="v9-pn-list">' + slots + '</ul>' +
                      '<span class="v9-pn-dot" data-pn-dot aria-hidden="true"></span>' +
                    '</div>' +
                    '<span class="v9-pn-rim"></span>' +
                  '</div>' +
                  '<button type="button" class="v9-pn-toggle v9-pn-surface" data-pn-toggle aria-expanded="false" aria-label="Open menu" hidden>' +
                    '<span class="v9-pn-burger" aria-hidden="true"><span class="v9-pn-line v9-pn-line--top"></span><span class="v9-pn-line v9-pn-line--bottom"></span></span>' +
                    '<span class="v9-pn-rim"></span>' +
                  '</button>' +
                  '<div class="v9-pn-panel v9-pn-surface" data-pn-panel hidden>' +
                    '<ul class="v9-pn-menu">' + rows + '</ul>' +
                    '<span class="v9-pn-rim"></span>' +
                  '</div>' +
                '</nav>' +
              '</div>' +
            '</div>' +
            '<div class="v9-pn-copy">' +
              '<h3>Navigation that rolls</h3>' +
              '<p>A floating glass pill bar. Hover an item to fill it from the bottom while its label rolls up, and watch the indicator spring after the active page.</p>' +
              '<div class="v9-pn-chips"><span class="v9-pn-chip">GLASS</span><span class="v9-pn-chip">SPRING DOT</span><span class="v9-pn-chip">COLLAPSES</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Pill nav controls">' +
            '<span class="v9-dock-label">Pill nav</span>' +
            '<button type="button" data-act="compact">Compact: Off</button>' +
            '<button type="button" data-act="indicator">Indicator: Dot</button>' +
            '<button type="button" data-act="next">Next item</button>' +
          '</div>' +
          '<p class="v9-hint">Click items to move the active state. Toggle <kbd class="v9-kbd">Compact</kbd> to collapse the bar into a burger + morphing panel, then open it.</p>' +
          '<p class="v9-readout" data-out>pill_nav · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var host = root.querySelector('[data-pn-host]');
      var nav = root.querySelector('[data-pn]');
      var track = root.querySelector('[data-pn-track]');
      var bar = root.querySelector('[data-pn-bar]');
      var slots = Array.prototype.slice.call(root.querySelectorAll('[data-pn-slot]'));
      var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-pn-item]'));
      var rows = Array.prototype.slice.call(root.querySelectorAll('[data-pn-row]'));
      var dot = root.querySelector('[data-pn-dot]');
      var toggle = root.querySelector('[data-pn-toggle]');
      var panel = root.querySelector('[data-pn-panel]');
      var logo = root.querySelector('[data-pn-logo]');
      var mark = root.querySelector('[data-pn-mark]');
      var compactBtn = root.querySelector('[data-act="compact"]');
      var indBtn = root.querySelector('[data-act="indicator"]');
      var nextBtn = root.querySelector('[data-act="next"]');
      var reduce = V.reduced();
      var compact = false, indicator = 'dot', active = 0, hover = -1, open = false, focusMode = false;
      var rects = [], dotX = 0, dotV = 0, dotAlpha = 0, raf = 0, last = 0, alive = true;
      var panelAnim = [], timer = 0;

      function applyTheme(t) {
        nav.style.setProperty('--pn-pill-ink', V.luma(t.accent) > 0.56 ? '#0b0b0d' : '#ffffff');
      }
      applyTheme(V.theme());
      var stopTheme = V.watchTheme(applyTheme);

      function measure() {
        var tw = track.offsetWidth, th = track.offsetHeight;
        rects = slots.map(function (slot) {
          var reach = Math.ceil(2 * Math.sqrt(Math.pow(slot.offsetWidth / 2, 2) + Math.pow(slot.offsetHeight, 2))) + 2;
          slot.style.setProperty('--pn-fill', reach + 'px');
          return { left: slot.offsetLeft, width: slot.offsetWidth, h: th, tw: tw };
        });
        return rects;
      }
      function sync() {
        for (var i = 0; i < slots.length; i++) {
          var on = indicator === 'pill' && i === active;
          slots[i].toggleAttribute('data-lit', hover === i || i === active);
          slots[i].toggleAttribute('data-hover', hover === i);
          slots[i].toggleAttribute('data-on', on);
          buttons[i].setAttribute('aria-current', i === active ? 'page' : 'false');
          rows[i].setAttribute('aria-current', i === active ? 'page' : 'false');
        }
        nav.toggleAttribute('data-dot-lit', indicator === 'dot' && hover === active && hover >= 0);
        nav.setAttribute('data-indicator', indicator);
      }
      function renderDot() {
        var pull = V.clamp(Math.abs(dotV) / 700, 0, 2.2);
        dot.style.transform = 'translate3d(' + (dotX + rects[active].left + rects[active].width / 2).toFixed(2) + 'px, 0, 0) scaleX(' + (1 + pull).toFixed(3) + ')';
        dot.style.opacity = dotAlpha.toFixed(3);
      }
      function tick(now) {
        raf = 0;
        if (!alive) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        if (!rects.length || compact) { dotAlpha = 0; dot.style.opacity = '0'; return; }
        var target = rects[active].left + rects[active].width / 2;
        if (dotAlpha < 0.02) { dotX = target; dotV = 0; }
        if (reduce) { dotX = target; dotV = 0; dotAlpha = indicator === 'dot' ? 1 : 0; }
        else {
          var k = 360, steps = Math.ceil(dt / (1 / 240)), h = dt / steps;
          var damp = 2 * (1 - 0.5 * 0.3) * Math.sqrt(k);
          for (var i = 0; i < steps; i++) {
            dotV += (-k * (dotX - target) - damp * dotV) * h;
            dotX += dotV * h;
          }
          var goal = indicator === 'dot' ? 1 : 0;
          dotAlpha += (goal - dotAlpha) * (1 - Math.exp(-dt / 0.1));
        }
        var busy = Math.abs(dotX - target) > 0.05 || Math.abs(dotV) > 0.5 || Math.abs((indicator === 'dot' ? 1 : 0) - dotAlpha) > 0.01;
        renderDot();
        if (busy) raf = requestAnimationFrame(tick);
      }
      function wake() { if (!raf && alive) { last = 0; raf = requestAnimationFrame(tick); } }

      function setHover(i) { if (hover === i) return; hover = i; sync(); }
      function choose(i) {
        active = i;
        if (indicator !== 'dot') hover = -1;
        sync();
        wake();
        if (out) out('pill_nav → ' + ITEMS[i].label.toLowerCase());
      }
      function closePanel(immediate) {
        if (!open && panel.hidden) return;
        open = false;
        nav.removeAttribute('data-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
        panelAnim.forEach(function (a) { a.onfinish = null; a.cancel(); });
        panelAnim = [];
        if (immediate || reduce) { panel.hidden = true; return; }
        var height = panel.offsetHeight, header = toggle.offsetHeight || 44;
        var w = panel.offsetWidth;
        var start = 'inset(0px 0px ' + Math.max(0, height - header) + 'px ' + Math.max(0, w - header) + 'px round ' + header / 2 + 'px)';
        var end = 'inset(0px 0px 0px 0px round 24px)';
        var morph = panel.animate([{ clipPath: end }, { clipPath: start }], { duration: 380, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
        morph.onfinish = function () { panel.hidden = true; morph.cancel(); };
        panelAnim.push(morph);
        Array.prototype.forEach.call(panel.querySelectorAll('li'), function (li) {
          panelAnim.push(li.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
        });
      }
      function openPanel() {
        open = true;
        nav.setAttribute('data-open', '');
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', 'Close menu');
        panelAnim.forEach(function (a) { a.onfinish = null; a.cancel(); });
        panelAnim = [];
        panel.hidden = false;
        if (reduce) return;
        var height = panel.offsetHeight, header = toggle.offsetHeight || 44;
        var w = panel.offsetWidth;
        var start = 'inset(0px 0px ' + Math.max(0, height - header) + 'px ' + Math.max(0, w - header) + 'px round ' + header / 2 + 'px)';
        var end = 'inset(0px 0px 0px 0px round 24px)';
        panelAnim.push(panel.animate([{ clipPath: start }, { clipPath: end }], { duration: 560, easing: EASE }));
        Array.prototype.forEach.call(panel.querySelectorAll('li'), function (li, i) {
          panelAnim.push(li.animate([
            { opacity: 0, transform: 'translateY(-8px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 420, delay: 90 + i * 40, easing: EASE, fill: 'backwards' }));
        });
      }
      function setCompact(next) {
        if (compact === next) return;
        compact = next;
        closePanel(true);
        nav.toggleAttribute('data-collapsed', compact);
        compactBtn.textContent = 'Compact: ' + (compact ? 'On' : 'Off');
        compactBtn.classList.toggle('on', compact);
        bar.hidden = compact;
        toggle.hidden = !compact;
        dot.style.opacity = '0';
        dotAlpha = 0;
        if (!compact) { measure(); sync(); wake(); }
        if (out) out('pill_nav → ' + (compact ? 'collapsed' : 'expanded'));
      }

      function onEnter(i, e) {
        if (e.pointerType === 'touch') return;
        focusMode = false;
        nav.removeAttribute('data-focus');
        setHover(i);
      }
      function onLeaveTrack() {
        if (focusMode) return;
        setHover(-1);
      }
      function onFocus(i, e) {
        var el = buttons[i];
        var visible = false;
        try { visible = el.matches(':focus-visible'); } catch (err) { visible = true; }
        focusMode = visible;
        nav.toggleAttribute('data-focus', visible);
        if (visible) { hover = i; sync(); }
      }
      function onBlur() {
        if (!focusMode) return;
        focusMode = false;
        nav.removeAttribute('data-focus');
        hover = -1; sync();
      }
      function onDocDown(e) {
        if (!open) return;
        if (nav.contains(e.target)) return;
        closePanel(false);
      }
      function onKey(e) {
        if (e.key !== 'Escape' || !open) return;
        closePanel(false);
        if (!toggle.hidden) toggle.focus();
      }
      function onToggle() {
        if (open) { closePanel(false); if (out) out('pill_nav → panel closed'); }
        else { openPanel(); if (out) out('pill_nav → panel open'); }
      }
      function spin(e) {
        if (reduce || e.pointerType === 'touch') return;
        if (mark.getAnimations && mark.getAnimations().length) return;
        mark.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.25, 1)' });
      }
      function onRow(i) {
        choose(i);
        closePanel(false);
      }
      function onCompact() { setCompact(!compact); }
      function onIndicator() {
        indicator = indicator === 'dot' ? 'pill' : 'dot';
        indBtn.textContent = 'Indicator: ' + (indicator === 'dot' ? 'Dot' : 'Pill');
        indBtn.classList.toggle('on', indicator === 'pill');
        hover = -1;
        nav.toggleAttribute('data-focus', false);
        sync(); wake();
        if (out) out('pill_nav → indicator ' + indicator);
      }
      function onNext() {
        if (compact) { if (!open) openPanel(); return; }
        choose((active + 1) % ITEMS.length);
      }

      slots.forEach(function (slot, i) {
        slot.addEventListener('pointerenter', function (e) { onEnter(i, e); });
        buttons[i].addEventListener('click', function () { choose(i); });
        buttons[i].addEventListener('focus', function (e) { onFocus(i, e); });
        buttons[i].addEventListener('blur', onBlur);
        rows[i].addEventListener('click', function () { onRow(i); });
      });
      track.addEventListener('pointerleave', onLeaveTrack);
      toggle.addEventListener('click', onToggle);
      logo.addEventListener('pointerenter', spin);
      logo.addEventListener('click', function (e) { e.preventDefault(); if (out) out('pill_nav → home'); });
      compactBtn.addEventListener('click', onCompact);
      indBtn.addEventListener('click', onIndicator);
      nextBtn.addEventListener('click', onNext);
      document.addEventListener('pointerdown', onDocDown);
      document.addEventListener('keydown', onKey);
      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { measure(); sync(); wake(); }) : null;
      if (ro) ro.observe(track);

      measure();
      sync();
      wake();

      // Intro reveal: bar unrolls, items slide in, logo pops.
      if (!reduce) {
        var bw = bar.offsetWidth, bh = bar.offsetHeight;
        bar.animate([
          { clipPath: 'inset(0px ' + Math.max(0, bw - bh) + 'px 0px 0px round ' + bh / 2 + 'px)' },
          { clipPath: 'inset(0px 0px 0px 0px round ' + bh / 2 + 'px)' }
        ], { duration: 760, delay: 90, easing: EASE, fill: 'backwards' });
        slots.forEach(function (slot, i) {
          slot.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'translateX(0)' }],
            { duration: 560, delay: 200 + i * 50, easing: EASE, fill: 'backwards' });
        });
        logo.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 700, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', fill: 'backwards' });
      }

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        stopTheme();
        panelAnim.forEach(function (a) { a.onfinish = null; a.cancel(); });
        if (ro) ro.disconnect();
        document.removeEventListener('pointerdown', onDocDown);
        document.removeEventListener('keydown', onKey);
        track.removeEventListener('pointerleave', onLeaveTrack);
        toggle.removeEventListener('click', onToggle);
        logo.removeEventListener('pointerenter', spin);
      };
    }
  };
})();
