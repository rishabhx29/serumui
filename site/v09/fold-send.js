/* SerumUI — Round 09 demo: Fold Send
 * Ported from React Bits (FoldSend) via reactbits.dev (MIT).
 * A send button that folds a paper plane, takes off on success and offers
 * a retry if delivery fails. Plain WAAPI, zero dependencies. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var EASE = 'cubic-bezier(0.22,1,0.36,1)';
  var FOLDS = [
    [
      'M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z',
      'M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z',
      'M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z'
    ],
    ['M14 18 L27.5 4.5', 'M12 15 L28 10', 'M11 15.5 L29 12'],
    ['M14 18 L14 18 L14 18', 'M12 15 L9 22 L15 18', 'M11 15.5 L16 22 L17 14.5']
  ];

  window.V04_DEMOS.fold_send = {
    html: function () {
      var folds = '';
      for (var i = 0; i < 3; i++) {
        folds += '<path class="v9-fs-fold" data-fold="' + i + '" d="' + FOLDS[i][0] + '"' +
          (i === 2 ? ' fill="currentColor" fill-opacity="0"' : ' fill="none"') + '/>';
      }
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-fs-scene">' +
            '<button type="button" class="v9-fs" data-state="ready" aria-label="Send message">' +
              '<span class="v9-fs-surface" aria-hidden="true"></span>' +
              '<span class="v9-fs-row" aria-hidden="true">' +
                '<span class="v9-fs-tile">' +
                  '<span class="v9-fs-plane">' +
                    '<svg class="v9-fs-paper" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">' + folds + '</svg>' +
                  '</span>' +
                  '<svg class="v9-fs-trail" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">' +
                    '<path data-trail="0" d="M-6 17 Q55 14 148 -114" pathLength="1"/>' +
                    '<path data-trail="1" d="M2 23 Q45 22 103 -42" pathLength="1"/>' +
                  '</svg>' +
                  '<svg class="v9-fs-status" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<path class="v9-fs-check" d="M5.5 16 L12.5 23 L26.5 9" stroke-width="2.6" pathLength="1"/>' +
                    '<path class="v9-fs-retry" d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13" stroke-width="2.6"/>' +
                  '</svg>' +
                '</span>' +
                '<span class="v9-fs-label"><span class="v9-fs-text">Send message</span></span>' +
              '</span>' +
              '<span class="v9-fs-sr" role="status" aria-live="polite"></span>' +
            '</button>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Fold send controls">' +
            '<span class="v9-dock-label">Fold send</span>' +
            '<button type="button" data-act="outcome">Outcome: Success</button>' +
            '<button type="button" data-act="reset">Reset</button>' +
          '</div>' +
          '<p class="v9-hint">Click send — the plane folds, the button collapses into a capsule, and the plane takes off on success. Switch outcome to see the retry state.</p>' +
          '<p class="v9-readout" data-out>fold_send · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var btn = root.querySelector('.v9-fs');
      var surface = root.querySelector('.v9-fs-surface');
      var tile = root.querySelector('.v9-fs-tile');
      var plane = root.querySelector('.v9-fs-plane');
      var paper = root.querySelector('.v9-fs-paper');
      var trail = root.querySelector('.v9-fs-trail');
      var status = root.querySelector('.v9-fs-status');
      var check = root.querySelector('.v9-fs-check');
      var retry = root.querySelector('.v9-fs-retry');
      var label = root.querySelector('.v9-fs-label');
      var text = root.querySelector('.v9-fs-text');
      var sr = root.querySelector('.v9-fs-sr');
      var outcomeBtn = root.querySelector('[data-act="outcome"]');
      var resetBtn = root.querySelector('[data-act="reset"]');

      var W = 216, H = 54, RAD = 16, GLYPH = 25;
      var FOLD_MS = reduce ? 0 : 480;
      var FLIGHT_MS = reduce ? 0 : 570;
      var RESET_MS = 1700;
      var labelText = 'Send message', pendingText = 'Sending', successText = 'Sent', retryText = 'Retry';
      var failMode = false;
      var stage = 'ready';
      var lock = false;
      var token = 0;
      var timers = [];

      function later(ms, fn) {
        var t = setTimeout(function () {
          if (tok === token) fn();
        }, ms);
        var tok = token;
        timers.push(t);
        return t;
      }
      function clearTimers() { timers.forEach(clearTimeout); timers = []; }
      function stopAnims() {
        if (host.getAnimations) {
          host.getAnimations({ subtree: true }).forEach(function (a) { try { a.cancel(); } catch (e) {} });
        }
      }
      var host = btn;

      function setText(t) { text.textContent = t; }
      function applyLayout() {
        if (stage === 'fold' || stage === 'wait' || stage === 'fly') {
          surface.style.width = (H + 12) + 'px';
          surface.style.borderRadius = Math.min(H / 2, RAD + 4) + 'px';
          label.style.maxWidth = '0px';
          label.style.opacity = '0';
          label.style.transform = 'translateX(-6px)';
          label.style.filter = reduce ? 'none' : 'blur(3px)';
        } else {
          var done = stage === 'done';
          var w = done ? Math.min(W, H + 37 + successText.length * H * 0.145) : W;
          surface.style.width = w.toFixed(1) + 'px';
          surface.style.borderRadius = Math.min(H / 2, RAD) + 'px';
          label.style.maxWidth = '170px';
          label.style.opacity = '1';
          label.style.transform = 'translateX(0)';
          label.style.filter = 'none';
        }
        var pending = stage === 'fold' || stage === 'wait' || stage === 'fly';
        var done = stage === 'done';
        var failed = stage === 'error';
        paper.style.opacity = failed || done ? '0' : '1';
        status.style.opacity = failed || done ? '1' : '0';
        check.style.display = done ? '' : 'none';
        retry.style.display = failed ? '' : 'none';
        btn.style.cursor = lock || done || pending ? (done ? 'default' : 'progress') : 'pointer';
        btn.setAttribute('aria-busy', pending ? 'true' : 'false');
        if (stage === 'ready') {
          sr.textContent = '';
          setText(labelText);
        } else if (pending) {
          sr.textContent = pendingText;
          setText(pendingText);
        } else if (done) {
          sr.textContent = successText;
          setText(successText);
        } else {
          sr.textContent = 'Send failed. ' + retryText;
          setText(retryText);
        }
      }
      function setStage(next) {
        stage = next;
        btn.setAttribute('data-state', next);
        applyLayout();
      }

      function setFolds(shape) {
        var paths = paper.querySelectorAll('.v9-fs-fold');
        for (var i = 0; i < paths.length; i++) {
          paths[i].setAttribute('d', FOLDS[i][shape]);
          if (i === 2) paths[i].setAttribute('fill-opacity', shape === 2 ? '0.85' : '0');
        }
      }
      function animateFolds(from, to, dur) {
        if (reduce || !dur) { setFolds(to); return; }
        var paths = paper.querySelectorAll('.v9-fs-fold');
        for (var i = 0; i < paths.length; i++) {
          var keyframes = [{ d: FOLDS[i][0] }, { d: FOLDS[i][1], offset: 0.55 }, { d: FOLDS[i][2] }];
          try {
            var a = paths[i].animate(keyframes, { duration: dur, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
          } catch (e) { setFolds(to); }
        }
      }
      function animateFlight() {
        if (reduce) return;
        var travel = Math.min(W * 0.78, H * 2.35);
        var frames = [
          { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1, offset: 0 },
          { transform: 'translate(-6px, 2px) rotate(6deg) scale(0.94)', opacity: 1, offset: 0.18 },
          { transform: 'translate(' + (travel * 0.15) + 'px, ' + (-H * 0.1) + 'px) rotate(-6deg) scale(1.1)', opacity: 1, offset: 0.46 },
          { transform: 'translate(' + (travel * 0.57) + 'px, ' + (-H * 0.76) + 'px) rotate(-23deg) scale(0.94)', opacity: 0.92, offset: 0.74 },
          { transform: 'translate(' + travel + 'px, ' + (-H * 2.2) + 'px) rotate(-43deg) scale(0.55)', opacity: 0, offset: 1 }
        ];
        try {
          plane.animate(frames, { duration: FLIGHT_MS, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
        } catch (e) {}
        var trails = trail.querySelectorAll('path');
        for (var i = 0; i < trails.length; i++) {
          var delay = i * 40;
          try {
            trails[i].animate([
              { strokeDashoffset: 0, opacity: 0, offset: 0 },
              { strokeDashoffset: 0, opacity: 0.5, offset: 0.32 },
              { strokeDashoffset: 0.24, opacity: 0.36, offset: 0.68 },
              { strokeDashoffset: 0.98, opacity: 0, offset: 1 }
            ], { duration: FLIGHT_MS, delay: delay, easing: 'ease-in', fill: 'none' });
          } catch (e) {}
        }
      }
      function animateStatus(kind) {
        var el = kind === 'done' ? check : retry;
        if (reduce) return;
        try {
          if (kind === 'done') {
            el.animate([
              { strokeDashoffset: 1 },
              { strokeDashoffset: 0 }
            ], { duration: 360, delay: 60, easing: EASE, fill: 'forwards' });
          } else {
            el.animate([
              { transform: 'scale(0.65) rotate(-120deg)', opacity: 0 },
              { transform: 'scale(1) rotate(0deg)', opacity: 1 }
            ], { duration: 360, easing: EASE, fill: 'none' });
          }
        } catch (e) {}
      }

      function finish() {
        lock = true;
        stopAnims();
        setStage('done');
        animateStatus('done');
        if (out) out('fold_send → success · onSuccess');
        later(RESET_MS, function () {
          lock = false;
          resetVisual();
          setStage('ready');
          if (out) out('fold_send → reset to ready');
        });
      }

      function send() {
        if (lock || stage === 'fold' || stage === 'wait' || stage === 'fly' || stage === 'done') return;
        lock = true;
        token++;
        clearTimers();
        stopAnims();
        var myToken = token;
        setFolds(0);
        setStage('fold');
        animateFolds(0, 2, FOLD_MS);
        if (out) out('fold_send → fold · onSend');
        var folded = false;
        var result = 'pending';
        function settle() {
          if (myToken !== token || !folded) return;
          if (result === 'pending') { setStage('wait'); return; }
          if (result === 'failed') {
            lock = false;
            stopAnims();
            setFolds(2);
            setStage('error');
            animateStatus('error');
            if (out) out('fold_send → send failed · retry available');
            return;
          }
          if (!FLIGHT_MS) { finish(); return; }
          setStage('fly');
          animateFlight();
          later(FLIGHT_MS, finish);
        }
        later(FOLD_MS, function () {
          folded = true;
          settle();
        });
        later(Math.max(420, FOLD_MS - 60), function () {
          result = failMode ? 'failed' : 'sent';
          settle();
        });
      }

      function resetVisual() {
        clearTimers();
        stopAnims();
        lock = false;
        setFolds(0);
        plane.style.transform = '';
        plane.style.opacity = '';
        if (check) check.style.strokeDashoffset = '';
      }

      function onOutcome() {
        failMode = !failMode;
        outcomeBtn.textContent = 'Outcome: ' + (failMode ? 'Fail' : 'Success');
        outcomeBtn.classList.toggle('on', failMode);
        resetVisual();
        setStage('ready');
        if (out) out('fold_send → outcome ' + (failMode ? 'fail' : 'success'));
      }
      function onReset() {
        token++;
        resetVisual();
        setStage('ready');
        if (out) out('fold_send → reset to ready');
      }

      check.style.strokeDasharray = '1';
      check.style.strokeDashoffset = '1';
      retry.style.display = 'none';
      trail.style.display = reduce ? 'none' : '';
      setFolds(0);
      setStage('ready');

      btn.addEventListener('click', send);
      outcomeBtn.addEventListener('click', onOutcome);
      resetBtn.addEventListener('click', onReset);

      return function cleanup() {
        token++;
        clearTimers();
        stopAnims();
        btn.removeEventListener('click', send);
        outcomeBtn.removeEventListener('click', onOutcome);
        resetBtn.removeEventListener('click', onReset);
      };
    }
  };
})();
