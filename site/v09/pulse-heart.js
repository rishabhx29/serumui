/* SerumUI — Round 09 demo: Pulse Heart
 * Ported from React Bits (PulseHeart) via reactbits.dev (MIT).
 * Like button that contracts to a dot, flips colour and pulses back as the
 * count ticks over. Zero dependencies. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var OUT = 0.4;
  var ICONS = {
    heart: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
    star: 'M12 2.6l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.62 6.12 20.7l1.12-6.54L2.48 9.52l6.58-.96L12 2.6z',
    thumb: 'M7 10.5V20H4.4A1.4 1.4 0 0 1 3 18.6v-6.7a1.4 1.4 0 0 1 1.4-1.4H7zm0 0l4.2-7.4a1.9 1.9 0 0 1 3.5 1.2L13.6 9h4.9a2.1 2.1 0 0 1 2.06 2.55l-1.5 6.6A2.4 2.4 0 0 1 16.72 20H7V10.5z'
  };

  function swellOf(t, c) {
    var u = t - 1;
    var back = 1 + (c + 1) * u * u * u + c * u * u;
    return t <= 0 ? 0 : t < OUT ? 1 - Math.pow(1 - t / OUT, 3) : 1 - back;
  }

  function createPulse(btn, cfg) {
    var V = window.V09;
    var reduce = V.reduced();
    var liked = !!cfg.liked;
    var count = cfg.count;
    var label = cfg.label;
    var duration = cfg.duration || 560;
    var dot = 0.3;
    var overshoot = 1.55;
    var beat = 6;
    var rollMs = 350;

    var pill = btn.querySelector('.v9-ph-pill');
    var heart = btn.querySelector('.v9-ph-heart');
    var glyph = btn.querySelector('.v9-ph-glyph');
    var slot = btn.querySelector('.v9-ph-slot');
    var roll = btn.querySelector('.v9-ph-roll');
    var sr = btn.querySelector('.v9-ph-sr');
    var rollTimer = 0;

    function paint() {
      btn.setAttribute('data-liked', String(liked));
      btn.setAttribute('aria-pressed', String(liked));
      sr.textContent = label + (cfg.showCount ? ', ' + V.fmt(count) : '');
    }
    function setCountInstant(n) {
      if (!roll) return;
      var txt = cfg.showCount ? V.fmt(n) : '';
      roll.children[0].textContent = txt;
      roll.children[1].textContent = txt;
      roll.style.transition = 'none';
      roll.style.transform = 'translateY(0)';
    }
    function startRoll(from, to) {
      if (!roll || !cfg.showCount || from === to) { setCountInstant(to); return; }
      var a = V.fmt(from), b = V.fmt(to), up = to > from;
      clearTimeout(rollTimer);
      roll.style.transition = 'none';
      if (up) {
        roll.children[0].textContent = a;
        roll.children[1].textContent = b;
        roll.style.transform = 'translateY(0)';
      } else {
        roll.children[0].textContent = b;
        roll.children[1].textContent = a;
        roll.style.transform = 'translateY(-1em)';
      }
      void roll.offsetHeight;
      roll.style.transition = 'transform ' + rollMs + 'ms cubic-bezier(.23,1,.32,1)';
      roll.style.transform = up ? 'translateY(-1em)' : 'translateY(0)';
      rollTimer = setTimeout(function () {
        roll.style.transition = 'none';
        roll.children[0].textContent = b;
        roll.children[1].textContent = b;
        roll.style.transform = 'translateY(0)';
      }, rollMs + 40);
    }

    var raf = 0, swell = 0, shownLiked = liked, shownCount = count, running = false;

    function finishInstant(nextLiked, nextCount) {
      shownLiked = nextLiked; shownCount = nextCount;
      liked = nextLiked; count = nextCount;
      paint();
      setCountInstant(nextCount);
      if (glyph) glyph.removeAttribute('transform');
      heart.style.transform = '';
      pill.style.transform = '';
      btn.removeAttribute('data-running');
      btn.setAttribute('data-instant', '');
      setTimeout(function () { btn.removeAttribute('data-instant'); }, 240);
    }

    function run(nextLiked, nextCount) {
      var initial = swell;
      var prevCount = count;
      btn.setAttribute('data-running', '');
      var swapped = false, prev = 0;
      var t0 = performance.now();
      function tick(now) {
        raf = 0;
        var t = duration > 0 ? Math.min(1, (now - t0) / duration) : 1;
        var step = prev ? now - prev : 1000 / 60;
        prev = now;
        var s = t < OUT ? initial + (1 - initial) * swellOf(t, overshoot) : swellOf(t, overshoot);
        swell = s;
        var k = 1 - (1 - dot) * s;
        if (glyph) glyph.setAttribute('transform', 'translate(12 12) scale(' + k.toFixed(4) + ') translate(-12 -12)');
        else heart.style.transform = 'scale(' + k.toFixed(4) + ')';
        pill.style.transform = 'scale(' + (1 - (beat / 100) * s).toFixed(4) + ')';
        if (!swapped && t + step / 2 / duration >= OUT) {
          swapped = true;
          liked = nextLiked; count = nextCount;
          shownLiked = nextLiked; shownCount = nextCount;
          btn.setAttribute('data-liked', String(nextLiked));
          btn.setAttribute('aria-pressed', String(nextLiked));
          sr.textContent = label + (cfg.showCount ? ', ' + V.fmt(nextCount) : '');
          startRoll(prevCount, nextCount);
        }
        if (t < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }
        if (glyph) glyph.removeAttribute('transform');
        heart.style.transform = '';
        pill.style.transform = '';
        btn.removeAttribute('data-running');
        liked = nextLiked; count = nextCount;
        shownLiked = nextLiked; shownCount = nextCount;
      }
      raf = requestAnimationFrame(tick);
    }

    function onClick(e) {
      if (btn.disabled) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; clearTimeout(rollTimer); if (glyph) glyph.removeAttribute('transform'); heart.style.transform = ''; pill.style.transform = ''; btn.removeAttribute('data-running'); }
      var viaPointer = e.detail !== 0;
      var nextLiked = !liked;
      var nextCount = Math.max(0, count + (nextLiked ? 1 : -1));
      if (viaPointer && !reduce) run(nextLiked, nextCount);
      else finishInstant(nextLiked, nextCount);
    }
    function onDown() { if (!reduce) btn.setAttribute('data-pressed', ''); }
    function onUp() { btn.removeAttribute('data-pressed'); }

    btn.addEventListener('click', onClick);
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointerleave', onUp);
    btn.addEventListener('pointercancel', onUp);

    // settle initial state
    liked = cfg.liked; count = cfg.count;
    shownLiked = liked; shownCount = count;
    paint();
    setCountInstant(count);
    if (glyph) glyph.removeAttribute('transform');

    return {
      destroy: function () {
        cancelAnimationFrame(raf);
        clearTimeout(rollTimer);
        btn.removeEventListener('click', onClick);
        btn.removeEventListener('pointerdown', onDown);
        btn.removeEventListener('pointerup', onUp);
        btn.removeEventListener('pointerleave', onUp);
        btn.removeEventListener('pointercancel', onUp);
      }
    };
  }

  function pulseHTML(slot, icon, count, liked, showCount) {
    var d = ICONS[icon];
    var txt = window.V09 ? window.V09.fmt(count) : String(count);
    return '<button type="button" class="v9-ph" data-ph="' + slot + '" data-liked="' + (liked ? 'true' : 'false') + '"' +
      (showCount ? '' : ' data-no-count') + ' aria-pressed="' + (liked ? 'true' : 'false') + '">' +
      '<span class="v9-ph-pill">' +
        '<span class="v9-ph-heart" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">' +
            '<g class="v9-ph-glyph"><path d="' + d + '" fill-rule="evenodd"/></g>' +
          '</svg>' +
        '</span>' +
        (showCount ? '<span class="v9-ph-count" aria-hidden="true"><span class="v9-ph-slot"><span class="v9-ph-roll"><span>' + txt + '</span><span>' + txt + '</span></span></span></span>' : '') +
        '<span class="v9-ph-sr"></span>' +
      '</span>' +
    '</button>';
  }

  window.V04_DEMOS.pulse_heart = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ph-showcase">' +
            '<div class="v9-ph-item" style="--ph-liked: var(--accent); --ph-size: 38px">' + pulseHTML('like', 'heart', 999, true, true) + '<span class="v9-ph-label">Like</span></div>' +
            '<div class="v9-ph-item" style="--ph-liked: var(--warn); --ph-size: 38px">' + pulseHTML('fav', 'star', 342, false, true) + '<span class="v9-ph-label">Favorite</span></div>' +
            '<div class="v9-ph-item" style="--ph-liked: var(--link); --ph-size: 38px">' + pulseHTML('reco', 'thumb', 96, false, true) + '<span class="v9-ph-label">Recommend</span></div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Pulse heart controls">' +
            '<span class="v9-dock-label">Pulse</span>' +
            '<button type="button" data-act="reset">Reset counts</button>' +
            '<button type="button" data-act="sym">Symbol only</button>' +
          '</div>' +
          '<p class="v9-hint">Click any pill — the glyph contracts to a dot, flips colour, and pulses back as the count rolls over.</p>' +
          '<p class="v9-readout" data-out>pulse_heart · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var showCount = true;
      var defs = [
        { key: 'like', icon: 'heart', label: 'Like', count: 999, liked: true },
        { key: 'fav', icon: 'star', label: 'Favorite', count: 342, liked: false },
        { key: 'reco', icon: 'thumb', label: 'Recommend', count: 96, liked: false }
      ];
      var instances = [];
      var resetBtn = root.querySelector('[data-act="reset"]');
      var symBtn = root.querySelector('[data-act="sym"]');
      var showcase = root.querySelector('.v9-ph-showcase');

      function build() {
        instances.forEach(function (inst) { inst.destroy(); });
        instances = [];
        defs.forEach(function (d) {
          var btn = root.querySelector('[data-ph="' + d.key + '"]');
          if (!btn) return;
          // rebuild slot internals for the symbol toggle
          var existing = btn.querySelector('.v9-ph-pill');
          if (existing) {
            var wrap = document.createElement('div');
            wrap.innerHTML = pulseHTML(d.key, d.icon, d.count, d.liked, showCount);
            btn.replaceWith(wrap.firstElementChild);
          }
          var fresh = root.querySelector('[data-ph="' + d.key + '"]');
          var inst = createPulse(fresh, { icon: d.icon, label: d.label, count: d.count, liked: d.liked, showCount: showCount });
          instances.push({
            destroy: inst.destroy,
            reset: function () { /* replaced on rebuild */ }
          });
          fresh.addEventListener('click', function () {
            var likedNow = fresh.getAttribute('data-liked') === 'true';
            if (out) out('pulse_heart → ' + d.label + ' ' + (likedNow ? 'on' : 'off'));
          });
        });
      }
      function onReset() {
        defs = [
          { key: 'like', icon: 'heart', label: 'Like', count: 999, liked: true },
          { key: 'fav', icon: 'star', label: 'Favorite', count: 342, liked: false },
          { key: 'reco', icon: 'thumb', label: 'Recommend', count: 96, liked: false }
        ];
        build();
        if (out) out('pulse_heart → counts reset');
      }
      function onSym() {
        showCount = !showCount;
        symBtn.textContent = showCount ? 'Symbol only' : 'Show counts';
        symBtn.classList.toggle('on', !showCount);
        showcase.classList.toggle('v9-ph-showcase--sym', !showCount);
        build();
        if (out) out('pulse_heart → counts ' + (showCount ? 'visible' : 'hidden'));
      }
      resetBtn.addEventListener('click', onReset);
      symBtn.addEventListener('click', onSym);
      build();

      return function cleanup() {
        instances.forEach(function (inst) { inst.destroy(); });
        resetBtn.removeEventListener('click', onReset);
        symBtn.removeEventListener('click', onSym);
      };
    }
  };
})();
