/* SerumUI — Round 09 demo: Staggered Menu
 * Ported from React Bits (StaggeredMenu) via reactbits.dev (MIT).
 * GSAP timeline rewritten with vanilla WAAPI: coloured prelayers slide in
 * one after another, the panel follows, then menu labels rise with stagger. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var ITEMS = ['Home', 'Work', 'Studio', 'Journal', 'Contact'];
  var SOCIALS = ['Instagram', 'X / Twitter', 'Dribbble', 'GitHub'];
  var EASE_OUT4 = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var EASE_OUT3 = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
  var EASE_OUT2 = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';
  var EASE_IN3 = 'cubic-bezier(0.55, 0.055, 0.675, 0.19)';

  window.V04_DEMOS.staggered_menu = {
    html: function () {
      var list = '';
      for (var i = 0; i < ITEMS.length; i++) {
        list += '<li class="v9-sm-panel-itemWrap"><button type="button" class="v9-sm-panel-item" data-sm-item="' + i + '" data-index="' + (i + 1) + '" style="--i:' + i + '">' +
          '<span class="v9-sm-panel-itemLabel" data-sm-label>' + ITEMS[i] + '</span></button></li>';
      }
      var socials = '';
      for (var s = 0; s < SOCIALS.length; s++) {
        socials += '<li><button type="button" class="v9-sm-socials-link" data-sm-social="' + s + '">' + SOCIALS[s] + '</button></li>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-sm-scene">' +
            '<div class="v9-sm-page">' +
              '<span>SERUM / MOTION</span>' +
              '<h3>Make it<br>move.</h3>' +
              '<p>Open the menu — layers cascade from the edge before the panel lands and the links step up one by one.</p>' +
            '</div>' +
            '<div class="v9-sm" data-sm data-position="right">' +
              '<span class="v9-sm-scene-dim" aria-hidden="true"></span>' +
              '<span class="v9-sm-prelayers" data-sm-prelayers aria-hidden="true">' +
                '<span class="v9-sm-prelayer" style="background: var(--accent)"></span>' +
                '<span class="v9-sm-prelayer" style="background: var(--link)"></span>' +
                '<span class="v9-sm-prelayer" style="background: var(--raised)"></span>' +
              '</span>' +
              '<header class="v9-sm-header">' +
                '<div class="v9-sm-logo">SERUM<i></i></div>' +
                '<button type="button" class="v9-sm-toggle" data-sm-toggle aria-expanded="false" aria-controls="v9-sm-panel">' +
                  '<span class="v9-sm-toggle-textWrap" aria-hidden="true"><span class="v9-sm-toggle-textInner" data-sm-text></span></span>' +
                  '<span class="v9-sm-icon" data-sm-icon aria-hidden="true">' +
                    '<span class="v9-sm-icon-line"></span>' +
                    '<span class="v9-sm-icon-line" data-sm-icon-v style="transform: translate(-50%, -50%) rotate(90deg)"></span>' +
                  '</span>' +
                '</button>' +
              '</header>' +
              '<aside class="v9-sm-panel" id="v9-sm-panel" data-sm-panel aria-hidden="true">' +
                '<div class="v9-sm-panel-inner">' +
                  '<ul class="v9-sm-panel-list" data-numbering role="list">' + list + '</ul>' +
                  '<div class="v9-sm-socials">' +
                    '<h3 class="v9-sm-socials-title" data-sm-soc-title>Socials</h3>' +
                    '<ul class="v9-sm-socials-list" role="list">' + socials + '</ul>' +
                  '</div>' +
                '</div>' +
              '</aside>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Staggered menu controls">' +
            '<span class="v9-dock-label">Staggered menu</span>' +
            '<button type="button" data-act="toggle">Open menu</button>' +
            '<button type="button" data-act="side">Side: Right</button>' +
          '</div>' +
          '<p class="v9-hint">Click the word <kbd class="v9-kbd">Menu</kbd> in the corner (or the dock button). The icon rotates into an ×, the label cycles, and three coloured layers chase the panel in.</p>' +
          '<p class="v9-readout" data-out>staggered_menu · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var wrap = root.querySelector('[data-sm]');
      var prelayersBox = root.querySelector('[data-sm-prelayers]');
      var layers = Array.prototype.slice.call(root.querySelectorAll('.v9-sm-prelayer'));
      var panel = root.querySelector('[data-sm-panel]');
      var toggle = root.querySelector('[data-sm-toggle]');
      var textInner = root.querySelector('[data-sm-text]');
      var icon = root.querySelector('[data-sm-icon]');
      var labels = Array.prototype.slice.call(root.querySelectorAll('[data-sm-label]'));
      var itemBtns = Array.prototype.slice.call(root.querySelectorAll('[data-sm-item]'));
      var socTitle = root.querySelector('[data-sm-soc-title]');
      var socLinks = Array.prototype.slice.call(root.querySelectorAll('[data-sm-social]'));
      var toggleBtn = root.querySelector('[data-act="toggle"]');
      var sideBtn = root.querySelector('[data-act="side"]');
      var reduce = V.reduced();
      var open = false, side = 'right', animations = [], alive = true;

      function offscreen() { return side === 'left' ? '-102%' : '102%'; }
      function eachAnim(list, fn) { for (var i = 0; i < list.length; i++) fn(labels[i], i); }

      function resetText() {
        var html = '';
        for (var i = 0; i < 5; i++) html += '<span class="v9-sm-toggle-line">Menu</span>';
        textInner.innerHTML = html;
        textInner.style.transform = 'translateY(0)';
      }
      function stateClosed() {
        prelayersBox.style.opacity = '1';
        layers.forEach(function (l) { l.style.transform = 'translateX(' + offscreen() + ')'; });
        panel.style.transform = 'translateX(' + offscreen() + ')';
        panel.style.opacity = '1';
        panel.setAttribute('aria-hidden', 'true');
        panel.style.pointerEvents = '';
        labels.forEach(function (l) { l.style.transform = 'translateY(140%) rotate(10deg)'; });
        socTitle.style.opacity = '0';
        socLinks.forEach(function (s) { s.style.opacity = '0'; s.style.transform = 'translateY(25px)'; });
      }
      function stateOpen() {
        prelayersBox.style.opacity = '1';
        layers.forEach(function (l) { l.style.transform = 'translateX(0)'; });
        panel.style.transform = 'translateX(0)';
        panel.style.opacity = '1';
        panel.setAttribute('aria-hidden', 'false');
        labels.forEach(function (l) { l.style.transform = 'translateY(0) rotate(0deg)'; });
        socTitle.style.opacity = '1';
        socLinks.forEach(function (s) { s.style.opacity = '1'; s.style.transform = 'translateY(0)'; });
      }
      function cancelAnims() {
        animations.forEach(function (a) { try { a.cancel(); } catch (e) {} });
        animations = [];
      }
      function pushAnim(a) { if (a) animations.push(a); return a; }

      function playOpen() {
        cancelAnims();
        // Set the destination as the base style, then animate from the offscreen state.
        stateOpen();
        if (reduce) { setIcon(true, true); return; }
        var n = layers.length;
        var panelDelay = (n ? (n - 1) * 70 : 0) + (n ? 80 : 0);
        layers.forEach(function (l, i) {
          pushAnim(l.animate([
            { transform: 'translateX(' + offscreen() + ')' },
            { transform: 'translateX(0)' }
          ], { duration: 500, delay: i * 70, easing: EASE_OUT4, fill: 'backwards' }));
        });
        pushAnim(panel.animate([
          { transform: 'translateX(' + offscreen() + ')' },
          { transform: 'translateX(0)' }
        ], { duration: 650, delay: panelDelay, easing: EASE_OUT4, fill: 'backwards' }));
        var itemsStart = panelDelay + 650 * 0.15;
        labels.forEach(function (l, i) {
          pushAnim(l.animate([
            { transform: 'translateY(140%) rotate(10deg)' },
            { transform: 'translateY(0) rotate(0deg)' }
          ], { duration: 820, delay: itemsStart + i * 100, easing: EASE_OUT4, fill: 'backwards' }));
        });
        var socStart = panelDelay + 650 * 0.4 + 190;
        pushAnim(socTitle.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: socStart, easing: EASE_OUT2, fill: 'backwards' }));
        socLinks.forEach(function (s, i) {
          pushAnim(s.animate([
            { opacity: 0, transform: 'translateY(25px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 550, delay: socStart + 40 + i * 80, easing: EASE_OUT3, fill: 'backwards' }));
        });
      }
      function playClose() {
        cancelAnims();
        if (reduce) { stateClosed(); return; }
        var dest = offscreen();
        layers.forEach(function (l, i) {
          l.style.transform = 'translateX(' + dest + ')';
          pushAnim(l.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + dest + ')' }],
            { duration: 320, delay: i * 22, easing: EASE_IN3, fill: 'backwards' }));
        });
        panel.style.transform = 'translateX(' + dest + ')';
        var closeAnim = pushAnim(panel.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + dest + ')' }],
          { duration: 320, easing: EASE_IN3, fill: 'backwards' }));
        closeAnim.onfinish = function () {
          if (!alive || open) return;
          panel.setAttribute('aria-hidden', 'true');
          labels.forEach(function (l) { l.style.transform = 'translateY(140%) rotate(10deg)'; });
          socTitle.style.opacity = '0';
          socLinks.forEach(function (s) { s.style.opacity = '0'; s.style.transform = 'translateY(25px)'; });
        };
      }
      function setIcon(opening, instant) {
        icon.style.transform = opening ? 'rotate(225deg)' : 'rotate(0deg)';
        if (instant || reduce) return;
        if (opening) icon.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(225deg)' }], { duration: 800, easing: EASE_OUT4 });
        else icon.animate([{ transform: 'rotate(225deg)' }, { transform: 'rotate(0deg)' }], { duration: 350, easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' });
      }
      function setText(opening, instant) {
        var current = opening ? 'Menu' : 'Close';
        var target = opening ? 'Close' : 'Menu';
        var seq = [current], lastLabel = current;
        for (var i = 0; i < 3; i++) { lastLabel = lastLabel === 'Menu' ? 'Close' : 'Menu'; seq.push(lastLabel); }
        if (lastLabel !== target) seq.push(target);
        seq.push(target);
        textInner.innerHTML = seq.map(function (l) { return '<span class="v9-sm-toggle-line">' + l + '</span>'; }).join('');
        if (instant || reduce) {
          textInner.style.transform = 'translateY(-' + ((seq.length - 1) / seq.length * 100) + '%)';
          return;
        }
        var count = seq.length;
        var shift = ((count - 1) / count) * 100;
        textInner.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-' + shift + '%)' }],
          { duration: 500 + count * 70, easing: EASE_OUT4, fill: 'forwards' });
      }
      function applyOpen(next, instant) {
        if (open === next && !instant) return;
        open = next;
        wrap.toggleAttribute('data-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        toggleBtn.textContent = open ? 'Close menu' : 'Open menu';
        toggleBtn.classList.toggle('on', open);
        if (open) playOpen(); else playClose();
        setIcon(open, instant);
        setText(open, instant);
        if (out) out('staggered_menu → ' + (open ? 'opened' : 'closed'));
      }
      function onToggle() { applyOpen(!open, false); }
      function onDocDown(e) {
        if (!open) return;
        if (toggle.contains(e.target) || panel.contains(e.target)) return;
        if (root.contains(e.target) && e.target.closest && e.target.closest('[data-act]')) return;
        applyOpen(false, false);
      }
      function onKey(e) {
        if (e.key !== 'Escape' || !open) return;
        applyOpen(false, false);
        toggle.focus();
      }
      function onSide() {
        var wasOpen = open;
        cancelAnims();
        open = false;
        wrap.removeAttribute('data-open');
        side = side === 'right' ? 'left' : 'right';
        wrap.setAttribute('data-position', side);
        sideBtn.textContent = 'Side: ' + (side === 'right' ? 'Right' : 'Left');
        sideBtn.classList.toggle('on', side === 'left');
        stateClosed();
        toggle.setAttribute('aria-expanded', 'false');
        toggleBtn.textContent = 'Open menu';
        toggleBtn.classList.remove('on');
        setIcon(false, true);
        setText(false, true);
        if (wasOpen) applyOpen(true, true);
        if (out) out('staggered_menu → side ' + side);
      }
      itemBtns.forEach(function (b, i) {
        b.addEventListener('click', function () {
          applyOpen(false, false);
          if (out) out('staggered_menu → ' + ITEMS[i].toLowerCase());
        });
      });
      socLinks.forEach(function (s, i) {
        s.addEventListener('click', function () {
          applyOpen(false, false);
          if (out) out('staggered_menu → ' + SOCIALS[i].toLowerCase());
        });
      });
      toggle.addEventListener('click', onToggle);
      toggleBtn.addEventListener('click', onToggle);
      sideBtn.addEventListener('click', onSide);
      document.addEventListener('pointerdown', onDocDown);
      document.addEventListener('keydown', onKey);

      resetText();
      stateClosed();
      setIcon(false, true);
      setText(false, true);

      return function cleanup() {
        alive = false;
        cancelAnims();
        document.removeEventListener('pointerdown', onDocDown);
        document.removeEventListener('keydown', onKey);
      };
    }
  };
})();
