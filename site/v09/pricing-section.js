/* SerumUI — Round 09 demo: Pricing section
 * Original SerumUI block. Three tiers with a monthly/yearly toggle that
 * springs the thumb and tweens every price, plus a highlighted Pro plan. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PLANS = [
    {
      id: 'starter', name: 'Starter', icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 10l7-7 7 7"/></svg>',
      desc: 'For side projects and the first prototype.',
      monthly: 0, yearly: 0, cta: 'Start for free',
      feats: [['3 projects', false], ['12 base components', false], ['Crimson palette', false], ['Community support', false], ['Team workspaces', true]]
    },
    {
      id: 'pro', name: 'Pro', icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/></svg>',
      desc: 'For product teams shipping every week.',
      monthly: 29, yearly: 23, cta: 'Start 14-day trial', flag: 'Most popular', pro: true,
      feats: [['Unlimited projects', false], ['All 150 components', false], ['Six curated palettes', false], ['Motion recipes & source', false], ['Priority support', false]]
    },
    {
      id: 'studio', name: 'Studio', icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6"/></svg>',
      desc: 'For agencies and platforms at scale.',
      monthly: 79, yearly: 63, cta: 'Talk to sales',
      feats: [['Everything in Pro', false], ['Team workspaces & roles', false], ['Private component registry', false], ['Design review sessions', false], ['SSO & audit log', false]]
    }
  ];

  var FEAT_TICK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var FEAT_DASH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>';
  var NOTE_TICK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  window.V04_DEMOS.pricing_section = {
    html: function () {
      var cards = PLANS.map(function (plan) {
        var feats = plan.feats.map(function (f) {
          return '<li' + (f[1] ? ' class="is-dim"' : '') + '>' + (f[1] ? FEAT_DASH : FEAT_TICK) + '<span>' + f[0] + '</span></li>';
        }).join('');
        var bill = plan.monthly === 0 ? 'Free forever' : 'Billed monthly';
        return '<article class="v9-ps-card' + (plan.pro ? ' is-pro' : '') + '" data-ps-plan="' + plan.id + '">' +
          (plan.flag ? '<span class="v9-ps-flag"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2z"/></svg>' + plan.flag + '</span>' : '') +
          '<div class="v9-ps-plan"><i>' + plan.icon + '</i><span>' + plan.name + '</span></div>' +
          '<p class="v9-ps-desc">' + plan.desc + '</p>' +
          '<div class="v9-ps-price"><span class="v9-ps-cur">$</span><span class="v9-ps-num" data-ps-num data-monthly="' + plan.monthly + '" data-yearly="' + plan.yearly + '">' + plan.monthly + '</span><span class="v9-ps-per">/ editor<br>per month</span></div>' +
          '<p class="v9-ps-bill" data-ps-bill>' + bill + '</p>' +
          '<div class="v9-ps-div" aria-hidden="true"></div>' +
          '<ul class="v9-ps-feats">' + feats + '</ul>' +
          '<button type="button" class="v9-ps-cta" data-ps-cta="' + plan.id + '"><span>' + plan.cta + '</span>' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
          '</button>' +
        '</article>';
      }).join('');

      return '<div class="stage-inner v9-root v9-bleed" id="d">' +
        '<div class="v9-stage">' +
          '<section class="v9-ps" data-ps aria-labelledby="v9-ps-title">' +
            '<div class="v9-ps-bg" aria-hidden="true"></div>' +
            '<div class="v9-wrap v9-ps-inner">' +
              '<div class="v9-ps-head">' +
                '<span class="v9-sec-kicker">Pricing</span>' +
                '<h2 class="v9-ps-title" id="v9-ps-title">Simple plans, <em>serious</em> craft.</h2>' +
                '<p class="v9-ps-sub">Every plan ships the same Blood components and six palettes. Upgrade when your team needs more room.</p>' +
                '<div class="v9-ps-toggle-wrap">' +
                  '<div class="v9-ps-toggle" data-ps-toggle data-billing="monthly" role="group" aria-label="Billing period">' +
                    '<span class="v9-ps-thumb" aria-hidden="true"></span>' +
                    '<button type="button" data-ps-set="monthly" aria-pressed="true">Monthly</button>' +
                    '<button type="button" data-ps-set="yearly" aria-pressed="false">Yearly <small>-20%</small></button>' +
                  '</div>' +
                  '<span class="v9-ps-save" data-ps-save>Switch to yearly and get two months free</span>' +
                '</div>' +
              '</div>' +
              '<div class="v9-ps-grid">' + cards + '</div>' +
              '<div class="v9-ps-note">' +
                '<span>' + NOTE_TICK + '14-day trial on paid plans</span>' +
                '<span>' + NOTE_TICK + 'Cancel anytime</span>' +
                '<span>' + NOTE_TICK + 'MIT-licensed source</span>' +
              '</div>' +
            '</div>' +
          '</section>' +
          '<p class="v9-readout" data-out style="padding:12px 0;text-align:center">pricing_section &middot; monthly</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var sec = root.querySelector('[data-ps]');
      var toggle = root.querySelector('[data-ps-toggle]');
      var saveEl = root.querySelector('[data-ps-save]');
      var setBtns = Array.prototype.slice.call(root.querySelectorAll('[data-ps-set]'));
      var alive = true;
      var billing = 'monthly';
      var tweens = [];

      function report(msg) { if (out) out('pricing_section \u2192 ' + msg); }

      function paintInk() {
        var t = V.theme();
        sec.style.setProperty('--ps-accent-ink', V.luma(t.accent) > 0.56 ? '#140b09' : '#ffffff');
      }
      paintInk();
      var stopTheme = V.watchTheme(paintInk);

      function setBilling(next, fromUser) {
        if (next !== 'monthly' && next !== 'yearly') return;
        var changed = next !== billing;
        billing = next;
        toggle.setAttribute('data-billing', billing);
        setBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-ps-set') === billing ? 'true' : 'false');
        });
        saveEl.textContent = billing === 'yearly'
          ? 'Billed yearly \u00b7 two months free'
          : 'Switch to yearly and get two months free';

        PLANS.forEach(function (plan) {
          var card = root.querySelector('[data-ps-plan="' + plan.id + '"]');
          var numEl = card.querySelector('[data-ps-num]');
          var billEl = card.querySelector('[data-ps-bill]');
          var target = billing === 'yearly' ? plan.yearly : plan.monthly;
          var from = parseFloat(numEl.getAttribute('data-shown'));
          if (!isFinite(from)) from = target;
          numEl.setAttribute('data-shown', String(target));
          if (billEl) {
            if (plan.monthly === 0) billEl.textContent = 'Free forever';
            else billEl.textContent = billing === 'yearly'
              ? '$' + (plan.yearly * 12) + ' billed yearly'
              : 'Billed monthly';
          }
          tweenNum(numEl, from, target, 460);
        });
        if (changed && fromUser) report('billing ' + billing);
      }

      function tweenNum(el, from, to, dur) {
        if (from === to || V.reduced()) { el.textContent = String(to); return; }
        for (var i = 0; i < tweens.length; i++) {
          if (tweens[i].el === el) { cancelAnimationFrame(tweens[i].raf); tweens.splice(i, 1); break; }
        }
        var rec = { el: el, raf: 0 };
        var t0 = performance.now();
        function step(now) {
          if (!alive) return;
          var k = Math.min(1, (now - t0) / dur);
          var val = from + (to - from) * V.easeOutCubic(k);
          el.textContent = String(Math.round(val));
          if (k < 1) rec.raf = requestAnimationFrame(step);
          else {
            el.textContent = String(to);
            var idx = tweens.indexOf(rec);
            if (idx >= 0) tweens.splice(idx, 1);
          }
        }
        rec.raf = requestAnimationFrame(step);
        tweens.push(rec);
      }

      Array.prototype.forEach.call(root.querySelectorAll('[data-ps-num]'), function (el) {
        el.setAttribute('data-shown', el.getAttribute('data-monthly'));
      });

      setBtns.forEach(function (b) {
        b.addEventListener('click', function () { setBilling(b.getAttribute('data-ps-set'), true); });
      });

      Array.prototype.forEach.call(root.querySelectorAll('[data-ps-cta]'), function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-ps-cta');
          var plan = PLANS.filter(function (p) { return p.id === id; })[0];
          var price = billing === 'yearly' ? plan.yearly : plan.monthly;
          report((plan ? plan.name : id) + ' \u2014 ' + (price === 0 ? 'free' : '$' + price + '/mo ' + billing));
        });
      });

      return function cleanup() {
        alive = false;
        stopTheme();
        tweens.forEach(function (t) { cancelAnimationFrame(t.raf); });
        tweens = [];
      };
    }
  };
})();
