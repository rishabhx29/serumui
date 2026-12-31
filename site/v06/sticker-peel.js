/* SerumUI — Sticker Peel.
   Die-cut stickers with a thick paper border and soft shadow. Hover near the
   top edge to curl the corner back toward the pointer; click to pull one off,
   then a fresh sticker settles back into its slot. */
(function (global) {
  'use strict';

  var STICKERS = [
    { src: 'assets/cyber.webp',        x: 6,  y: 52, rot: -9,  shape: 'circle', s: 116 },
    { src: 'assets/iceland.webp',      x: 26, y: 33, rot: 7,   shape: 'round',  s: 132 },
    { src: 'assets/japan.webp',        x: 48, y: 4,  rot: -6,  shape: 'circle', s: 124 },
    { src: 'assets/norway.webp',       x: 77, y: 4,  rot: 11,  shape: 'round',  s: 122 },
    { src: 'assets/switzerland.webp',  x: 65, y: 49, rot: -4,  shape: 'circle', s: 134 },
    { src: 'assets/nz.webp',           x: 40, y: 56, rot: 5,   shape: 'round',  s: 130 }
  ];

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function mount(host, options) {
    var opts = Object.assign({ onStatus: null }, options || {});
    var peeled = 0;
    var uid = 'v6sp' + Math.random().toString(36).slice(2, 8);

    host.innerHTML =
      '<div class="v6-sp-board">' +
        '<div class="v6-sp-head"><span class="v6-sp-kicker">STICKERS · 06 IN THE PACK</span>' +
          '<div class="v6-sp-title">Peel one off<br><em>stick another on</em></div></div>' +
        '<div class="v6-sp-field"></div>' +
        '<div class="v6-sp-foot"><span>HOVER TO PEEL · CLICK TO PULL OFF</span>' +
          '<span class="v6-sp-count">PEELED <b>00</b></span></div>' +
      '</div>';

    var board = host.querySelector('.v6-sp-board');
    var field = host.querySelector('.v6-sp-field');
    var countEl = host.querySelector('.v6-sp-count b');
    var defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    defs.setAttribute('class', 'v6-sp-defs');
    defs.setAttribute('aria-hidden', 'true');
    defs.innerHTML =
      '<defs>' +
        '<linearGradient id="' + uid + '-paper" x1="0" y1="0" x2="0.7" y2="1">' +
          '<stop offset="0%" stop-color="var(--text)"/>' +
          '<stop offset="65%" stop-color="var(--stone)"/>' +
          '<stop offset="100%" stop-color="color-mix(in srgb, var(--stone) 72%, var(--muted))"/>' +
        '</linearGradient>' +
      '</defs>';
    board.appendChild(defs);

    function emit(msg) { if (opts.onStatus) opts.onStatus(msg, peeled); }

    var worlds = STICKERS.map(function (cfg, idx) {
      var el = document.createElement('div');
      el.className = 'v6-sp v6-sp-' + cfg.shape;
      el.style.left = cfg.x + '%';
      el.style.top = cfg.y + '%';
      el.style.width = cfg.s + 'px';
      el.style.height = cfg.s + 'px';
      el.style.setProperty('--rot', cfg.rot + 'deg');
      el.innerHTML =
        '<div class="v6-sp-lift">' +
          '<div class="v6-sp-card">' +
            '<img src="' + cfg.src + '" alt="" draggable="false">' +
            '<svg class="v6-sp-curl" viewBox="0 0 ' + cfg.s + ' ' + cfg.s + '" preserveAspectRatio="none">' +
              '<path class="v6-sp-shadow" fill="rgba(0,0,0,.26)"></path>' +
              '<path class="v6-sp-paper" fill="url(#' + uid + '-paper)"></path>' +
            '</svg>' +
          '</div>' +
        '</div>';
      field.appendChild(el);
      var w = {
        cfg: cfg, idx: idx, el: el,
        card: el.querySelector('.v6-sp-card'),
        lift: el.querySelector('.v6-sp-lift'),
        clip: el.querySelector('.v6-sp-clip'),
        shadow: el.querySelector('.v6-sp-shadow'),
        paper: el.querySelector('.v6-sp-paper'),
        peel: 0, target: 0, detached: false, returnAt: 0, bornAt: performance.now()
      };
      w.el.classList.add('v6-sp-enter');
      var delay = idx * 60;
      setTimeout(function () { w.el.classList.remove('v6-sp-enter'); }, delay + 40);

      w.el.addEventListener('pointermove', function (e) {
        if (w.detached) return;
        var r = w.el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        var topProx = clamp(1 - y / 0.62, 0, 1);
        var sideProx = clamp((x - 0.15) / 0.7, 0, 1);
        w.target = topProx * (0.35 + 0.65 * sideProx);
      });
      w.el.addEventListener('pointerleave', function () { w.target = 0; });
      w.el.addEventListener('click', function () {
        if (w.detached) return;
        w.detached = true;
        w.target = 1;
        peeled++;
        countEl.textContent = String(peeled).padStart(2, '0');
        w.el.classList.add('v6-sp-off');
        emit('pulled ' + peeled + ' sticker' + (peeled === 1 ? '' : 's'));
        w.returnAt = performance.now() + 1150;
      });
      return w;
    });

    var last = performance.now();
    var raf = 0;
    var disposed = false;

    function frame(now) {
      if (disposed) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      worlds.forEach(function (w) {
        if (w.detached && now > w.returnAt) {
          w.detached = false;
          w.target = 0;
          w.el.classList.remove('v6-sp-off');
          w.el.classList.add('v6-sp-enter');
          setTimeout(function () { w.el.classList.remove('v6-sp-enter'); }, 30);
          emit('stuck a fresh one');
        }
        var speed = w.detached ? 12 : 9;
        w.peel += (w.target - w.peel) * (1 - Math.exp(-speed * dt));
        var p = clamp(w.peel, 0, 1);
        var S = w.cfg.s;
        var cutX = S * (1 - 0.86 * p);
        var cutY = S * 0.48 * p;
        var cX = cutX + (S - cutX) * 0.52;
        var cY = cutY * 0.16;
        var base = 'M0,0 L' + cutX.toFixed(1) + ',0 Q' + cX.toFixed(1) + ',' + cY.toFixed(1) +
          ' ' + S + ',' + cutY.toFixed(1) + ' L' + S + ',' + S + ' L0,' + S + ' Z';
        w.card.style.clipPath = 'path("' + base + '")';
        if (p > 0.008) {
          var tipX = S - 62 * p;
          var tipY = cutY - 46 * p;
          var flap = 'M' + cutX.toFixed(1) + ',0 Q' + cX.toFixed(1) + ',' + cY.toFixed(1) +
            ' ' + S + ',' + cutY.toFixed(1) + ' L' + tipX.toFixed(1) + ',' + tipY.toFixed(1) +
            ' Q' + (cutX + 34 * p).toFixed(1) + ',' + (-28 * p).toFixed(1) + ' ' + cutX.toFixed(1) + ',0 Z';
          w.paper.setAttribute('d', flap);
          w.shadow.setAttribute('d', 'M' + cutX.toFixed(1) + ',2 Q' + cX.toFixed(1) + ',' + (cY + 8 * p).toFixed(1) +
            ' ' + S + ',' + (cutY + 10 * p).toFixed(1) + ' L' + (S - 6 * p).toFixed(1) + ',' + (cutY + 18 * p).toFixed(1) +
            ' Q' + cX.toFixed(1) + ',' + (cY + 14 * p).toFixed(1) + ' ' + cutX.toFixed(1) + ',2 Z');
          w.lift.style.setProperty('--lift', (p * 7).toFixed(2) + 'px');
        } else {
          w.paper.setAttribute('d', '');
          w.shadow.setAttribute('d', '');
          w.lift.style.setProperty('--lift', '0px');
        }
      });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    emit('ready · hover near the top edge of a sticker');
    return {
      peelAll: function () {
        worlds.forEach(function (w) { if (!w.detached) w.el.click(); });
      },
      reset: function () { peeled = 0; countEl.textContent = '00'; },
      dispose: function () { disposed = true; cancelAnimationFrame(raf); }
    };
  }

  global.SerumStickerPeel = { mount: mount };
})(window);
