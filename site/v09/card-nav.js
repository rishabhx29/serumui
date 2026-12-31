/* SerumUI — Round 09 demo: Card Nav
 * Ported from React Bits (CardNav) via reactbits.dev (MIT).
 * A glass bar that expands into a row of navigation cards with a spring,
 * staggering card entrances (rise / unfold / fade) and a CTA. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var ITEMS = [
    {
      label: 'About', description: 'The people and the story behind the studio.',
      links: [{ label: 'Company' }, { label: 'Careers' }, { label: 'Press kit' }]
    },
    {
      label: 'Projects', description: 'Selected work from the last few years.',
      links: [{ label: 'Featured' }, { label: 'Case studies' }, { label: 'Playground' }]
    },
    {
      label: 'Contact', description: 'Say hello, we read everything.',
      links: [{ label: 'Email' }, { label: 'X' }, { label: 'LinkedIn' }]
    }
  ];
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  window.V04_DEMOS.card_nav = {
    html: function () {
      var cards = '';
      for (var i = 0; i < ITEMS.length; i++) {
        var it = ITEMS[i], links = '';
        for (var j = 0; j < it.links.length; j++) {
          links += '<li><button type="button" class="v9-cn-link" data-cn-link tabindex="-1">' +
            '<span class="v9-cn-arrow" aria-hidden="true"><span class="v9-cn-arrow-icon v9-cn-arrow-icon--out">' + ARROW + '</span><span class="v9-cn-arrow-icon v9-cn-arrow-icon--in">' + ARROW + '</span></span>' +
            it.links[j].label + '</button></li>';
        }
        cards += '<div class="v9-cn-card" data-cn-card>' +
          '<div class="v9-cn-card-head"><span class="v9-cn-label">' + it.label + '</span><p class="v9-cn-description">' + it.description + '</p></div>' +
          '<ul class="v9-cn-links">' + links + '</ul>' +
        '</div>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage v9-nav-stage">' +
          '<div class="v9-cn-scene">' +
            '<div class="v9-cn" data-cn>' +
              '<nav class="v9-cn-panel" data-cn-panel aria-label="Card navigation demo">' +
                '<div class="v9-cn-bar" data-cn-bar>' +
                  '<button type="button" class="v9-cn-menu" data-cn-menu aria-expanded="false" aria-controls="v9-cn-content">' +
                    '<span class="v9-cn-burger" aria-hidden="true"><span class="v9-cn-line v9-cn-line--top"></span><span class="v9-cn-line v9-cn-line--bottom"></span></span>' +
                    '<span class="v9-cn-menu-label" aria-hidden="true"><span class="v9-cn-word v9-cn-word--open">Menu</span><span class="v9-cn-word v9-cn-word--close">Close</span></span>' +
                  '</button>' +
                  '<a class="v9-cn-logo" href="#" data-cn-logo aria-label="Serum home">SERUM</a>' +
                  '<button type="button" class="v9-cn-cta" data-cn-cta>Get Serum</button>' +
                '</div>' +
                '<div class="v9-cn-content" id="v9-cn-content" data-cn-content aria-hidden="true">' +
                  '<div class="v9-cn-cards">' + cards + '</div>' +
                  '<button type="button" class="v9-cn-cta v9-cn-cta--wide" data-cn-cta-wide tabindex="-1">Get Serum</button>' +
                '</div>' +
                '<span class="v9-cn-rim"></span>' +
              '</nav>' +
            '</div>' +
            '<div class="v9-cn-copy">' +
              '<h3>Menus that unfold like cards</h3>' +
              '<p>A compact glass bar. Press Menu and the panel springs open, dealing three link cards with staggered motion — switch the card effect to see each entrance style.</p>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Card nav controls">' +
            '<span class="v9-dock-label">Card nav</span>' +
            '<button type="button" data-act="toggle">Open menu</button>' +
            '<button type="button" data-act="effect">Effect: Rise</button>' +
            '<button type="button" data-act="trigger">Trigger: Click</button>' +
          '</div>' +
          '<p class="v9-hint">Use <kbd class="v9-kbd">Open menu</kbd> or click the bar. With <kbd class="v9-kbd">Trigger: Hover</kbd>, hovering the nav opens it and moving away closes it.</p>' +
          '<p class="v9-readout" data-out>card_nav · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var nav = root.querySelector('[data-cn]');
      var panel = root.querySelector('[data-cn-panel]');
      var bar = root.querySelector('[data-cn-bar]');
      var menu = root.querySelector('[data-cn-menu]');
      var logo = root.querySelector('[data-cn-logo]');
      var content = root.querySelector('[data-cn-content]');
      var cards = Array.prototype.slice.call(root.querySelectorAll('[data-cn-card]'));
      var links = Array.prototype.slice.call(root.querySelectorAll('[data-cn-link]'));
      var cta = root.querySelector('[data-cn-cta]');
      var ctaWide = root.querySelector('[data-cn-cta-wide]');
      var toggleBtn = root.querySelector('[data-act="toggle"]');
      var effectBtn = root.querySelector('[data-act="effect"]');
      var trigBtn = root.querySelector('[data-act="trigger"]');
      var reduce = V.reduced();
      var open = false, shown = false, narrow = false, effect = 'rise', openOn = 'click';
      var p = 0, v = 0, raf = 0, last = 0, alive = true, leaveTimer = 0;

      function render() {
        var barH = 60;
        panel.style.height = (barH + Math.max(0, p) * content.offsetHeight) + 'px';
        var count = cards.length;
        var lag = count > 1 ? Math.min(0.12, 0.7 / (count - 1)) : 0;
        var span = 1 - lag * (count - 1);
        for (var i = 0; i < count; i++) {
          var local = V.clamp((p - i * lag) / Math.max(span, 0.05), 0, 1);
          var e = 1 - Math.pow(1 - local, 3);
          var card = cards[i];
          if (effect === 'unfold') {
            card.style.transform = 'translateY(' + ((1 - e) * -10).toFixed(2) + 'px) rotateX(' + ((1 - e) * -72).toFixed(2) + 'deg)';
            card.style.opacity = V.clamp(local * 1.8, 0, 1).toFixed(3);
            card.style.filter = '';
          } else if (effect === 'fade') {
            card.style.transform = 'translateY(' + ((1 - e) * 6).toFixed(2) + 'px)';
            card.style.opacity = e.toFixed(3);
            card.style.filter = e < 0.999 ? 'blur(' + ((1 - e) * 6).toFixed(2) + 'px)' : '';
          } else {
            card.style.transform = 'translateY(' + ((1 - e) * 26).toFixed(2) + 'px) scale(' + (0.97 + 0.03 * e).toFixed(4) + ')';
            card.style.opacity = e.toFixed(3);
            card.style.filter = '';
          }
        }
      }
      function tick(now) {
        raf = 0;
        if (!alive) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        var target = open ? 1 : 0;
        if (reduce) { p = target; v = 0; }
        else {
          var k = 160, zeta = open ? 1 - 0.68 * 0.2 : 1;
          var steps = Math.ceil(dt / (1 / 240)), h = dt / steps;
          for (var i = 0; i < steps; i++) {
            v += (-k * (p - target) - 2 * zeta * Math.sqrt(k) * v) * h;
            p += v * h;
          }
        }
        var done = Math.abs(p - target) < 0.0005 && Math.abs(v) < 0.002;
        if (done) { p = target; v = 0; }
        render();
        if (done && target === 0 && shown) setShown(false);
        if (!done) raf = requestAnimationFrame(tick);
      }
      function wake() {
        if (raf || !alive) return;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
      function setShown(next) {
        shown = next;
        nav.toggleAttribute('data-shown', shown);
        content.setAttribute('aria-hidden', shown ? 'false' : 'true');
        var tab = open ? undefined : -1;
        links.forEach(function (l) { if (tab === -1) l.setAttribute('tabindex', '-1'); else l.removeAttribute('tabindex'); });
        if (tab === -1) ctaWide.setAttribute('tabindex', '-1'); else ctaWide.removeAttribute('tabindex');
      }
      function setOpen(next) {
        if (open === next) return;
        open = next;
        if (open) setShown(true);
        nav.toggleAttribute('data-open', open);
        menu.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggleBtn.textContent = open ? 'Close menu' : 'Open menu';
        toggleBtn.classList.toggle('on', open);
        wake();
        if (out) out('card_nav → ' + (open ? 'open' : 'closed'));
      }
      function refresh() { render(); wake(); }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
        var next = nav.offsetWidth < 560;
        if (next !== narrow) {
          narrow = next;
          nav.toggleAttribute('data-narrow', narrow);
        }
        refresh();
      }) : null;
      if (ro) ro.observe(nav);
      var co = typeof ResizeObserver === 'function' ? new ResizeObserver(refresh) : null;
      if (co) co.observe(content);

      function onMenu() { setOpen(!open); }
      function onDocDown(e) { if (open && !nav.contains(e.target)) setOpen(false); }
      function onKey(e) { if (e.key === 'Escape' && open) { setOpen(false); menu.focus(); } }
      function onEnter(e) { if (openOn !== 'hover' || e.pointerType === 'touch') return; clearTimeout(leaveTimer); setOpen(true); }
      function onLeave(e) {
        if (openOn !== 'hover' || e.pointerType === 'touch') return;
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(function () { setOpen(false); }, 160);
      }
      function onToggleBtn() { setOpen(!open); }
      function onEffect() {
        var order = ['rise', 'unfold', 'fade'], names = ['Rise', 'Unfold', 'Fade'];
        effect = order[(order.indexOf(effect) + 1) % order.length];
        effectBtn.textContent = 'Effect: ' + names[order.indexOf(effect)];
        effectBtn.classList.toggle('on', effect !== 'rise');
        render();
        if (out) out('card_nav → effect ' + effect);
      }
      function onTrig() {
        openOn = openOn === 'click' ? 'hover' : 'click';
        trigBtn.textContent = 'Trigger: ' + (openOn === 'hover' ? 'Hover' : 'Click');
        trigBtn.classList.toggle('on', openOn === 'hover');
        if (openOn === 'click') setOpen(false);
        if (out) out('card_nav → trigger ' + openOn);
      }
      function onCta() {
        setOpen(false);
        if (out) out('card_nav → get serum');
      }
      function onLink(e) {
        var label = e.currentTarget.textContent.trim();
        setOpen(false);
        if (out) out('card_nav → ' + label.toLowerCase());
      }

      menu.addEventListener('click', onMenu);
      nav.addEventListener('pointerenter', onEnter);
      nav.addEventListener('pointerleave', onLeave);
      toggleBtn.addEventListener('click', onToggleBtn);
      effectBtn.addEventListener('click', onEffect);
      trigBtn.addEventListener('click', onTrig);
      cta.addEventListener('click', onCta);
      ctaWide.addEventListener('click', onCta);
      logo.addEventListener('click', function (e) { e.preventDefault(); if (out) out('card_nav → home'); });
      links.forEach(function (l) { l.addEventListener('click', onLink); });
      document.addEventListener('pointerdown', onDocDown);
      document.addEventListener('keydown', onKey);

      // initial narrow check
      narrow = nav.offsetWidth < 560;
      nav.toggleAttribute('data-narrow', narrow);
      p = 0; render();

      // intro: panel unrolls, bar children rise
      if (!reduce) {
        var w = panel.offsetWidth, h = panel.offsetHeight;
        panel.animate([
          { clipPath: 'inset(0px ' + Math.max(0, (w - h) / 2) + 'px round ' + h / 2 + 'px)', opacity: 0 },
          { clipPath: 'inset(0px 0px round 18px)', opacity: 1 }
        ], { duration: 820, easing: EASE, fill: 'backwards' });
        Array.prototype.forEach.call(bar.children, function (child, i) {
          child.animate([
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 560, delay: 220 + i * 70, easing: EASE, fill: 'backwards' });
        });
      }

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        clearTimeout(leaveTimer);
        if (ro) ro.disconnect();
        if (co) co.disconnect();
        document.removeEventListener('pointerdown', onDocDown);
        document.removeEventListener('keydown', onKey);
      };
    }
  };
})();
