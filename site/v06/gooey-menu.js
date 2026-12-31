/* SerumUI — Gooey Menu.
   Liquid dropdown: a pill trigger and a panel that drops out from behind it,
   fused by an SVG Gaussian-blur + alpha threshold metaball filter. Spring
   physics drives the drop, grow and staggered option rows. */
(function (global) {
  'use strict';

  var W = 306, PILL_H = 56, GAP = 12, ROW_H = 44, PANEL_PAD = 10;
  var DEFAULT_OPTIONS = ['Home', 'About', 'Projects', 'Contact', 'Book a call', 'Follow us'];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function spring(stiffness, damping, mass) {
    return { x: 0, v: 0, k: stiffness, c: damping, m: mass };
  }
  function stepSpring(s, target, dt) {
    var sub = 4, h = dt / sub;
    for (var i = 0; i < sub; i++) {
      var a = (-s.k * (s.x - target) - s.c * s.v) / s.m;
      s.v += a * h;
      s.x += s.v * h;
    }
    return s.x;
  }

  function mount(host, options) {
    var opts = Object.assign({
      options: DEFAULT_OPTIONS,
      onStatus: null,
      onSelect: null
    }, options || {});
    var items = (opts.options && opts.options.length) ? opts.options : DEFAULT_OPTIONS;
    var panelH = items.length * ROW_H + PANEL_PAD * 2;
    var panelY = PILL_H + GAP;
    var totalH = panelY + panelH + 16;
    var uid = 'v6goo' + Math.random().toString(36).slice(2, 9);

    host.innerHTML =
      '<div class="v6-goo" style="width:' + W + 'px;height:' + totalH + 'px">' +
        '<svg width="0" height="0" aria-hidden="true" class="v6-goo-defs"><defs>' +
          '<filter id="' + uid + '-goo" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">' +
            '<feGaussianBlur in="SourceGraphic" stdDeviation="11" result="blur"/>' +
            '<feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12" result="goo"/>' +
            '<feComposite in="SourceGraphic" in2="goo" operator="atop"/>' +
          '</filter>' +
        '</defs></svg>' +
        '<div class="v6-goo-surface" style="height:' + totalH + 'px;filter:url(#' + uid + '-goo)">' +
          '<div class="v6-goo-blob v6-goo-pill" style="width:' + W + 'px;height:' + PILL_H + 'px;border-radius:' + (PILL_H / 2) + 'px"></div>' +
          '<div class="v6-goo-blob v6-goo-panel" style="width:' + W + 'px;height:' + panelH + 'px"></div>' +
        '</div>' +
        '<button type="button" class="v6-goo-trigger" aria-haspopup="listbox" aria-expanded="false" style="width:' + W + 'px;height:' + PILL_H + 'px;border-radius:' + (PILL_H / 2) + 'px">' +
          '<span class="v6-goo-selected"></span>' +
          '<svg viewBox="0 0 24 24" class="v6-goo-chev"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
        '<ul class="v6-goo-list" role="listbox" aria-label="Menu options" style="width:' + W + 'px;top:' + panelY + 'px;padding:' + PANEL_PAD + 'px 0">' +
          items.map(function (s, i) {
            return '<li role="option" data-i="' + i + '" style="height:' + ROW_H + 'px">' +
              '<span>' + esc(s) + '</span><span class="v6-goo-dot"></span></li>';
          }).join('') +
        '</ul>' +
      '</div>';

    var root = host.querySelector('.v6-goo');
    var trigger = host.querySelector('.v6-goo-trigger');
    var selectedEl = host.querySelector('.v6-goo-selected');
    var chev = host.querySelector('.v6-goo-chev');
    var panel = host.querySelector('.v6-goo-panel');
    var list = host.querySelector('.v6-goo-list');
    var rows = Array.prototype.slice.call(host.querySelectorAll('.v6-goo-list li'));

    var open = false;
    var selected = 0;
    var active = 0;
    var openTime = 0;
    var sx = spring(240, 17, 1);      // DROP_SPRING
    var gx = spring(210, 22, 1);      // GROW_SPRING
    var rx = spring(420, 26, 1);      // ROW_SPRING
    var last = performance.now();
    var raf = 0;
    var disposed = false;

    function emit() {
      if (opts.onStatus) opts.onStatus(open ? 'open' : 'closed', items[selected], active);
    }
    function syncRows() {
      rows.forEach(function (el, i) {
        el.classList.toggle('active', i === active);
        el.classList.toggle('selected', i === selected);
      });
      selectedEl.textContent = items[selected];
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      list.setAttribute('aria-hidden', open ? 'false' : 'true');
      emit();
    }
    function toggle() {
      open = !open;
      openTime = performance.now();
      chev.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
      syncRows();
    }
    function choose(i) {
      selected = i;
      active = i;
      open = false;
      openTime = performance.now();
      chev.style.transform = 'rotate(0deg)';
      syncRows();
      if (opts.onSelect) opts.onSelect(items[i], i);
    }

    function frame(now) {
      if (disposed) return;
      var dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      var progress = stepSpring(sx, open ? 1 : 0, dt);
      var grow = stepSpring(gx, open ? 1 : 0, dt);
      var rowP = stepSpring(rx, open ? 1 : 0, dt);
      var elapsed = (now - openTime) / 1000;

      // Closed: panel is collapsed onto the trigger pill (scaleX/scaleY to pill size).
      var scaleX = (1 - grow) * (W / W) + grow * 1;
      var scaleY = (1 - grow) * (PILL_H / panelH) + grow * 1;
      var tx = progress * 0; // align='start'
      var ty = progress * panelY;
      var rad = 22 * grow + (PILL_H / 2) * (1 - grow);
      panel.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' +
        scaleX.toFixed(4) + ',' + scaleY.toFixed(4) + ')';
      panel.style.borderRadius = rad.toFixed(2) + 'px / ' + (rad * panelH / W).toFixed(2) + 'px';
      panel.style.transformOrigin = '0% 0%';

      list.style.pointerEvents = open ? 'auto' : 'none';
      rows.forEach(function (el, i) {
        var delay = open ? 0.12 + i * 0.035 : (items.length - 1 - i) * 0.015;
        var local = open ? Math.max(0, Math.min(1, (elapsed - delay) / 0.28)) : rowP;
        var alpha = open ? local : Math.max(0, 1 - local);
        var y = open ? (1 - local) * -10 : (1 - alpha) * -10;
        el.style.opacity = alpha.toFixed(3);
        el.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
      });
      raf = requestAnimationFrame(frame);
    }

    trigger.addEventListener('click', toggle);
    rows.forEach(function (el, i) {
      el.addEventListener('mouseenter', function () { active = i; syncRows(); });
      el.addEventListener('click', function () { choose(i); });
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) { open = false; openTime = performance.now(); chev.style.transform = 'rotate(0deg)'; syncRows(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; syncRows(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; syncRows(); }
      else if (e.key === 'Enter' && open) { e.preventDefault(); choose(active); }
    });
    syncRows();
    raf = requestAnimationFrame(frame);
    return {
      toggle: toggle,
      open: function () { if (!open) toggle(); },
      close: function () { if (open) toggle(); },
      select: choose,
      dispose: function () { disposed = true; cancelAnimationFrame(raf); }
    };
  }

  global.SerumGooeyMenu = { mount: mount, DEFAULT_OPTIONS: DEFAULT_OPTIONS };
})(window);
