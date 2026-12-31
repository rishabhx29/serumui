/* SerumUI — Round 09 demo: Footer section
 * Original SerumUI block. Brand column with live status pill, three link
 * columns, a validated newsletter form with success state, a giant outlined
 * wordmark and a bottom bar with socials and back-to-top. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PALETTE = ['#e8605b', '#93baed', '#7ccd8e', '#e0ae57', '#d96b8a', '#f3f1ed'];
  var COLS = [
    { title: 'Product', links: [['Components', ''], ['Blocks', 'New'], ['Changelog', '']] },
    { title: 'Resources', links: [['Docs', ''], ['Theming', ''], ['Registry CLI', '']] },
    { title: 'Company', links: [['About', ''], ['Blog', ''], ['License', '']] }
  ];
  var SOCIALS = {
    GitHub: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .26.18.58.69.48A10 10 0 0 0 12 2z"/></svg>',
    X: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23zm-1.16 17.52h1.83L7.01 4.13H5.04l12.04 15.64z"/></svg>',
    Discord: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.37-.44.86-.6 1.25a18.3 18.3 0 0 0-5.5 0 12.6 12.6 0 0 0-.61-1.25.08.08 0 0 0-.08-.04 19.7 19.7 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 6 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.22-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13l.37-.29a.08.08 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.06 0a.08.08 0 0 1 .08.01l.37.29a.08.08 0 0 1 0 .13c-.6.35-1.22.64-1.88.89a.08.08 0 0 0-.04.11c.36.69.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.8 19.8 0 0 0 6.02-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42s.95-2.42 2.15-2.42c1.22 0 2.18 1.1 2.16 2.42 0 1.34-.94 2.42-2.16 2.42z"/></svg>'
  };
  var ARROW_UP = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>';
  var SEND = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CHECK_CIRCLE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  window.V04_DEMOS.footer_section = {
    html: function () {
      var pal = PALETTE.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('');
      var cols = COLS.map(function (col) {
        var links = col.links.map(function (l) {
          return '<li><a href="#" data-ft-link="' + l[0] + '">' + l[0] + (l[1] ? ' <small>' + l[1] + '</small>' : '') + '</a></li>';
        }).join('');
        return '<div class="v9-ft-col"><h4>' + col.title + '</h4><ul>' + links + '</ul></div>';
      }).join('');
      var socials = Object.keys(SOCIALS).map(function (name) {
        return '<button type="button" class="v9-ft-soc" data-ft-soc="' + name + '" aria-label="SerumUI on ' + name + '">' + SOCIALS[name] + '</button>';
      }).join('');
      return '<div class="stage-inner v9-root v9-bleed" id="d">' +
        '<div class="v9-stage">' +
          '<footer class="v9-ft" data-ft>' +
            '<div class="v9-ft-glow" aria-hidden="true"></div>' +
            '<div class="v9-wrap v9-ft-inner">' +
              '<div class="v9-ft-top">' +
                '<div class="v9-ft-brand">' +
                  '<a class="v9-ft-logo" href="#" data-ft-home aria-label="SerumUI home">' +
                    '<svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 3C16 3 6.5 13.8 6.5 20.1C6.5 25.1 10.3 29.1 15.1 29.5V15.3L24.5 19.6C23.6 13.8 16 3 16 3Z" fill="var(--accent)"/><path d="M17.3 18.8V29.4C21.5 28.8 24.9 25.6 25.4 22.3L17.3 18.8Z" fill="currentColor"/></svg>' +
                    '<span class="v9-ft-word">Serum<em>UI</em></span>' +
                  '</a>' +
                  '<p class="v9-ft-tag">Precision components with a pulse. Crafted in Blood, ported to the web, MIT for everyone.</p>' +
                  '<button type="button" class="v9-ft-status" data-ft-status><i></i><span>All systems operational</span></button>' +
                  '<span class="v9-ft-pal" aria-hidden="true">' + pal + '</span>' +
                '</div>' +
                cols +
                '<div class="v9-ft-news">' +
                  '<h4>Stay in the loop</h4>' +
                  '<p>One short email a month with new drops and motion notes. No noise, unsubscribe anytime.</p>' +
                  '<form class="v9-ft-form" data-ft-form novalidate>' +
                    '<label for="v9-ft-email" class="v9-ft-sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Email address</label>' +
                    '<input class="v9-ft-input" id="v9-ft-email" data-ft-email type="email" name="email" placeholder="you@studio.dev" autocomplete="email" spellcheck="false" required>' +
                    '<button type="submit" class="v9-ft-send"><span>Subscribe</span>' + SEND + '</button>' +
                  '</form>' +
                  '<p class="v9-ft-note" data-ft-note role="status">Free forever. Delivered monthly.</p>' +
                  '<div class="v9-ft-done" data-ft-done hidden>' +
                    '<i>' + CHECK_CIRCLE + '</i>' +
                    '<span><b>You\u2019re on the list</b><span data-ft-done-email></span></span>' +
                    '<button type="button" data-ft-again>Change</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="v9-ft-mark" aria-hidden="true">SerumUI</div>' +
              '<div class="v9-ft-bottom">' +
                '<div class="v9-ft-legal">' +
                  '<span>&copy; 2026 SerumUI</span><i></i>' +
                  '<span>MIT License</span><i></i>' +
                  '<button type="button" data-ft-legal="Privacy">Privacy</button><i></i>' +
                  '<button type="button" data-ft-legal="Terms">Terms</button>' +
                '</div>' +
                '<div class="v9-ft-right">' +
                  socials +
                  '<button type="button" class="v9-ft-top-btn" data-ft-top><span>Back to top</span>' + ARROW_UP + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</footer>' +
          '<p class="v9-readout" data-out style="padding:12px 0;text-align:center">footer_section &middot; ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var alive = true;
      var form = root.querySelector('[data-ft-form]');
      var input = root.querySelector('[data-ft-email]');
      var note = root.querySelector('[data-ft-note]');
      var doneBox = root.querySelector('[data-ft-done]');
      var doneEmail = root.querySelector('[data-ft-done-email]');
      var againBtn = root.querySelector('[data-ft-again]');
      var errTimer = 0, noteTimer = 0;

      function report(msg) { if (out) out('footer_section \u2192 ' + msg); }
      function defaultNote() {
        note.textContent = 'Free forever. Delivered monthly.';
        note.removeAttribute('data-tone');
      }
      function setError(msg) {
        note.textContent = msg;
        note.setAttribute('data-tone', 'err');
        form.setAttribute('data-error', '');
        input.setAttribute('aria-invalid', 'true');
        if (errTimer) clearTimeout(errTimer);
        errTimer = setTimeout(function () {
          errTimer = 0;
          if (!alive) return;
          form.removeAttribute('data-error');
        }, 480);
      }
      function clearError() {
        form.removeAttribute('data-error');
        input.removeAttribute('aria-invalid');
      }

      input.addEventListener('input', function () {
        clearError();
        if (note.getAttribute('data-tone') === 'err') defaultNote();
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = input.value.trim();
        var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
        if (!valid) {
          setError(email ? 'That email doesn\u2019t look right \u2014 check the domain.' : 'Enter your email address to subscribe.');
          input.focus();
          report('invalid email');
          return;
        }
        clearError();
        form.hidden = true;
        note.hidden = true;
        doneEmail.textContent = 'Confirmation sent to ' + email;
        doneBox.hidden = false;
        doneBox.classList.remove('is-on');
        void doneBox.offsetWidth;
        doneBox.classList.add('is-on');
        report('subscribed \u00b7 ' + email);
      });

      againBtn.addEventListener('click', function () {
        doneBox.hidden = true;
        doneBox.classList.remove('is-on');
        form.hidden = false;
        note.hidden = false;
        defaultNote();
        clearError();
        input.focus();
        input.select();
      });

      Array.prototype.forEach.call(root.querySelectorAll('[data-ft-link]'), function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          report('link \u00b7 ' + a.getAttribute('data-ft-link'));
        });
      });
      var home = root.querySelector('[data-ft-home]');
      if (home) home.addEventListener('click', function (e) { e.preventDefault(); report('home'); });
      root.querySelector('[data-ft-status]').addEventListener('click', function () {
        report('status \u00b7 operational');
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-ft-legal]'), function (b) {
        b.addEventListener('click', function () { report('legal \u00b7 ' + b.getAttribute('data-ft-legal')); });
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-ft-soc]'), function (b) {
        b.addEventListener('click', function () { report('social \u00b7 ' + b.getAttribute('data-ft-soc')); });
      });
      root.querySelector('[data-ft-top]').addEventListener('click', function () {
        try {
          window.scrollTo({ top: 0, behavior: V.reduced() ? 'auto' : 'smooth' });
        } catch (err) {
          window.scrollTo(0, 0);
        }
        report('back to top');
      });

      return function cleanup() {
        alive = false;
        if (errTimer) clearTimeout(errTimer);
        if (noteTimer) clearTimeout(noteTimer);
      };
    }
  };
})();
