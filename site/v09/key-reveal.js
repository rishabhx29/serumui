/* SerumUI — Round 09 demo: Key Reveal
 * Ported from React Bits (KeyReveal) via reactbits.dev (MIT).
 * A secret field that shows prefix/suffix characters and masks the middle
 * with dots. Hold the eye (or switch to toggle mode) to reveal the hidden
 * run character by character; copy it with the second button. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  function svg(size, sw, body) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  var ICON = {
    key: function (s) { return svg(s || 19, 1.8, '<path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/>'); },
    eye: function (s) { return svg(s || 18, 1.85, '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>'); },
    eyeOff: function (s) { return svg(s || 18, 1.85, '<path d="M10.73 5.08a10.43 10.43 0 0 1 11.2 6.57 1 1 0 0 1 0 .7 10.7 10.7 0 0 1-1.45 2.49"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5a10.75 10.75 0 0 1-15.54-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/>'); },
    copy: function (s) { return svg(s || 17, 1.9, '<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'); },
    tick: function (s) { return svg(s || 17, 2.1, '<path d="M20 6 9 17l-5-5"/>'); },
    cancel: function (s) { return svg(s || 17, 2.1, '<path d="M18 6 6 18M6 6l12 12"/>'); }
  };
  var KEYS = ['sk_live_9Vx2Lm74Qa8', 'sk_test_4Bd8Rt21ZpK', 'ghp_7Yc3Wn90Lk2Fq5'];
  var PREFIX = 3, SUFFIX = 4, HIDE_AFTER = 5000, RADIUS = 18;

  function esc(ch) { return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch; }

  window.V04_DEMOS.key_reveal = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene v9-kr-scene">' +
            '<div class="v9-col">' +
              '<div class="v9-kr" data-kr data-mode="hold" data-visible="false" data-disabled="false" style="--kr-w:372px;--kr-hold:' + HIDE_AFTER + 'ms">' +
                '<span class="v9-kr-icon" aria-hidden="true">' + ICON.key(19) + '</span>' +
                '<span class="v9-kr-text" data-kr-text aria-hidden="true"></span>' +
                '<span class="v9-kr-sr" data-kr-sr role="status"></span>' +
                '<button class="v9-kr-btn" type="button" data-kr-eye aria-label="Hold to reveal API key" aria-pressed="false">' +
                  '<svg class="v9-kr-timer" viewBox="0 0 36 36" aria-hidden="true"><rect x="1" y="1" width="34" height="34" rx="' + Math.max(5, Math.min(17, RADIUS - 8)) + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"></rect></svg>' +
                  '<span class="v9-kr-btn-icon" data-kr-eye-ico></span>' +
                '</button>' +
                '<button class="v9-kr-btn" type="button" data-kr-copy aria-label="Copy API key">' +
                  '<span class="v9-kr-btn-icon" data-kr-copy-ico></span>' +
                '</button>' +
                '<span class="v9-kr-feedback" role="status" data-kr-feedback></span>' +
              '</div>' +
              '<p class="v9-kr-caption" data-kr-caption></p>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Key reveal controls">' +
            '<span class="v9-dock-label">Key reveal</span>' +
            '<button type="button" data-act="mode">Mode: Hold</button>' +
            '<button type="button" data-act="rotate">New key</button>' +
          '</div>' +
          '<p class="v9-hint">Hold the eye button to expose the masked characters, then release (or press <kbd class="v9-kbd">Esc</kbd>) to hide them again. Auto-hides after 5 seconds &mdash; the ring on the button counts down.</p>' +
          '<p class="v9-readout" data-out>key_reveal &middot; hidden</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var el = root.querySelector('[data-kr]');
      var textEl = root.querySelector('[data-kr-text]');
      var srEl = root.querySelector('[data-kr-sr]');
      var eye = root.querySelector('[data-kr-eye]');
      var eyeIco = root.querySelector('[data-kr-eye-ico]');
      var copyBtn = root.querySelector('[data-kr-copy]');
      var copyIco = root.querySelector('[data-kr-copy-ico]');
      var feedback = root.querySelector('[data-kr-feedback]');
      var caption = root.querySelector('[data-kr-caption]');
      var modeBtn = root.querySelector('[data-act="mode"]');
      var rotateBtn = root.querySelector('[data-act="rotate"]');
      var alive = true;

      var keyIdx = 0, value = KEYS[0];
      var mode = 'hold', exposed = null, pointer = null, keyHeld = null;
      var hideTimer = 0, msgTimer = 0, serial = 0, msg = '';

      function visibleNow() { return exposed === value; }

      function starts() {
        var chars = Array.from(value);
        var start = Math.min(Math.max(0, Math.floor(PREFIX)), Math.max(0, chars.length - 1));
        var end = Math.max(start + 1, chars.length - Math.max(0, Math.floor(SUFFIX)));
        return { chars: chars, start: start, end: end };
      }

      function renderText() {
        var s = starts(), chars = s.chars, vis = visibleNow();
        var html = '', secretIdx = 0;
        for (var i = 0; i < chars.length; i++) {
          var secret = i >= s.start && i < s.end;
          if (!secret) {
            html += '<span class="v9-kr-cell">' + esc(chars[i]) + '</span>';
          } else if (vis) {
            html += '<span class="v9-kr-cell"><span class="v9-kr-digit" style="--d:' + Math.min(secretIdx, 18) + '">' + esc(chars[i]) + '</span></span>';
            secretIdx++;
          } else {
            html += '<span class="v9-kr-cell"><span class="v9-kr-dot" style="--d:' + Math.min(secretIdx, 18) + '"></span></span>';
            secretIdx++;
          }
        }
        textEl.innerHTML = html;
        srEl.textContent = vis ? 'API key: ' + value : 'API key hidden';
        el.setAttribute('data-visible', vis ? 'true' : 'false');
        eye.setAttribute('aria-pressed', vis ? 'true' : 'false');
        eye.setAttribute('aria-label', vis ? 'Hide API key' : (mode === 'hold' ? 'Hold to reveal API key' : 'Reveal API key'));
        eyeIco.innerHTML = '<span class="v9-kr-btn-ico">' + (vis ? ICON.eyeOff(18) : ICON.eye(18)) + '</span>';
      }

      function renderCaption() {
        caption.innerHTML = mode === 'hold'
          ? 'Press and hold <b>the eye</b> to reveal the secret run; release to mask it again. Use the copy button to put the full key on your clipboard.'
          : 'Click <b>the eye</b> to toggle the secret run on and off. It masks itself again after five seconds.';
      }
      renderCaption();
      renderText();
      copyIco.innerHTML = '<span class="v9-kr-btn-ico">' + ICON.copy(17) + '</span>';

      function clearHideTimer() { if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; } }

      function hide() {
        clearHideTimer();
        pointer = null;
        keyHeld = null;
        if (exposed === null) return;
        exposed = null;
        renderText();
        if (out && mode === 'toggle') out('key_reveal \u2192 hidden');
      }
      function expose() {
        clearHideTimer();
        exposed = value;
        renderText();
        if (out && mode === 'toggle') out('key_reveal \u2192 revealed');
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          hide();
        }, Math.max(300, HIDE_AFTER));
      }
      function refreshExposure() {
        clearHideTimer();
        exposed = null; pointer = null; keyHeld = null;
        renderText();
      }

      // ---- eye button: hold (pointer + keyboard) / toggle ----
      eye.addEventListener('pointerdown', function (e) {
        if (mode !== 'hold' || e.button !== 0 || !e.isPrimary || keyHeld) return;
        pointer = e.pointerId;
        try { eye.setPointerCapture(e.pointerId); } catch (err) {}
        expose();
      });
      function onPointerEnd(e) { if (pointer !== null && pointer === e.pointerId) hide(); }
      eye.addEventListener('pointerup', onPointerEnd);
      eye.addEventListener('pointercancel', function (e) { if (pointer === e.pointerId) hide(); });
      eye.addEventListener('lostpointercapture', function (e) { if (pointer === e.pointerId) hide(); });
      eye.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      eye.addEventListener('keydown', function (e) {
        if (mode !== 'hold' || (e.key !== ' ' && e.key !== 'Enter')) return;
        e.preventDefault();
        if (!e.repeat && pointer === null) {
          keyHeld = e.key;
          expose();
        }
      });
      eye.addEventListener('keyup', function (e) {
        if (mode === 'hold' && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          if (keyHeld === e.key) { keyHeld = null; hide(); }
        }
      });
      eye.addEventListener('click', function () {
        if (mode !== 'toggle') return;
        if (visibleNow()) hide(); else expose();
      });
      eye.addEventListener('blur', hide);

      // ---- copy ----
      function copyGlyph(html) { copyIco.innerHTML = '<span class="v9-kr-btn-ico">' + html + '</span>'; }
      function clearMessage() {
        if (msgTimer) { clearTimeout(msgTimer); msgTimer = 0; }
        msg = '';
        feedback.innerHTML = '';
        copyGlyph(ICON.copy(17));
      }
      function setMessage(text, tone) {
        msg = text;
        if (msgTimer) clearTimeout(msgTimer);
        feedback.innerHTML = '<span class="v9-kr-bubble" data-tone="' + tone + '">' + text + '</span>';
        copyGlyph(tone === 'ok' ? ICON.tick(17) : ICON.cancel(17));
        if (out) out('key_reveal \u2192 ' + text.toLowerCase());
        msgTimer = setTimeout(function () {
          msgTimer = 0;
          msg = '';
          feedback.innerHTML = '';
          copyGlyph(ICON.copy(17));
        }, 1400);
      }
      copyBtn.addEventListener('click', function () {
        var request = ++serial;
        clearMessage();
        function ok() { if (alive && serial === request) setMessage('Copied', 'ok'); }
        function fail() { if (alive && serial === request) setMessage('Copy failed', 'err'); }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(ok, fail);
          else fail();
        } catch (err) { fail(); }
      });

      // ---- dock ----
      function onMode() {
        mode = mode === 'hold' ? 'toggle' : 'hold';
        modeBtn.textContent = 'Mode: ' + (mode === 'hold' ? 'Hold' : 'Toggle');
        modeBtn.classList.toggle('on', mode === 'toggle');
        el.setAttribute('data-mode', mode);
        refreshExposure();
        renderCaption();
        if (out) out('key_reveal \u2192 mode ' + mode);
      }
      function onRotate() {
        keyIdx = (keyIdx + 1) % KEYS.length;
        value = KEYS[keyIdx];
        serial++;
        refreshExposure();
        clearMessage();
        if (out) out('key_reveal \u2192 key ' + (keyIdx + 1));
      }
      modeBtn.addEventListener('click', onMode);
      rotateBtn.addEventListener('click', onRotate);

      // ---- global hide triggers ----
      function onBlurWindow() { hide(); }
      function onVisibility() { hide(); }
      window.addEventListener('blur', onBlurWindow);
      document.addEventListener('visibilitychange', onVisibility);

      return function cleanup() {
        alive = false;
        serial++;
        clearHideTimer();
        if (msgTimer) clearTimeout(msgTimer);
        window.removeEventListener('blur', onBlurWindow);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    }
  };
})();
