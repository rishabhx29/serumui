/* SerumUI — Round 09 demo: Fuse Button
 * Ported from React Bits (FuseButton) via reactbits.dev (MIT).
 * Action button whose done state carries an undo on a burning fuse. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var ICON_ARCHIVE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>';
  var ICON_UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
  var ICON_TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  window.V04_DEMOS.fuse_button = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-fb-scene">' +
            '<span class="v9-fb" data-phase="idle" data-fuse="timer" tabindex="-1">' +
              '<button type="button" class="v9-fb-face v9-fb-idle">' +
                '<span class="v9-fb-icon">' + ICON_ARCHIVE + '</span>Archive' +
              '</button>' +
              '<button type="button" class="v9-fb-face v9-fb-undo" inert aria-label="Undo archive">' +
                '<span class="v9-fb-timer">' +
                  '<svg class="v9-fb-dial" viewBox="0 0 24 24" fill="none" stroke-width="1.6">' +
                    '<circle cx="12" cy="12" r="10" stroke="currentColor" opacity=".16"/>' +
                    '<circle class="v9-fb-dial-arc" cx="12" cy="12" r="10" pathLength="1" stroke-linecap="round" stroke-dasharray="1"/>' +
                  '</svg>' +
                  '<span class="v9-fb-seconds">4</span>' +
                '</span>' +
                '<span class="v9-fb-icon v9-fb-icon--undo">' + ICON_UNDO + '</span>' +
                'Undo' +
                '<i class="v9-fb-fuse" aria-hidden="true"></i>' +
              '</button>' +
              '<span class="v9-fb-face v9-fb-settled" inert>' +
                '<span class="v9-fb-icon">' + ICON_TICK + '</span>Archived' +
              '</span>' +
              '<svg class="v9-fb-rim" aria-hidden="true"><rect class="v9-fb-rim-rect" pathLength="1"/></svg>' +
              '<span class="v9-fb-status" role="status" aria-live="polite"></span>' +
            '</span>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Fuse button controls">' +
            '<span class="v9-dock-label">Fuse</span>' +
            '<button type="button" data-act="fuse">Style: Timer</button>' +
            '<button type="button" data-act="window">Window: 4s</button>' +
            '<button type="button" data-act="reset">Reset</button>' +
          '</div>' +
          '<p class="v9-hint">Click to commit — undo inside the fuse window. Hover the armed button to pause the fuse, or press <kbd class="v9-kbd">Esc</kbd>.</p>' +
          '<p class="v9-readout" data-out>fuse_button · idle</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var host = root.querySelector('.v9-fb');
      var idleBtn = root.querySelector('.v9-fb-idle');
      var undoBtn = root.querySelector('.v9-fb-undo');
      var settledEl = root.querySelector('.v9-fb-settled');
      var secondsEl = root.querySelector('.v9-fb-seconds');
      var statusEl = root.querySelector('.v9-fb-status');
      var fuseBtn = root.querySelector('[data-act="fuse"]');
      var windowBtn = root.querySelector('[data-act="window"]');
      var resetBtn = root.querySelector('[data-act="reset"]');
      var dialArc = root.querySelector('.v9-fb-dial-arc');
      var fuseBar = root.querySelector('.v9-fb-fuse');
      var rimRect = root.querySelector('.v9-fb-rim-rect');

      var FUSES = ['timer', 'line', 'outline'];
      var WINDOWS = [4000, 6000, 8000];
      var fuseIdx = 0, winIdx = 0;
      var fuseMode = FUSES[0];
      var windowMs = WINDOWS[0];
      var phase = 'idle';
      var anim = null;
      var animTarget = null;
      var resetTimer = 0;
      var tickTimer = 0;
      var lastInput = 'pointer';
      var pause = { hover: false };
      var destroyed = false;

      function setPhaseAttr() {
        host.setAttribute('data-phase', phase);
        idleBtn.inert = phase !== 'idle';
        undoBtn.inert = phase !== 'armed';
        settledEl.inert = phase !== 'settled';
        idleBtn.disabled = false;
        statusEl.textContent = phase === 'idle' ? '' :
          phase === 'armed' ? 'Press Escape to undo within ' + Math.round(windowMs / 1000) + ' seconds.' : 'Archived';
        host.style.setProperty('--v9-fb-fuse-h', (fuseMode === 'outline' ? 2.4 : 1.6) + 'px');
      }
      function go(next) {
        if (lastInput === 'keyboard') host.setAttribute('data-instant', '');
        else host.removeAttribute('data-instant');
        phase = next;
        setPhaseAttr();
      }
      function syncPlay() {
        if (!anim) return;
        if (pause.hover || document.hidden) {
          if (anim.playState === 'running') anim.pause();
        } else if (anim.playState === 'paused') {
          anim.play();
        }
      }
      function targetFor(mode) {
        return mode === 'timer' ? dialArc : mode === 'outline' ? rimRect : fuseBar;
      }
      function light() {
        var el = targetFor(fuseMode);
        if (!el) return;
        if (anim) { anim.onfinish = null; anim.cancel(); }
        animTarget = el;
        var frames = fuseMode === 'line'
          ? [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }]
          : [{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }];
        anim = el.animate(frames, { duration: windowMs, easing: 'linear', fill: 'forwards' });
        anim.onfinish = function () {
          if (!destroyed) onFuseEnd();
        };
        syncPlay();
        updateSeconds();
      }
      function onFuseEnd() {
        if (phase !== 'armed') return;
        lastInput = 'pointer';
        go('settled');
        if (out) out('fuse_button → fuse ended · commit(Archived)');
        resetTimer = setTimeout(function () {
          if (destroyed || phase !== 'settled') return;
          resetVisual();
          phase = 'idle';
          setPhaseAttr();
          if (out) out('fuse_button → settled → idle');
        }, 1200);
      }
      function resetVisual() {
        clearTimeout(resetTimer); resetTimer = 0;
        if (anim) { anim.onfinish = null; anim.cancel(); anim = null; }
        if (animTarget) {
          animTarget.style.transform = '';
          animTarget.style.strokeDashoffset = '';
          animTarget = null;
        }
        pause.hover = false;
        secondsEl.textContent = String(Math.ceil(windowMs / 1000));
      }
      function updateSeconds() {
        if (phase !== 'armed' || !anim) return;
        var t = typeof anim.currentTime === 'number' ? anim.currentTime : 0;
        var remain = Math.max(0, windowMs - t);
        var s = Math.max(1, Math.ceil(remain / 1000));
        if (secondsEl.textContent !== String(s)) secondsEl.textContent = String(s);
      }
      function arm() {
        if (phase !== 'idle') return;
        clearTimeout(resetTimer);
        resetVisual();
        light();
        go('armed');
        if (lastInput === 'keyboard') { try { undoBtn.focus({ preventScroll: true }); } catch (e) { undoBtn.focus(); } }
        if (out) out('fuse_button → armed · commit(press) · undo window ' + Math.round(windowMs / 1000) + 's');
      }
      function undo() {
        if (phase !== 'armed') return;
        resetVisual();
        go('idle');
        if (lastInput === 'keyboard') { try { idleBtn.focus({ preventScroll: true }); } catch (e) { idleBtn.focus(); } }
        if (out) out('fuse_button → undo · back to idle');
      }
      function onIdleClick() { arm(); }
      function onUndoClick() { undo(); }
      function onHostPointerDown() { lastInput = 'pointer'; }
      function onHostKeyDown(e) {
        lastInput = 'keyboard';
        if (e.key === 'Escape' && phase === 'armed') { e.preventDefault(); undo(); }
      }
      function onUndoEnter() { if (phase === 'armed') { pause.hover = true; syncPlay(); } }
      function onUndoLeave() { pause.hover = false; syncPlay(); }
      function onVis() { syncPlay(); }
      function onFuse() {
        fuseIdx = (fuseIdx + 1) % FUSES.length;
        fuseMode = FUSES[fuseIdx];
        host.setAttribute('data-fuse', fuseMode);
        fuseBtn.textContent = 'Style: ' + fuseMode.charAt(0).toUpperCase() + fuseMode.slice(1);
        fuseBtn.classList.toggle('on', fuseMode !== 'timer');
        resetVisual();
        phase = 'idle'; setPhaseAttr();
        if (out) out('fuse_button → fuse style ' + fuseMode);
      }
      function onWindow() {
        winIdx = (winIdx + 1) % WINDOWS.length;
        windowMs = WINDOWS[winIdx];
        windowBtn.textContent = 'Window: ' + Math.round(windowMs / 1000) + 's';
        windowBtn.classList.toggle('on', windowMs !== 4000);
        resetVisual();
        phase = 'idle'; setPhaseAttr();
        if (out) out('fuse_button → undo window ' + Math.round(windowMs / 1000) + 's');
      }
      function onReset() {
        resetVisual();
        phase = 'idle'; setPhaseAttr();
        if (out) out('fuse_button → reset to idle');
      }

      idleBtn.addEventListener('click', onIdleClick);
      undoBtn.addEventListener('click', onUndoClick);
      host.addEventListener('pointerdown', onHostPointerDown, true);
      host.addEventListener('keydown', onHostKeyDown);
      undoBtn.addEventListener('pointerenter', onUndoEnter);
      undoBtn.addEventListener('pointerleave', onUndoLeave);
      document.addEventListener('visibilitychange', onVis);
      fuseBtn.addEventListener('click', onFuse);
      windowBtn.addEventListener('click', onWindow);
      resetBtn.addEventListener('click', onReset);
      tickTimer = setInterval(updateSeconds, 90);
      setPhaseAttr();

      return function cleanup() {
        destroyed = true;
        clearTimeout(resetTimer);
        clearInterval(tickTimer);
        if (anim) { anim.onfinish = null; anim.cancel(); anim = null; }
        idleBtn.removeEventListener('click', onIdleClick);
        undoBtn.removeEventListener('click', onUndoClick);
        host.removeEventListener('pointerdown', onHostPointerDown, true);
        host.removeEventListener('keydown', onHostKeyDown);
        undoBtn.removeEventListener('pointerenter', onUndoEnter);
        undoBtn.removeEventListener('pointerleave', onUndoLeave);
        document.removeEventListener('visibilitychange', onVis);
        fuseBtn.removeEventListener('click', onFuse);
        windowBtn.removeEventListener('click', onWindow);
        resetBtn.removeEventListener('click', onReset);
      };
    }
  };
})();
