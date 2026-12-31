/* SerumUI — Round 09 demo: Hero section
 * Original SerumUI block. Editorial centered hero with an italic serif accent,
 * install command with copy, a stat strip and a three-tile component tray. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PALETTE = ['#e8605b', '#93baed', '#7ccd8e', '#e0ae57', '#d96b8a', '#f3f1ed'];
  var ARROW = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var HEART = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.7 2.4 5 6 5c2.2 0 3.6 1.2 4.5 2.5.3.4.9.4 1.2 0C12.6 6.2 14 5 16.2 5 19.8 5 21.8 8.7 22.2 11.7 19.7 16.4 12 21 12 21z"/></svg>';
  var COPY = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  var TICK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  window.V04_DEMOS.hero_section = {
    html: function () {
      var pal = PALETTE.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('');
      var bars = [38, 62, 46, 84, 58, 96, 72].map(function (h) { return '<i style="height:' + h + '%"></i>'; }).join('');
      return '<div class="stage-inner v9-root v9-bleed" id="d">' +
        '<div class="v9-stage">' +
          '<section class="v9-hs" aria-labelledby="v9-hs-title">' +
            '<div class="v9-hs-atmo" aria-hidden="true">' +
              '<div class="v9-hs-dots"></div>' +
              '<div class="v9-hs-aur v9-hs-aur--a"></div>' +
              '<div class="v9-hs-aur v9-hs-aur--b"></div>' +
              '<div class="v9-hs-aur v9-hs-aur--c"></div>' +
              '<div class="v9-hs-guides"><i></i><i></i><i></i></div>' +
              '<div class="v9-hs-horizon"></div>' +
            '</div>' +
            '<div class="v9-hs-inner">' +
              '<span class="v9-hs-badge"><i></i><span><b>SerumUI 0.9</b> &middot; 28 new components</span><span class="v9-hs-new">New drop</span></span>' +
              '<h1 class="v9-hs-title" id="v9-hs-title">Components with a <span class="v9-hs-em">pulse<svg viewBox="0 0 220 26" fill="none" preserveAspectRatio="none" aria-hidden="true"><path d="M6 18C50 7 122 4 214 13" stroke="currentColor" stroke-width="3" stroke-linecap="round" pathLength="1"/></svg></span>, built to ship.</h1>' +
              '<p class="v9-hs-sub">A native component library for Blood: <b>buttons, cards, navs and inputs</b> with real spring motion, six palettes and zero CSS. Copy a file, pass a message, done.</p>' +
              '<div class="v9-hs-cta">' +
                '<button type="button" class="v9-hs-solid" data-hs-act="explore"><span>Explore the drop</span><span class="v9-hs-arr">' + ARROW + '</span></button>' +
                '<button type="button" class="v9-hs-line" data-hs-act="palettes"><span class="v9-hs-pal" aria-hidden="true">' + pal + '</span><span>Browse 6 palettes</span></button>' +
              '</div>' +
              '<div class="v9-hs-install">' +
                '<span class="v9-hs-prompt" aria-hidden="true">$</span>' +
                '<code>npm i serum-ui</code>' +
                '<button type="button" class="v9-hs-copy" data-hs-copy aria-label="Copy install command">' + COPY + '<span data-hs-copy-label>Copy</span></button>' +
              '</div>' +
              '<div class="v9-hs-rule" aria-hidden="true"></div>' +
              '<div class="v9-hs-stats">' +
                '<div class="v9-hs-stat"><b>150</b><span>Components</span></div>' +
                '<div class="v9-hs-stat"><b>6</b><span>Palettes</span></div>' +
                '<div class="v9-hs-stat"><b>0</b><span>Runtime deps</span></div>' +
                '<div class="v9-hs-stat"><b>MIT</b><span>Licensed</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="v9-hs-tray" role="group" aria-label="Component previews">' +
              '<button type="button" class="v9-hs-tile" data-hs-tile="Buttons">' +
                '<span class="v9-hs-tile-head"><b>01</b><span>Buttons</span></span>' +
                '<span class="v9-hs-tile-art">' +
                  '<span class="v9-hs-mini-col">' +
                    '<span class="v9-hs-mini-row">' +
                      '<span class="v9-hs-mini-btn is-solid">Deploy ' + ARROW + '</span>' +
                      '<span class="v9-hs-mini-like" aria-hidden="true">' + HEART + '</span>' +
                    '</span>' +
                    '<span class="v9-hs-mini-btn is-line">Copy link</span>' +
                  '</span>' +
                '</span>' +
                '<span class="v9-hs-tile-foot">Press &amp; glow<span>5 styles</span></span>' +
              '</button>' +
              '<button type="button" class="v9-hs-tile" data-hs-tile="Cards">' +
                '<span class="v9-hs-tile-head"><b>02</b><span>Cards</span></span>' +
                '<span class="v9-hs-tile-art">' +
                  '<span class="v9-hs-mini-card">' +
                    '<span class="v9-hs-mini-card-top">' +
                      '<span class="v9-hs-mini-ava" aria-hidden="true"></span>' +
                      '<span><span class="v9-hs-mini-name">Noor Adeyemi</span><br><span class="v9-hs-mini-role">Design engineer</span></span>' +
                    '</span>' +
                    '<span class="v9-hs-mini-lines" aria-hidden="true"><i></i><i></i></span>' +
                    '<span class="v9-hs-mini-bars" aria-hidden="true">' + bars + '</span>' +
                  '</span>' +
                '</span>' +
                '<span class="v9-hs-tile-foot">Tilt &amp; foil<span>5 styles</span></span>' +
              '</button>' +
              '<button type="button" class="v9-hs-tile" data-hs-tile="Navigation">' +
                '<span class="v9-hs-tile-head"><b>03</b><span>Navigation</span></span>' +
                '<span class="v9-hs-tile-art">' +
                  '<span class="v9-hs-mini-nav">' +
                    '<span class="v9-hs-mini-pill" aria-hidden="true"><span class="on">Home</span><span>Docs</span><span>Pricing</span></span>' +
                    '<span class="v9-hs-mini-toggle" aria-hidden="true"><span>Motion</span><i></i></span>' +
                  '</span>' +
                '</span>' +
                '<span class="v9-hs-tile-foot">Pill &amp; glide<span>4 styles</span></span>' +
              '</button>' +
            '</div>' +
          '</section>' +
          '<p class="v9-readout" data-out style="padding:12px 0;text-align:center">hero_section &middot; ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var alive = true;
      var copyBtn = root.querySelector('[data-hs-copy]');
      var copyLabel = root.querySelector('[data-hs-copy-label]');
      var copyTimer = 0;
      function report(msg) { if (out) out('hero_section \u2192 ' + msg); }

      function resetCopy() {
        if (copyTimer) { clearTimeout(copyTimer); copyTimer = 0; }
        copyBtn.removeAttribute('data-copied');
        copyBtn.innerHTML = COPY + '<span data-hs-copy-label>Copy</span>';
        copyLabel = root.querySelector('[data-hs-copy-label]');
      }
      function markCopied() {
        if (copyTimer) clearTimeout(copyTimer);
        copyBtn.setAttribute('data-copied', '');
        copyBtn.innerHTML = TICK + '<span data-hs-copy-label>Copied</span>';
        report('install command copied');
        copyTimer = setTimeout(function () {
          copyTimer = 0;
          if (!alive) return;
          copyBtn.removeAttribute('data-copied');
          copyBtn.innerHTML = COPY + '<span data-hs-copy-label>Copy</span>';
          copyLabel = root.querySelector('[data-hs-copy-label]');
        }, 1500);
      }
      copyBtn.addEventListener('click', function () {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText('npm i serum-ui').then(markCopied, function () {
              copyBtn.setAttribute('data-copied', '');
              copyBtn.innerHTML = '<span data-hs-copy-label>Press Ctrl+C</span>';
              report('copy blocked by browser');
            });
          } else {
            copyBtn.innerHTML = '<span data-hs-copy-label>Press Ctrl+C</span>';
            report('copy unavailable');
          }
        } catch (err) {
          report('copy unavailable');
        }
      });

      root.querySelector('[data-hs-act="explore"]').addEventListener('click', function () { report('explore components'); });
      root.querySelector('[data-hs-act="palettes"]').addEventListener('click', function () { report('browse palettes'); });
      Array.prototype.forEach.call(root.querySelectorAll('[data-hs-tile]'), function (tile) {
        tile.addEventListener('click', function () { report('preview ' + tile.getAttribute('data-hs-tile').toLowerCase()); });
      });

      return function cleanup() {
        alive = false;
        if (copyTimer) clearTimeout(copyTimer);
      };
    }
  };
})();
