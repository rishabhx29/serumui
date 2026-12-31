/* SerumUI — Round 06 web demos registered on window.V04_DEMOS. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  window.V04_DEMOS.agent_state_orb = {
    html: function () {
      var pills = window.SerumAgentOrb.ACTIONS.map(function (a, i) {
        return '<button class="v6-pill' + (i === 0 ? ' on' : '') + '" data-action="' + a + '">' +
          '<canvas width="28" height="28" data-mini="' + a + '"></canvas><span>' + a + '</span></button>';
      }).join('');
      return '<div class="stage-inner v6-root" id="d">' +
        '<div class="v6-stage">' +
          '<div class="v6-orb-wrap"><canvas id="v6Main" width="168" height="168" aria-label="Agent state orb"></canvas></div>' +
          '<div class="v6-orb-label" id="v6Label">THINKING</div>' +
          '<div class="v6-pills">' + pills + '</div>' +
          '<div class="v6-status-row">' +
            '<span class="v6-status"><canvas data-status="listening"></canvas>Listening</span>' +
            '<span class="v6-status"><canvas data-status="searching"></canvas>Searching</span>' +
            '<span class="v6-status"><canvas data-status="building"></canvas>Building</span>' +
            '<span class="v6-status"><canvas data-status="speaking"></canvas>Speaking</span>' +
          '</div>' +
          '<div class="v6-note">196 depth-sorted dots · 9 formations · staggered 1.1s morph · active Serum ink</div>' +
        '</div>' +
        '<div class="v6-controls"><span class="v6-meta">AGENT STATE INDICATOR</span><span class="v6-grow" style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6Auto">Auto: on</button>' +
          '<button class="v6-btn" id="v6Pause">Pause</button>' +
        '</div>' +
        '<div class="v6-out" data-out>thinking · 196 dots · click a state to morph</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var main = root.querySelector('#v6Main');
      var label = root.querySelector('#v6Label');
      var pills = Array.prototype.slice.call(root.querySelectorAll('.v6-pill'));
      var autoBtn = root.querySelector('#v6Auto');
      var pauseBtn = root.querySelector('#v6Pause');
      if (!main || !window.SerumAgentOrb) return null;

      var ACTIONS = window.SerumAgentOrb.ACTIONS;
      var worlds = [];
      var active = 0;
      var auto = true;
      var timer = 0;
      var last = performance.now();
      var paused = false;

      var hero = window.SerumAgentOrb.create(main, { action: ACTIONS[0], size: 168 });
      worlds.push(hero);
      function sync(action, announce) {
        active = ACTIONS.indexOf(action);
        if (label) label.textContent = action.toUpperCase();
        pills.forEach(function (b) { b.classList.toggle('on', b.dataset.action === action); });
        worlds.forEach(function (w) { w.setAction(action); });
        if (announce && out) out(action + ' · ' + window.SerumAgentOrb.COUNT + ' dots');
      }
      pills.forEach(function (b) {
        var c = b.querySelector('canvas');
        var w = window.SerumAgentOrb.create(c, { action: b.dataset.action, size: 28 });
        worlds.push(w);
        b.addEventListener('click', function () { sync(b.dataset.action, true); });
      });
      root.querySelectorAll('[data-status]').forEach(function (c) {
        worlds.push(window.SerumAgentOrb.create(c, { action: c.dataset.status, size: 24 }));
      });

      function tick(now) {
        var dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
        last = now;
        if (auto && !paused && !document.hidden) {
          timer += dt;
          if (timer > 3.4) { timer = 0; sync(ACTIONS[(active + 1) % ACTIONS.length], true); }
        }
        raf = requestAnimationFrame(tick);
      }
      var raf = requestAnimationFrame(tick);
      autoBtn.addEventListener('click', function () {
        auto = !auto; timer = 0;
        autoBtn.textContent = 'Auto: ' + (auto ? 'on' : 'off');
        autoBtn.classList.toggle('on', auto);
        if (out) out('auto-cycle ' + (auto ? 'enabled' : 'paused'));
      });
      pauseBtn.addEventListener('click', function () {
        paused = !paused;
        worlds.forEach(function (w) { paused ? w.pause() : w.resume(); });
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', paused);
        if (out) out(paused ? 'indicators paused' : 'indicators running');
      });
      return function () { cancelAnimationFrame(raf); worlds.forEach(function (w) { w.dispose(); }); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.agent_face = {
    html: function () {
      var states = window.SerumAgentFace.STATES;
      var pills = states.map(function (s, i) {
        return '<button class="v6-pill' + (i === 0 ? ' on' : '') + '" data-state="' + s + '">' + s + '</button>';
      }).join('');
      return '<div class="stage-inner v6-root" id="d">' +
        '<div class="v6-stage" style="flex-direction:row;flex-wrap:wrap;gap:32px">' +
          '<div id="v6FaceHost" style="width:260px;height:260px;flex:0 0 260px;cursor:crosshair" aria-label="AI agent face"></div>' +
          '<div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start;max-width:320px">' +
            '<div style="font:500 11px/1 var(--mono);letter-spacing:.14em;color:var(--accent);text-transform:uppercase" id="v6FaceLabel">IDLE</div>' +
            '<div style="font-size:13px;line-height:1.55;color:var(--muted)">A black lacquer pebble with glowing eyes and a colour rim light that change with what it is doing. Move the pointer to shift its gaze; click to tap.</div>' +
            '<div class="v6-pills" style="justify-content:flex-start">' + pills + '</div>' +
            '<div class="v6-note" style="text-align:left">Raymarched WebGL2 · 6 states · critically damped spring · Serum ink</div>' +
          '</div>' +
        '</div>' +
        '<div class="v6-controls"><span class="v6-meta">AGENT FACE</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6FaceAuto">Auto: on</button>' +
          '<button class="v6-btn" id="v6FacePause">Pause</button>' +
        '</div>' +
        '<div class="v6-out" data-out>idle · move pointer to shift gaze · click to tap</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6FaceHost');
      var label = root.querySelector('#v6FaceLabel');
      var pills = Array.prototype.slice.call(root.querySelectorAll('[data-state]'));
      var autoBtn = root.querySelector('#v6FaceAuto');
      var pauseBtn = root.querySelector('#v6FacePause');
      if (!host || !window.SerumAgentFace) return null;
      var face = window.SerumAgentFace.create(host, { state: 'idle', interactive: true });
      if (!face) return null;
      var states = window.SerumAgentFace.STATES;
      var idx = 0, auto = true, timer = 0, paused = false, last = performance.now(), raf = 0;
      function sync(s, announce) {
        idx = states.indexOf(s);
        face.setState(s);
        if (label) label.textContent = s.toUpperCase();
        pills.forEach(function (b) { b.classList.toggle('on', b.dataset.state === s); });
        if (announce && out) out(s + ' · gaze follows pointer');
      }
      pills.forEach(function (b) { b.addEventListener('click', function () { sync(b.dataset.state, true); }); });
      function tick(now) {
        var dt = Math.min(0.1, Math.max(0, (now - last)/1000)); last = now;
        if (auto && !paused && !document.hidden) {
          timer += dt;
          if (timer > 3.6) { timer = 0; sync(states[(idx + 1) % states.length], true); }
        }
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
      autoBtn.addEventListener('click', function () {
        auto = !auto; timer = 0; autoBtn.textContent = 'Auto: ' + (auto ? 'on' : 'off');
        autoBtn.classList.toggle('on', auto);
      });
      pauseBtn.addEventListener('click', function () {
        paused = !paused; paused ? face.pause() : face.resume();
        pauseBtn.textContent = paused ? 'Resume' : 'Pause'; pauseBtn.classList.toggle('on', paused);
      });
      return function () { cancelAnimationFrame(raf); face.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.agent_trace = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Trace" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">THINKING · TOOL CALL · VERIFICATION</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6TraceRun">Run trace</button>' +
          '<button class="v6-btn" id="v6TraceStop">Stop</button>' +
        '</div>' +
        '<div class="v6-out" data-out>ready · click Run trace</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Trace');
      var run = root.querySelector('#v6TraceRun');
      var stop = root.querySelector('#v6TraceStop');
      if (!host || !window.SerumAgentTrace) return null;
      var trace = window.SerumAgentTrace.mount(host, {
        onStatus: function (s, step, ts) { if (out) out(s + ' · step ' + step + ' · tool ' + ts); }
      });
      run.addEventListener('click', function () { trace.start(); });
      stop.addEventListener('click', function () { trace.stop(); });
      return function () { trace.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.crystal_prompt = {
    html: function () {
      return '<div class="stage-inner v6-root v6-cp-demo" id="d">' +
        '<div id="v6Crystal" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">PIXEL-CRYSTAL COMPOSER</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6CpListen">Listening: on</button>' +
          '<button class="v6-btn" id="v6CpPause">Pause</button>' +
        '</div>' +
        '<div class="v6-out" data-out>hover the composer to raise the crystal spire</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Crystal');
      var listen = root.querySelector('#v6CpListen');
      var pause = root.querySelector('#v6CpPause');
      if (!host || !window.SerumCrystalPrompt) return null;
      var cp = window.SerumCrystalPrompt.create(host, {
        onStatus: function (s) {
          if (out) out('model ' + s.model + ' · ' + (s.listening ? 'listening' : 'paused') + ' · ' + s.text.length + ' chars');
        }
      });
      var listening = true, paused = false;
      listen.addEventListener('click', function () {
        listening = !listening;
        listen.textContent = 'Listening: ' + (listening ? 'on' : 'off');
        listen.classList.toggle('on', listening);
        cp.setListening(listening);
      });
      pause.addEventListener('click', function () {
        paused = !paused;
        pause.textContent = paused ? 'Resume' : 'Pause';
        pause.classList.toggle('on', paused);
        cp.setPaused(paused);
      });
      return function () { cp.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.gooey_menu = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Goo" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">METABALL LIQUID DROPDOWN</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6GooToggle">Toggle</button>' +
          '<button class="v6-btn" id="v6GooAuto">Auto: on</button>' +
        '</div>' +
        '<div class="v6-out" data-out>closed · click the pill</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Goo');
      var toggle = root.querySelector('#v6GooToggle');
      var autoBtn = root.querySelector('#v6GooAuto');
      if (!host || !window.SerumGooeyMenu) return null;
      var menu = window.SerumGooeyMenu.mount(host, {
        onStatus: function (state, sel) { if (out) out(state + ' · ' + sel); },
        onSelect: function (s, i) { if (out) out('selected ' + s + ' (' + i + ')'); }
      });
      var auto = true, timer = 0, last = performance.now(), raf = 0;
      toggle.addEventListener('click', function () { menu.toggle(); });
      autoBtn.addEventListener('click', function () {
        auto = !auto; timer = 0;
        autoBtn.textContent = 'Auto: ' + (auto ? 'on' : 'off');
        autoBtn.classList.toggle('on', auto);
      });
      function tick(now) {
        var dt = Math.min(0.1, (now - last) / 1000); last = now;
        if (auto && !document.hidden) {
          timer += dt;
          if (timer > 2.6) { timer = 0; root.querySelector('.v6-goo-trigger').click(); }
        }
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
      return function () { cancelAnimationFrame(raf); menu.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.sticker_peel = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Stickers" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">DIE-CUT PAPER PEEL</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6SpAll">Peel all</button>' +
          '<button class="v6-btn" id="v6SpReset">Reset</button>' +
        '</div>' +
        '<div class="v6-out" data-out>hover near a sticker edge · click to pull off</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Stickers');
      if (!host || !window.SerumStickerPeel) return null;
      var sp = window.SerumStickerPeel.mount(host, {
        onStatus: function (s, n) { if (out) out(s + ' · peeled ' + n); }
      });
      root.querySelector('#v6SpAll').addEventListener('click', function () { sp.peelAll(); });
      root.querySelector('#v6SpReset').addEventListener('click', function () { sp.reset(); });
      return function () { sp.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.fluted_glass = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Fluted" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">REEDED GLASS · WEBGL2</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6FgAuto">Auto: on</button>' +
          '<button class="v6-btn" id="v6FgRibs">Ribs: 24</button>' +
        '</div>' +
        '<div class="v6-out" data-out>move pointer to drag the reeded pane</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Fluted');
      if (!host || !window.SerumFlutedGlass) return null;
      var fg = window.SerumFlutedGlass.create(host, {
        onStatus: function (s) { if (out) out('ribs ' + s.ribs + ' · cover ' + s.cover + '%'); }
      });
      var auto = true, ribs = 24;
      root.querySelector('#v6FgAuto').addEventListener('click', function () {
        auto = !auto; fg.setAuto(auto);
        this.textContent = 'Auto: ' + (auto ? 'on' : 'off'); this.classList.toggle('on', auto);
      });
      root.querySelector('#v6FgRibs').addEventListener('click', function () {
        ribs = ribs >= 40 ? 12 : ribs + 8; fg.setRibs(ribs); this.textContent = 'Ribs: ' + ribs;
      });
      return function () { fg.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.split_flap_board = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Split" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">MECHANICAL FLAP PHYSICS</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6SfFlip">Scramble</button>' +
        '</div>' +
        '<div class="v6-out" data-out>live clock · click Scramble to flip the board</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Split');
      if (!host || !window.SerumSplitFlap) return null;
      var board = window.SerumSplitFlap.mount(host, {
        onStatus: function (s, v) { if (out) out(s + ' · ' + v); }
      });
      root.querySelector('#v6SfFlip').addEventListener('click', function () { board.scramble(); });
      return function () { board.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.dot_sphere_orb = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6DotSphere" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">BANDED POINT-CLOUD ORB</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6DsPause">Pause</button>' +
        '</div>' +
        '<div class="v6-out" data-out>speaking · click a state</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6DotSphere');
      if (!host || !window.SerumDotSphere) return null;
      var orb = window.SerumDotSphere.create(host, {
        onStatus: function (s, n) { if (out) out(s + ' · ' + n + ' dots'); }
      });
      var paused = false;
      root.querySelector('#v6DsPause').addEventListener('click', function () {
        paused = !paused; orb.setPaused(paused);
        this.textContent = paused ? 'Resume' : 'Pause'; this.classList.toggle('on', paused);
      });
      return function () { orb.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.photo_dither = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Dither" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">REAL ERROR DIFFUSION · HALFTONE · ASCII</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6PdMode">Atkinson</button>' +
        '</div>' +
        '<div class="v6-out" data-out>drop any image or click UPLOAD · themed to the active pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Dither');
      if (!host || !window.SerumPhotoDither) return null;
      var modes = window.SerumPhotoDither.MODES;
      var idx = 1;
      var pd = window.SerumPhotoDither.mount(host, {
        onStatus: function (m, c, k) { if (out) out(m + ' · cell ' + c + ' · contrast ' + k + '%'); }
      });
      root.querySelector('#v6PdMode').addEventListener('click', function () {
        idx = (idx + 1) % modes.length;
        pd.setMode(modes[idx]);
        this.textContent = modes[idx][0].toUpperCase() + modes[idx].slice(1);
      });
      return function () { pd.dispose(); };
    }
  };
})();

(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.hypnotic_pattern = {
    html: function () {
      return '<div class="stage-inner v6-root" id="d">' +
        '<div id="v6Hypnotic" style="width:100%;display:flex;justify-content:center"></div>' +
        '<div class="v6-controls"><span class="v6-meta">SEAMLESS 60 FPS OP-ART</span><span style="flex:1"></span>' +
          '<button class="v6-btn on" id="v6HpPause">Pause</button>' +
          '<button class="v6-btn" id="v6HpNext">Next style</button>' +
        '</div>' +
        '<div class="v6-out" data-out>lotus · press Space to shuffle</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var host = root.querySelector('#v6Hypnotic');
      if (!host || !window.SerumHypnoticPattern) return null;
      var hp = window.SerumHypnoticPattern.create(host, {
        onStatus: function (s) { if (out) out(s + ' · press Space to shuffle'); }
      });
      var paused = false;
      root.querySelector('#v6HpPause').addEventListener('click', function () {
        paused = !paused; hp.setPaused(paused);
        this.textContent = paused ? 'Resume' : 'Pause'; this.classList.toggle('on', paused);
      });
      root.querySelector('#v6HpNext').addEventListener('click', function () {
        var styles = window.SerumHypnoticPattern.STYLES;
        var cur = host.querySelector('.v6-hp-pill.on');
        var i = styles.indexOf(cur ? cur.dataset.style : 'lotus');
        hp.setStyle(styles[(i + 1) % styles.length]);
      });
      return function () { hp.dispose(); };
    }
  };
})();
