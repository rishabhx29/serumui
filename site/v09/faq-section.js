/* SerumUI — Round 09 demo: FAQ section
 * Original SerumUI block. Two-column FAQ with a sticky intro and a single-open
 * accordion using animated grid rows, rotating plus icons and roving arrows. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var uidSeq = 0;

  var ITEMS = [
    {
      q: 'Do I need to know Blood to use these components?',
      a: 'Not much. Every component is a plain Blood function you call from a view: <code>serumui.components.specular_button(mut v, "deploy", "Deploy", p, .Deploy)</code>. If you can call a function and pass a message, you can drop one on a page.',
      tags: ['Getting started', 'Blood']
    },
    {
      q: 'How do the six palettes work?',
      a: 'A palette is a single <code>serumui.Palette</code> value. Pass it to any component and every surface, border, label and accent recolours together. Crimson Nocturne and Slate Lab are dark-first, Arterial Light is paper-bright, and High Contrast clears 7:1 on text.',
      tags: ['Theming', 'Palettes']
    },
    {
      q: 'Are the animations spring-based or CSS keyframes?',
      a: 'Real damped springs, integrated per frame inside <code>animate: true</code> layers. That is why an interrupted press or a fast toggle keeps its momentum instead of restarting. Everything settles instantly when <b>prefers-reduced-motion</b> is on.',
      tags: ['Motion', 'Accessibility']
    },
    {
      q: 'Can I use the components outside Blood?',
      a: 'Yes. Every registry entry pairs the native Blood source with a faithful vanilla HTML / CSS / JS demo that reads the same theme tokens. Steal the demo for a React or static site, or keep the Blood file for a native app.',
      tags: ['Registry', 'Web']
    },
    {
      q: 'What does the license cover?',
      a: 'Everything in the free registry is <b>MIT licensed</b>. Use it in client work, commercial products and personal projects with no attribution required. The only thing you cannot do is repackage the registry itself as a competing component library.',
      tags: ['License']
    },
    {
      q: 'How do updates and new drops work?',
      a: 'Drops are versioned semantically and announced in the changelog. Existing component signatures never change inside a minor release, so an upgrade is a copy of the files you use \u2014 nothing else moves.',
      tags: ['Updates', 'Changelog']
    }
  ];

  function esc(s) { return s; }

  window.V04_DEMOS.faq_section = {
    html: function () {
      var rows = ITEMS.map(function (item, i) {
        var open = i === 0;
        var tags = item.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
        return '<div class="v9-fq-item"' + (open ? ' data-open' : '') + '>' +
          '<h3 class="v9-fq-qh"><button type="button" class="v9-fq-q" id="v9fq-q-' + i + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="v9fq-a-' + i + '" data-fq-q>' +
            '<span>' + esc(item.q) + '</span><span class="v9-fq-ico" aria-hidden="true"></span>' +
          '</button></h3>' +
          '<div class="v9-fq-panel" id="v9fq-a-' + i + '" role="region" aria-labelledby="v9fq-q-' + i + '" data-fq-panel>' +
            '<div class="v9-fq-panel-in">' +
              '<p class="v9-fq-a">' + item.a + '</p>' +
              '<div class="v9-fq-tags">' + tags + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      return '<div class="stage-inner v9-root v9-bleed" id="d">' +
        '<div class="v9-stage">' +
          '<section class="v9-fq" data-fq aria-labelledby="v9-fq-title">' +
            '<div class="v9-wrap v9-fq-inner">' +
              '<div class="v9-fq-left">' +
                '<span class="v9-sec-kicker">FAQ</span>' +
                '<h2 class="v9-fq-title" id="v9-fq-title">Questions, <em>answered</em>.</h2>' +
                '<p class="v9-fq-sub">Short answers to the things people ask before dropping these into a real project.</p>' +
                '<div class="v9-fq-card">' +
                  '<span class="v9-fq-ava" aria-hidden="true"><i>RT</i><i>MA</i><i>JK</i></span>' +
                  '<span><b>Still curious?</b><span>Replies within a day</span></span>' +
                  '<button type="button" data-fq-talk>Talk to a human</button>' +
                '</div>' +
              '</div>' +
              '<div class="v9-fq-list" data-fq-list>' + rows + '</div>' +
            '</div>' +
          '</section>' +
          '<p class="v9-readout" data-out style="padding:12px 0;text-align:center">faq_section &middot; 1 open</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var uidSeqLocal = ++uidSeq;
      var list = root.querySelector('[data-fq-list]');
      var items = Array.prototype.slice.call(root.querySelectorAll('.v9-fq-item'));
      var buttons = items.map(function (it) { return it.querySelector('[data-fq-q]'); });
      var talkBtn = root.querySelector('[data-fq-talk]');
      var alive = true;

      // Namespace ids so duplicate mounts never collide.
      items.forEach(function (it, i) {
        var btn = buttons[i];
        var panel = it.querySelector('[data-fq-panel]');
        var qid = 'v9fq-' + uidSeqLocal + '-q-' + i;
        var aid = 'v9fq-' + uidSeqLocal + '-a-' + i;
        btn.id = qid;
        btn.setAttribute('aria-controls', aid);
        panel.id = aid;
        panel.setAttribute('aria-labelledby', qid);
      });

      function report(msg) { if (out) out('faq_section \u2192 ' + msg); }
      function openCount() { return items.filter(function (it) { return it.hasAttribute('data-open'); }).length; }
      function announce(prefix) {
        var n = openCount();
        report(prefix + ' \u00b7 ' + (n === 0 ? 'all closed' : n + ' open'));
      }

      function setOpen(target, open, focus) {
        items.forEach(function (it, i) {
          var isTarget = i === target;
          var willOpen = isTarget && open;
          if (willOpen) it.setAttribute('data-open', '');
          else it.removeAttribute('data-open');
          buttons[i].setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
        if (focus) buttons[target].focus();
      }

      buttons.forEach(function (btn, i) {
        btn.addEventListener('click', function () {
          var isOpen = items[i].hasAttribute('data-open');
          if (isOpen) {
            setOpen(i, false, false);
            announce('closed');
          } else {
            setOpen(i, true, false);
            announce('opened');
          }
        });
      });

      list.addEventListener('keydown', function (e) {
        var idx = buttons.indexOf(document.activeElement);
        if (idx < 0) return;
        var next = -1;
        if (e.key === 'ArrowDown') next = (idx + 1) % buttons.length;
        else if (e.key === 'ArrowUp') next = (idx - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = buttons.length - 1;
        if (next >= 0) {
          e.preventDefault();
          buttons[next].focus();
        }
      });

      if (talkBtn) {
        talkBtn.addEventListener('click', function () {
          talkBtn.textContent = 'Opening chat\u2026';
          talkBtn.disabled = true;
          report('contact team requested');
          setTimeout(function () {
            if (!alive) return;
            talkBtn.textContent = 'Talk to a human';
            talkBtn.disabled = false;
          }, 1400);
        });
      }

      return function cleanup() {
        alive = false;
      };
    }
  };
})();
