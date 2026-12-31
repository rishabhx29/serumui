/* SerumUI — Agent Trace.
   Live reasoning trace (step label + timer, fold to "Thought for Ns"),
   tool-call status card (queued → running → done / failed / stopped) and
   human-in-the-loop verification gate. Re-authored from documented behavior. */
(function (global) {
  'use strict';

  var STEPS = [
    'Reading the calendar',
    'Checking available slots',
    'Calling search_web',
    'Comparing 3 itineraries',
    'Drafting the plan'
  ];
  var TOOL_ARGS = { query: 'vector databases', limit: 3, freshness: 'week' };
  var TOOL_RESULT = { matches: 3, top: 'serumui.pages.dev', ms: 184 };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function mount(host, options) {
    var opts = Object.assign({ onStatus: null }, options || {});
    host.innerHTML =
      '<div class="v6-trace">' +
        '<div class="v6-trace-head">' +
          '<button class="v6-trace-toggle" type="button" aria-expanded="true">' +
            '<span class="v6-trace-dot"></span>' +
            '<span class="v6-trace-label"></span>' +
            '<span class="v6-trace-timer"></span>' +
            '<svg class="v6-trace-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>' +
          '</button>' +
          '<div class="v6-trace-sweep"></div>' +
        '</div>' +
        '<div class="v6-trace-body">' +
          '<div class="v6-trace-lines"></div>' +
          '<div class="v6-tool">' +
            '<button class="v6-tool-head" type="button" aria-expanded="false">' +
              '<span class="v6-tool-icon"></span>' +
              '<span class="v6-tool-name mono">search_web</span>' +
              '<span class="v6-tool-status"></span>' +
            '</button>' +
            '<div class="v6-tool-sweep"></div>' +
            '<div class="v6-tool-detail"><pre class="v6-json"></pre></div>' +
          '</div>' +
          '<div class="v6-verify">' +
            '<div class="v6-verify-txt"><span class="v6-verify-k">VERIFICATION</span> Agent wants to send 3 invitations</div>' +
            '<div class="v6-verify-actions">' +
              '<button type="button" class="v6-btn" data-verify="reject">Reject</button>' +
              '<button type="button" class="v6-btn on" data-verify="approve">Approve</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var root = host.querySelector('.v6-trace');
    var toggle = host.querySelector('.v6-trace-toggle');
    var label = host.querySelector('.v6-trace-label');
    var timer = host.querySelector('.v6-trace-timer');
    var lines = host.querySelector('.v6-trace-lines');
    var toolHead = host.querySelector('.v6-tool-head');
    var toolIcon = host.querySelector('.v6-tool-icon');
    var toolStatusEl = host.querySelector('.v6-tool-status');
    var toolDetail = host.querySelector('.v6-tool-detail');
    var toolJson = host.querySelector('.v6-json');
    var verify = host.querySelector('.v6-verify');
    var chev = host.querySelector('.v6-trace-chev');

    var status = 'thinking';
    var step = 0;
    var elapsed = 0;
    var startedAt = performance.now();
    var toolStatus = 'pending';
    var expanded = true;
    var autoOpen = true;
    var toolExpanded = false;
    var verification = 'pending';
    var timerId = 0;
    var destroyed = false;

    function emit() { if (opts.onStatus) opts.onStatus(status, step, toolStatus); }

    function render() {
      root.dataset.status = status;
      root.dataset.tool = toolStatus;
      root.classList.toggle('folded', !expanded);
      toolDetail.classList.toggle('open', toolExpanded);
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      toolHead.setAttribute('aria-expanded', toolExpanded ? 'true' : 'false');

      if (status === 'thinking') label.textContent = STEPS[Math.min(step, STEPS.length - 1)];
      else if (status === 'done') label.textContent = 'Thought for ' + Math.round(elapsed) + 's';
      else if (status === 'stopped') label.textContent = 'Stopped thinking';
      else label.textContent = 'Verifying action';

      timer.textContent = status === 'thinking' ? elapsed.toFixed(1) + 's' : '';
      toolStatusEl.textContent = ({ pending: 'Queued', running: 'Running', success: 'Done', error: 'Failed', stopped: 'Stopped' })[toolStatus] || 'Queued';
      toolIcon.textContent = ({ pending: '○', running: '◌', success: '✓', error: '✕', stopped: '–' })[toolStatus] || '○';
      toolJson.textContent = toolExpanded
        ? JSON.stringify({ args: TOOL_ARGS, result: toolStatus === 'success' || toolStatus === 'running' ? TOOL_RESULT : null }, null, 2)
        : '';
      verify.classList.toggle('show', verification === 'pending' && (status === 'verify' || status === 'done'));
      verify.dataset.state = verification;
      chev.style.transform = expanded ? 'rotate(180deg)' : 'rotate(0deg)';
    }

    function pushStep(text) {
      var row = document.createElement('div');
      row.className = 'v6-trace-line';
      row.textContent = text;
      lines.appendChild(row);
      while (lines.children.length > 4) lines.removeChild(lines.firstChild);
      Array.prototype.forEach.call(lines.children, function (el, idx, arr) {
        el.style.opacity = String(0.32 + 0.68 * ((idx + 1) / arr.length));
      });
    }

    toggle.addEventListener('click', function () {
      expanded = !expanded;
      autoOpen = false;
      render();
    });
    toolHead.addEventListener('click', function () {
      toolExpanded = !toolExpanded;
      render();
    });
    verify.querySelectorAll('[data-verify]').forEach(function (b) {
      b.addEventListener('click', function () {
        verification = b.dataset.verify;
        status = verification === 'approve' ? 'done' : 'stopped';
        render(); emit();
      });
    });

    function reset() {
      status = 'thinking'; step = 0; elapsed = 0; toolStatus = 'pending';
      verification = 'pending'; expanded = true; autoOpen = true; toolExpanded = false;
      lines.innerHTML = '';
      pushStep('Reading the calendar');
      startedAt = performance.now();
      render(); emit();
    }

    function start() {
      reset();
      clearInterval(timerId);
      timerId = setInterval(function () {
        if (destroyed) return;
        if (status === 'thinking') {
          elapsed = (performance.now() - startedAt) / 1000;
          if (elapsed > 0.9 && step === 0) { step = 1; pushStep('Checking available slots'); }
          if (elapsed > 1.8 && step === 1) { step = 2; toolStatus = 'running'; pushStep('Calling search_web'); }
          if (elapsed > 3.0 && toolStatus === 'running') { toolStatus = 'success'; }
          if (elapsed > 3.4 && step === 2) { step = 3; pushStep('Comparing 3 itineraries'); }
          if (elapsed > 4.4 && step === 3) {
            step = 4; pushStep('Drafting the plan');
            status = 'verify'; expanded = true;
          }
          if (elapsed > 5.6 && status === 'verify') {
            status = 'done';
            if (autoOpen) expanded = false;
          }
          render(); emit();
        } else if (status === 'done') {
          clearInterval(timerId);
          render(); emit();
        }
      }, 100);
    }

    function stop() {
      clearInterval(timerId);
      status = 'stopped';
      toolStatus = 'stopped';
      expanded = true;
      render(); emit();
    }

    reset();
    start();
    return { start: start, reset: reset, stop: stop, getStatus: function () { return status; },
      dispose: function () { destroyed = true; clearInterval(timerId); } };
  }

  global.SerumAgentTrace = { mount: mount };
})(window);
