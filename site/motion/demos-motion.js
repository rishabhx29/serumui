/* SerumUI — previews of serumui.motion. Every position on these pages comes from Blood, as WebAssembly. */
(function () {
  'use strict';
  var here = document.currentScript.src;
  var loading = null;

  function load() {
    loading = loading || import(new URL('serum-motion.js?v=1', here).href).then(function (m) {
      return m.loadMotion(new URL('serum_motion.wasm?v=1', here).href);
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  /** `build(root, motion, out)` returns its cleanup. A palette change remounts on fresh markup. */
  function demo(html, build) {
    return {
      html: function () { return '<div class="stage-inner ps-root ps-bleed mo-root" id="d">' + html + '</div>'; },
      mount: function (root, out) {
        var clean = null, gone = false;
        root.innerHTML = html;
        load().then(function (motion) {
          if (!gone) clean = build(root, motion, out);
        }).catch(function (err) {
          console.warn(err);
          if (!gone) out('This preview needs WebAssembly');
        });
        return function () { gone = true; if (clean) clean(); };
      }
    };
  }

  function all(root, q) { return Array.prototype.slice.call(root.querySelectorAll(q)); }
  function out(text) { return '<div class="ps-out" data-out aria-live="polite">' + text + '</div>'; }

  /* ---------------- timeline ---------------- */
  var WORDS = 'Every frame timed in Blood'.split(' ').map(function (w) {
    return '<span class="mo-word"><span>' + w + '</span></span>';
  }).join(' ');
  var timeline = demo(
    '<div class="ps-panel mo-panel mo-title-card">' +
      '<div class="mo-rule"></div><p class="mo-kicker">Timeline</p>' +
      '<h3 class="mo-title">' + WORDS + '</h3>' +
      '<div class="mo-bars">' + Array(24).fill('<i></i>').join('') + '</div>' +
      '<div class="mo-seal" aria-hidden="true"></div>' +
    '</div>' +
    '<div class="ps-controls">' +
      '<button class="ps-btn" data-act="play">Play</button><button class="ps-btn" data-act="reverse">Reverse</button>' +
      '<input class="mo-scrub" type="range" min="0" max="1000" value="0" aria-label="Scrub the timeline">' +
      '<span class="ps-meta mo-clock">0.00 s</span>' +
    '</div>' + out('Drag the slider to scrub'),
    function (root, motion) {
      var scrub = root.querySelector('.mo-scrub'), clock = root.querySelector('.mo-clock');
      var length = 1;
      var t = motion.timeline({
        onUpdate: function (time, total) {
          length = total;
          if (document.activeElement !== scrub || !scrub.matches(':active')) scrub.value = String(Math.round(time / total * 1000));
          clock.textContent = time.toFixed(2) + ' s';
        }
      });
      t.to(root.querySelector('.mo-rule'), { scaleX: [0, 1] }, { duration: 0.9, ease: 'quintInOut' })
        .to(root.querySelector('.mo-kicker'), { opacity: [0, 1], x: [-14, 0] }, { duration: 0.5, at: '-=0.35' })
        .to(all(root, '.mo-word > span'), { y: [70, 0], rotate: [7, 0] }, { duration: 0.9, ease: 'expoOut', at: '-=0.3', stagger: 0.07 })
        .to(all(root, '.mo-bars i'), { scaleY: [0, 1] }, { duration: 0.7, ease: 'backOut', at: '-=0.7', stagger: 0.022 })
        .to(root.querySelector('.mo-seal'), { scale: [0, 1], rotate: [-140, 0] }, { duration: 0.9, ease: 'backOut', at: '-=0.8' });
      t.play();
      root.querySelector('[data-act=play]').onclick = function () { t.play(); };
      root.querySelector('[data-act=reverse]').onclick = function () { t.reverse(); };
      scrub.oninput = function () { t.seek(scrub.value / 1000 * length); };
      return t.dispose;
    });

  /* ---------------- smooth scroll ---------------- */
  var PARTS = [['Wheel', 'A wheel step moves a target. The page glides after it.'],
    ['Glide', 'Buttons run an eased glide. Turn the wheel and it lets go at once.'],
    ['Native', 'Touch, keyboard and the scrollbar stay with the browser.'],
    ['Edges', 'At either end, the page around it scrolls on.']];
  var scroll = demo(
    '<div class="ps-panel mo-panel mo-scroll-frame"><div class="mo-progress"><i></i></div>' +
      '<div class="mo-scroll" tabindex="0" role="region" aria-label="Smooth scrolling sample">' +
      PARTS.map(function (p, i) {
        return '<section class="mo-part"><b class="mo-ghost" aria-hidden="true">' + p[0] + '</b><h4>' + p[0] + '</h4><p>' + p[1] + '</p></section>';
      }).join('') + '</div></div>' +
    '<div class="ps-controls"><div class="ps-pills" role="group" aria-label="Jump to">' +
      PARTS.map(function (p, i) { return '<button class="ps-pill" data-part="' + i + '">' + p[0] + '</button>'; }).join('') +
    '</div><span class="ps-grow"></span><span class="ps-meta mo-speed">0 px/s</span></div>' + out('Scroll inside the panel'),
    function (root, motion) {
      var el = root.querySelector('.mo-scroll'), bar = root.querySelector('.mo-progress i');
      var parts = all(root, '.mo-part'), ghosts = all(root, '.mo-ghost'), pills = all(root, '[data-part]');
      var speed = root.querySelector('.mo-speed');
      var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var s = motion.scroll(el, {
        onUpdate: function (v) {
          bar.style.transform = 'scaleX(' + v.progress + ')';
          speed.textContent = Math.round(Math.abs(v.velocity)) + ' px/s';
          var best = 0;
          parts.forEach(function (p, i) {
            var from = p.offsetTop - v.offset;
            if (from < el.clientHeight / 2) best = i;
            if (!still) ghosts[i].style.transform = 'translateY(' + from * 0.35 + 'px)';
          });
          pills.forEach(function (b, i) { b.classList.toggle('on', i === best); });
        }
      });
      pills.forEach(function (b, i) { b.onclick = function () { s.to(parts[i].offsetTop, { duration: 1.1 }); }; });
      return s.dispose;
    });

  /* ---------------- drag ---------------- */
  var CARDS = ['Crimson', 'Arterial', 'Slate', 'Ember', 'Plasma'];
  var drag = demo(
    '<div class="ps-panel mo-panel mo-rail" tabindex="0" role="group" aria-label="Card rail. Arrow keys move it."><div class="mo-track">' +
      CARDS.map(function (c, i) {
        return '<div class="mo-card" style="--k:' + i + '"><span></span><b>' + c + '</b></div>';
      }).join('') + '</div></div>' +
    '<div class="ps-controls"><div class="ps-pills" role="group" aria-label="Cards">' +
      CARDS.map(function (c, i) { return '<button class="ps-pill" data-card="' + i + '">' + c + '</button>'; }).join('') +
    '</div></div>' + out('Drag or throw the cards. They settle on the nearest one'),
    function (root, motion, say) {
      var rail = root.querySelector('.mo-rail'), track = root.querySelector('.mo-track');
      var cards = all(root, '.mo-card'), pills = all(root, '[data-card]');
      var d = null, step = 0, at = 0;
      function build() {
        if (d) d.dispose();
        step = cards[1].offsetLeft - cards[0].offsetLeft;
        track.style.paddingLeft = track.style.paddingRight = Math.max(0, (rail.clientWidth - cards[0].offsetWidth) / 2) + 'px';
        d = motion.drag(track, {
          x: { min: -step * (cards.length - 1), max: 0, snap: cards.map(function (_, i) { return -step * i; }) },
          onMove: function (x) {
            var now = Math.max(0, Math.min(cards.length - 1, Math.round(-x / step)));
            cards.forEach(function (c, i) {
              var off = Math.min(1, Math.abs(-x / step - i));
              c.style.transform = 'scale(' + (1 - off * 0.12) + ')';
              c.style.opacity = String(1 - off * 0.45);
            });
            pills.forEach(function (b, i) { b.classList.toggle('on', i === now); });
            at = now;
          },
          onRest: function () { say(CARDS[at] + ' is in front'); }
        });
        d.go(-step * at);
      }
      build();
      var width = rail.clientWidth;
      var sizes = new ResizeObserver(function () { if (rail.clientWidth !== width) { width = rail.clientWidth; build(); } });
      sizes.observe(rail);
      function go(i) { d.go(-step * Math.max(0, Math.min(cards.length - 1, i))); }
      pills.forEach(function (b, i) { b.onclick = function () { go(i); }; });
      rail.onkeydown = function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        go(at + (e.key === 'ArrowRight' ? 1 : -1));
      };
      return function () { sizes.disconnect(); d.dispose(); };
    });

  /* ---------------- layout ---------------- */
  var TILES = [['Pulse', 2], ['Vein', 1], ['Clot', 1], ['Plasma', 1], ['Serum', 2], ['Marrow', 1], ['Iron', 1], ['Valve', 1]];
  var layout = demo(
    '<div class="ps-panel mo-panel mo-grid">' + TILES.map(function (t, i) {
      return '<button class="mo-tile" data-span="' + t[1] + '" style="--k:' + i + '"><b>' + t[0] + '</b></button>';
    }).join('') + '</div>' +
    '<div class="ps-controls"><button class="ps-btn" data-act="shuffle">Shuffle</button><button class="ps-btn" data-act="sort">Sort A–Z</button>' +
      '<span class="ps-grow"></span><button class="ps-btn" data-act="list" aria-pressed="false">List view</button></div>' +
    out('Select a tile to make it wide'),
    function (root, motion) {
      var grid = root.querySelector('.mo-grid'), l = motion.layout(grid);
      var listBtn = root.querySelector('[data-act=list]');
      function order(sort) {
        l.change(function () { sort(all(grid, '.mo-tile')).forEach(function (t) { grid.appendChild(t); }); });
      }
      root.querySelector('[data-act=shuffle]').onclick = function () {
        order(function (a) {
          for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
          return a;
        });
      };
      root.querySelector('[data-act=sort]').onclick = function () {
        order(function (a) { return a.sort(function (p, q) { return p.textContent.localeCompare(q.textContent); }); });
      };
      listBtn.onclick = function () {
        l.change(function () {
          var on = grid.classList.toggle('is-list');
          listBtn.textContent = on ? 'Grid view' : 'List view';
          listBtn.setAttribute('aria-pressed', String(on));
        });
      };
      grid.onclick = function (e) {
        var t = e.target.closest('.mo-tile');
        if (t) l.change(function () { t.dataset.span = t.dataset.span === '2' ? '1' : '2'; });
      };
      return l.dispose;
    });

  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.timeline_reveal = timeline;
  window.V04_DEMOS.smooth_scroll = scroll;
  window.V04_DEMOS.drag_snap = drag;
  window.V04_DEMOS.layout_shuffle = layout;
})();
