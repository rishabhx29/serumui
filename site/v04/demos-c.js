/* Serum v0.4 — Group C web demos (glass_folder_cards, collapsible_sidebar, widget_grid,
   calendar_grid, folder_stack, terminal_window, code_diff, empty_state) */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Idempotent mount helper: tears down any previous mount on the same root element.
  function prep(d) {
    if (typeof d._rvCleanup === 'function') {
      try { d._rvCleanup(); } catch (_) {}
    }
    d._rvCleanup = null;
  }
  function finish(d, fn) {
    d._rvCleanup = fn;
    return fn;
  }

  /* ───────────────────── 1. Glass Folder Cards ───────────────────── */
  const GF_ART = {
    aurora: `<img src="assets/norway.webp" alt="Aurora mountains" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    ember: `<img src="assets/calendar.webp" alt="Crimson twilight horizon" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`
  };
  const GF_THUMBS = [
    `<img src="assets/iceland.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    `<img src="assets/japan.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    `<img src="assets/cyber.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    `<img src="assets/switzerland.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    `<img src="assets/nz.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`
  ];

  function gfFilePool(i) {
    const pool = [
      { name: 'Tokens.blood', meta: '17 roles' },
      { name: 'Components', meta: '68 files' },
      { name: 'Palette Lab', meta: '6 themes' },
      { name: 'Motion Specs', meta: 'Spring kit' },
      { name: 'Scene Tests', meta: '19 passing' },
      { name: 'Release Notes', meta: 'Changelog' },
      { name: 'Type Specimens', meta: 'Mono & Serif' },
      { name: 'Registry Spec', meta: 'OpenAPI 3.1' }
    ];
    const f = pool[i % pool.length];
    return { name: f.name, meta: f.meta, ti: i % GF_THUMBS.length };
  }

  const glass_folder_cards = {
    html() {
      return `<div class="stage-inner rv-gfolder" id="d">
        <div class="rv-gdesk">
          <div class="rv-gdesk-hint">FROSTED FOLDERS · DESK 04</div>
          <div class="rv-gdesk-tag">SVG + backdrop-blur</div>
          <div class="rv-gf-item is-open" data-folder="0">
            <svg class="rv-gf-back" viewBox="0 0 208 174"><defs><linearGradient id="gfb0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><path d="M0 22 Q0 10 10 10 L62 10 Q70 10 75 16 L84 26 L198 26 Q208 26 208 36 L208 162 Q208 174 196 174 L12 174 Q0 174 0 162 Z" fill="url(#gfb0)"/><path d="M0 36 Q0 26 10 26 L198 26 Q208 26 208 36 L208 162 Q208 174 196 174 L12 174 Q0 174 0 162 Z" fill="#0f766e" opacity="0.35"/></svg>
            <div class="rv-gf-art">${GF_ART.aurora}</div>
            <div class="rv-gf-sheet"></div><div class="rv-gf-sheet s2"></div>
            <div class="rv-gf-files"></div>
            <div class="rv-gf-glass">
              <div class="rv-gf-gtop"><span class="rv-gf-chip">aurora</span><button class="rv-gf-plus" type="button" aria-label="Add file" title="Add a file"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button></div>
              <div class="rv-gf-gbot"><div class="rv-gf-name">My Files</div><div class="rv-gf-meta" data-meta>3 files</div></div>
            </div>
          </div>
          <div class="rv-gf-item" data-folder="1">
            <svg class="rv-gf-back" viewBox="0 0 208 174"><defs><linearGradient id="gfb1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs><path d="M0 22 Q0 10 10 10 L62 10 Q70 10 75 16 L84 26 L198 26 Q208 26 208 36 L208 162 Q208 174 196 174 L12 174 Q0 174 0 162 Z" fill="url(#gfb1)"/></svg>
            <div class="rv-gf-art">${GF_ART.ember}</div>
            <div class="rv-gf-sheet"></div><div class="rv-gf-sheet s2"></div>
            <div class="rv-gf-files"></div>
            <div class="rv-gf-glass">
              <div class="rv-gf-gtop"><span class="rv-gf-chip">ember</span><button class="rv-gf-plus" type="button" aria-label="Add file" title="Add a file"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button></div>
              <div class="rv-gf-gbot"><div class="rv-gf-name">Archives</div><div class="rv-gf-meta" data-meta>2 files</div></div>
            </div>
          </div>
        </div>
        <div class="rv-gfoot">HOVER TO LEAN · CLICK TO OPEN · + TO ADD</div>
        <div class="rv-out" data-out>Click a file in the open fan, or + to drop in a new one.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const items = Array.from(d.querySelectorAll('.rv-gf-item'));
      const FANS = {
        1: [[0, -98, 0]],
        2: [[-58, -92, -7], [58, -92, 7]],
        3: [[-92, -88, -11], [0, -104, 0], [92, -88, 11]],
        4: [[-116, -84, -14], [-38, -102, -5], [38, -102, 5], [116, -84, 14]]
      };
      const state = {
        folders: [
          [gfFilePool(0), gfFilePool(1), gfFilePool(2)],
          [gfFilePool(4), gfFilePool(5)]
        ],
        names: ['My Files', 'Archives'],
        counter: 3,
        timers: new Set()
      };
      function later(fn, ms) {
        const id = setTimeout(() => { state.timers.delete(id); fn(); }, ms);
        state.timers.add(id);
        return id;
      }
      function renderFan(el, dropNewest) {
        const idx = Number(el.dataset.folder);
        const all = state.folders[idx];
        const visible = all.slice(-4);
        const slots = FANS[visible.length] || FANS[4];
        const wrap = el.querySelector('.rv-gf-files');
        const meta = el.querySelector('[data-meta]');
        meta.textContent = all.length + (all.length === 1 ? ' file' : ' files');
        wrap.innerHTML = visible.map((f, i) => {
          const s = slots[i];
          const thumb = GF_THUMBS[(f.ti != null ? f.ti : i) % GF_THUMBS.length];
          return `<div class="rv-gf-file" data-name="${esc(f.name)}" style="--fx:${s[0]}px;--fy:${s[1]}px;--fr:${s[2]}deg;z-index:${i + 1};transition-delay:${i * 32}ms">
            <div class="rv-gf-thumb">${thumb}</div>
            <div class="rv-gf-ftitle" title="${esc(f.name)}">${esc(f.name)}</div>
            <div class="rv-gf-fmeta">${esc(f.meta)}</div>
          </div>`;
        }).join('');
        Array.from(wrap.children).forEach((card) => {
          card.addEventListener('click', (ev) => {
            ev.stopPropagation();
            out('file: ' + card.dataset.name);
          });
        });
        if (dropNewest && wrap.lastElementChild) {
          const last = wrap.lastElementChild;
          last.style.transitionDelay = '0ms';
          last.classList.add('rv-drop');
          later(() => { last.classList.remove('rv-drop'); last.style.transitionDelay = ''; }, 660);
        }
      }
      items.forEach((el) => {
        const idx = Number(el.dataset.folder);
        renderFan(el, false);
        el.addEventListener('pointermove', (ev) => {
          const r = el.getBoundingClientRect();
          const nx = ((ev.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2;
          const ny = ((ev.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2;
          el.style.transform = `perspective(900px) rotateX(${(-ny * 7).toFixed(2)}deg) rotateY(${(nx * 9).toFixed(2)}deg) translateY(-6px)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        el.addEventListener('click', (ev) => {
          if (ev.target.closest('.rv-gf-plus') || ev.target.closest('.rv-gf-file')) return;
          const open = el.classList.toggle('is-open');
          out((open ? 'opened ' : 'closed ') + state.names[idx]);
        });
        const plus = el.querySelector('.rv-gf-plus');
        plus.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (!el.classList.contains('is-open')) el.classList.add('is-open');
          const f = gfFilePool(state.counter++);
          state.folders[idx].push(f);
          renderFan(el, true);
          out('added "' + f.name + '" to ' + state.names[idx]);
        });
      });
      return finish(d, () => { state.timers.forEach(clearTimeout); state.timers.clear(); });
    }
  };

  /* ───────────────────── 2. Collapsible Sidebar ───────────────────── */
  const AS_ICONS = {
    dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
    profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 10.76V2h6v8.76L19 15H5l4-4.24z"/></svg>`
  };

  const collapsible_sidebar = {
    html() {
      const links = [
        ['Dashboard', 'dashboard'],
        ['Components', 'profile'],
        ['Settings', 'settings'],
        ['Registry', 'logout']
      ];
      const kpis = [
        ['Components', '68', '+12'],
        ['Palettes', '06', 'OKLCH'],
        ['Tests', '19', 'pass'],
        ['Deps', '00', 'zero']
      ];
      const skCard = (i) => `<div class="rv-aside-kpi">
        <div class="rv-aside-kpi-top"><span>${kpis[i][0]}</span><b>${kpis[i][2]}</b></div>
        <div class="rv-aside-kpi-val">${kpis[i][1]}</div>
      </div>`;
      const bigCard = (i) => i === 4
        ? `<div class="rv-aside-kpi rv-aside-chart">
            <div class="rv-aside-kpi-top"><span>Frame time</span><b>0.42ms</b></div>
            <div class="rv-aside-bars">${[38, 52, 44, 68, 58, 82, 74, 92, 79, 88].map((h, b) => `<i style="height:${h}%;${b === 7 ? 'background:var(--accent)' : ''}"></i>`).join('')}</div>
          </div>`
        : `<div class="rv-aside-kpi rv-aside-feed">
            <div class="rv-aside-kpi-top"><span>Recent activity</span><b>LIVE</b></div>
            <div class="rv-aside-feed-row"><i></i><span>ascii_art rebuilt</span><small>now</small></div>
            <div class="rv-aside-feed-row"><i></i><span>featured route added</span><small>2m</small></div>
            <div class="rv-aside-feed-row"><i></i><span>og-image deployed</span><small>9m</small></div>
          </div>`;
      return `<div class="stage-inner rv-aside-root rv-wide" id="d">
        <div class="rv-aside-shell">
          <div class="rv-aside-bar" id="rvAsBar">
            <div class="rv-aside-head">
              <button class="rv-aside-logo" type="button" data-act="logo" title="Pin / unpin sidebar">
                <svg class="rv-aside-svgmark" viewBox="0 0 32 32" width="22" height="22" fill="none" aria-hidden="true">
                  <path d="M16 3C16 3 6.5 13.8 6.5 20.1C6.5 25.1 10.3 29.1 15.1 29.5V15.3L24.5 19.6C23.6 13.8 16 3 16 3Z" fill="var(--accent)"/>
                  <path d="M17.3 18.8V29.4C21.5 28.8 24.9 25.6 25.4 22.3L17.3 18.8Z" fill="currentColor"/>
                </svg><span class="rv-aside-lbl rv-aside-word">SerumUI</span>
              </button>
              <button class="rv-aside-pin" type="button" data-act="pin" title="Pin sidebar open" aria-label="Pin sidebar">${AS_ICONS.pin}</button>
            </div>
            <div class="rv-aside-links">
              ${links.map(([lbl, k], i) => `<button class="rv-aside-link${i === 0 ? ' is-active' : ''}" type="button" data-idx="${i}" data-label="${lbl}">
                <span class="rv-aside-ico">${AS_ICONS[k]}</span><span class="rv-aside-lbl">${lbl}</span>
              </button>`).join('')}
            </div>
            <button class="rv-aside-user" type="button" data-act="user">
              <span class="rv-aside-avatar">SU</span><span class="rv-aside-lbl">Rishabh</span>
            </button>
          </div>
          <div class="rv-aside-dash">
            <div class="rv-aside-dtop">
              <div class="rv-aside-crumb">Overview / <b id="rvAsCrumb">Dashboard</b></div>
              <div class="rv-aside-badge" id="rvAsBadge">hover sidebar · 60px</div>
            </div>
            <div class="rv-aside-top4">${[0, 1, 2, 3].map(skCard).join('')}</div>
            <div class="rv-aside-bot2">${[4, 5].map(bigCard).join('')}</div>
          </div>
        </div>
        <div class="rv-out" data-out>Hover sidebar to expand 60px ↔ 300px · click pin to lock open</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const bar = d.querySelector('#rvAsBar');
      const pinBtn = bar.querySelector('[data-act="pin"]');
      const crumb = d.querySelector('#rvAsCrumb');
      const badge = d.querySelector('#rvAsBadge');
      let hovered = false, pinned = false;
      function sync() {
        const open = hovered || pinned;
        bar.classList.toggle('is-open', open);
        pinBtn.classList.toggle('is-pinned', pinned);
        badge.textContent = open ? (pinned ? 'pinned · 300px' : 'expanded · 300px') : 'collapsed · 60px';
      }
      const onEnter = () => { hovered = true; sync(); };
      const onLeave = () => { hovered = false; sync(); };
      bar.addEventListener('mouseenter', onEnter);
      bar.addEventListener('mouseleave', onLeave);
      const onPin = (ev) => {
        ev.stopPropagation();
        pinned = !pinned;
        sync();
        out(pinned ? 'sidebar pinned open (300px)' : 'sidebar unpinned (hover to expand)');
      };
      bar.querySelector('[data-act="pin"]').addEventListener('click', onPin);
      bar.querySelector('[data-act="logo"]').addEventListener('click', (ev) => {
        ev.stopPropagation();
        pinned = !pinned;
        sync();
        out(pinned ? 'SerumUI logo clicked · pinned open' : 'unpinned sidebar');
      });
      bar.querySelector('[data-act="user"]').addEventListener('click', () => {
        out('navigate: Rishabh (profile)');
      });
      bar.querySelectorAll('.rv-aside-link').forEach((btn) => {
        btn.addEventListener('click', () => {
          bar.querySelectorAll('.rv-aside-link').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const lbl = btn.dataset.label;
          crumb.textContent = lbl;
          out('navigate: ' + lbl);
        });
      });
      sync();
      return finish(d, () => {
        bar.removeEventListener('mouseenter', onEnter);
        bar.removeEventListener('mouseleave', onLeave);
      });
    }
  };

  /* ───────────────────── 3. Widget Grid ───────────────────── */
  const widget_grid = {
    html() {
      const heatVals = [18, 35, 60, 85, 100, 24, 42, 72, 95, 65, 15, 30, 55, 80, 92];
      const bars14 = [34, 52, 44, 68, 58, 86, 74, 48, 92, 66, 78, 54, 96, 82];
      const b30 = Array.from({ length: 30 }, (_, i) => `<div class="rv-wg-b30${i === 9 || i === 22 ? ' amber' : ''}" style="height:${i === 9 || i === 22 ? 78 : 100}%"></div>`).join('');
      const traces = [
        ['#34d399', 'tr_8f2a', 'planner', 52, '62ms', '#34d399'],
        ['#fbbf24', 'tr_91cd', 'retriever', 84, '118ms', '#f59e0b'],
        ['#34d399', 'tr_a04e', 'synth', 34, '41ms', '#10b981']
      ];
      return `<div class="stage-inner rv-wgrid-root rv-wide" id="d">
        <div class="rv-wgrid-wrap">
          <div class="rv-wgrid-hint"><span>Drag and rearrange widgets to customize the layout.</span><span>observability / prod</span></div>
          <div class="rv-wgrid" id="rvWGrid">
            <div class="rv-wg-card wide" data-id="runs">
              <div class="rv-wg-head"><span class="rv-wg-title">Runs today</span><span class="rv-wg-meta">24h</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-row">
                  <div><div class="rv-wg-metric">12,482</div><div class="rv-wg-sub">+12% yesterday</div></div>
                  <div class="rv-wg-heat">${heatVals.map((v) => `<div class="rv-wg-hcell" style="--a:${v}%"></div>`).join('')}</div>
                </div>
              </div>
            </div>
            <div class="rv-wg-card" data-id="health">
              <div class="rv-wg-head"><span class="rv-wg-title">System status</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-metric" style="font-size:23px">99.98%</div>
                <div><span class="rv-wg-pill-ok"><span class="rv-wg-tdot" style="background:var(--ok)"></span>Operational</span></div>
                <div class="rv-wg-bars30">${b30}</div>
              </div>
            </div>
            <div class="rv-wg-card" data-id="cost">
              <div class="rv-wg-head"><span class="rv-wg-title">Total cost</span><span class="rv-wg-meta">USD</span></div>
              <div class="rv-wg-body">
                <div><div class="rv-wg-metric" style="font-size:23px">$3,842</div><div class="rv-wg-sub warn">+8% MoM</div></div>
                <div class="rv-wg-bars14">${bars14.map((h, i) => `<div class="rv-wg-b14${i < 3 ? ' muted' : ''}" style="height:${h}%"></div>`).join('')}</div>
              </div>
            </div>
            <div class="rv-wg-card wide" data-id="traces">
              <div class="rv-wg-head"><span class="rv-wg-title">Recent traces</span><span class="rv-wg-live"><span class="rv-wg-livedot"></span>live</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-row" style="align-items:baseline"><div class="rv-wg-metric" style="font-size:20px">p50 84ms</div><span class="rv-wg-meta">3,104 spans/min</span></div>
                <div class="rv-wg-tlist">${traces.map(([c, id, name, w, ms, bc]) => `<div class="rv-wg-trow">
                  <span class="rv-wg-tdot" style="background:${c}"></span><span class="rv-wg-tid">${id}</span><span class="rv-wg-tname">${name}</span>
                  <div class="rv-wg-tbarwrap"><div class="rv-wg-tbar" style="width:${w}%;background:${bc}"></div></div><span class="rv-wg-tms">${ms}</span>
                </div>`).join('')}</div>
              </div>
            </div>
            <div class="rv-wg-card wide" data-id="models">
              <div class="rv-wg-head"><span class="rv-wg-title">Token usage by model</span><span class="rv-wg-meta">by model · 24h</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-row" style="align-items:baseline"><div class="rv-wg-metric">12.3M</div><span class="rv-wg-meta">tokens</span></div>
                <div class="rv-wg-seg"><i style="width:46%;background:#3b82f6"></i><i style="width:30%;background:#60a5fa"></i><i style="width:16%;background:#93c5fd"></i><i style="width:8%;background:#52525b"></i></div>
                <div class="rv-wg-legend">
                  <span class="rv-wg-leg"><i style="background:#3b82f6"></i>gpt-5 46%</span>
                  <span class="rv-wg-leg"><i style="background:#60a5fa"></i>sonnet 30%</span>
                  <span class="rv-wg-leg"><i style="background:#93c5fd"></i>mini 16%</span>
                  <span class="rv-wg-leg"><i style="background:#52525b"></i>other 8%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="rv-out" data-out>Pick up any widget card and drag it over another slot.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const grid = d.querySelector('#rvWGrid');
      let drag = null;
      const cleanups = [];

      function flipsBefore() {
        const map = new Map();
        Array.from(grid.children).forEach((c) => {
          if (c._rvFlip) { c._rvFlip.cancel(); c._rvFlip = null; }
          map.set(c, c.getBoundingClientRect());
        });
        return map;
      }
      function flipsAfter(before, skipEl) {
        Array.from(grid.children).forEach((c) => {
          if (c === skipEl) return;
          const prev = before.get(c);
          if (!prev) return;
          const now = c.getBoundingClientRect();
          const z = window.PreviewZoom.scale(c);
          const dx = (prev.left - now.left) / z;
          const dy = (prev.top - now.top) / z;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          if (c._rvFlip) c._rvFlip.cancel();
          c._rvFlip = c.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }],
            { duration: 330, easing: 'cubic-bezier(.22,1,.36,1)' }
          );
        });
      }

      function onMove(ev) {
        if (!drag) return;
        const dist = Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy);
        if (!drag.active && dist < 5) return;
        if (!drag.active) {
          drag.active = true;
          drag.el.classList.add('rv-dragging');
          out('moving "' + drag.el.dataset.id + '" — release to drop');
        }
        const el = drag.el;
        el.style.transform = `translate(${drag.tx}px, ${drag.ty}px) scale(1.03)`;
        const r = el.getBoundingClientRect();
        const px = ev.clientX, py = ev.clientY;
        let target = null;
        Array.from(grid.children).forEach((c) => {
          if (c === el) return;
          const b = c.getBoundingClientRect();
          if (px >= b.left - 6 && px <= b.right + 6 && py >= b.top - 6 && py <= b.bottom + 6) target = c;
        });
        if (!target) {
          // fall back to dragged card center
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          Array.from(grid.children).forEach((c) => {
            if (c === el) return;
            const b = c.getBoundingClientRect();
            if (cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom) target = c;
          });
        }
        if (target) {
          const b = target.getBoundingClientRect();
          const sameBand = py > b.top + 14 && py < b.bottom - 14;
          const insertBefore = sameBand ? px < b.left + b.width / 2 : py < b.top + b.height / 2;
          const refNode = insertBefore ? target : target.nextSibling;
          const alreadyThere = refNode === el ||
            (insertBefore && el.nextSibling === target) ||
            (!insertBefore && el.previousSibling === target);
          if (!alreadyThere) {
            // keep dragged card visually glued across layout shift
            const before = flipsBefore();
            grid.insertBefore(el, refNode);
            el.style.transition = 'none';
            const rAfter = el.getBoundingClientRect();
            const z = window.PreviewZoom.scale(el);
            drag.tx = (r.left - rAfter.left) / z;
            drag.ty = (r.top - rAfter.top) / z;
            el.style.transform = `translate(${drag.tx}px, ${drag.ty}px) scale(1.03)`;
            flipsAfter(before, el);
          }
        }
      }

      function endDrag(ev) {
        if (!drag) return;
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
        window.removeEventListener('keydown', onKey, true);
        const el = drag.el;
        if (drag.active) {
          const fromT = `translate(${drag.tx}px, ${drag.ty}px) scale(1.03)`;
          el.classList.remove('rv-dragging');
          el.style.transform = '';
          el.style.transition = '';
          if (el._rvDrop) el._rvDrop.cancel();
          el._rvDrop = el.animate(
            [{ transform: fromT }, { transform: 'translate(0px, 0px) scale(1)' }],
            { duration: 420, easing: 'cubic-bezier(.22,1.28,.36,1)' }
          );
          out('dropped "' + el.dataset.id + '" · layout saved');
        }
        drag = null;
      }
      function onUp() { endDrag(); }
      function onKey(ev) { if (ev.key === 'Escape') endDrag(); }

      function onDown(ev) {
        if (ev.button !== 0) return;
        const card = ev.target.closest('.rv-wg-card');
        if (!card || !grid.contains(card)) return;
        if (drag) endDrag();
        ev.preventDefault();
        drag = { el: card, sx: ev.clientX, sy: ev.clientY, tx: 0, ty: 0, active: false };
        window.addEventListener('pointermove', onMove, true);
        window.addEventListener('pointerup', onUp, true);
        window.addEventListener('pointercancel', onUp, true);
        window.addEventListener('keydown', onKey, true);
      }
      grid.addEventListener('pointerdown', onDown);
      cleanups.push(() => grid.removeEventListener('pointerdown', onDown));
      return finish(d, () => {
        endDrag();
        cleanups.forEach((fn) => fn());
        Array.from(grid.children).forEach((c) => {
          if (c._rvFlip) c._rvFlip.cancel();
          if (c._rvDrop) c._rvDrop.cancel();
        });
      });
    }
  };

  /* ───────────────────── 4. Glass Calendar ───────────────────── */
  const calendar_grid = {
    html() {
      const dotDays = { 4: '#7dd3fc', 11: '#f0abfc', 17: '#fde047', 24: '#6ee7b7', 29: '#93c5fd' };
      const days = [];
      for (let d = 1; d <= 31; d++) {
        const dt = new Date(2026, 11, d);
        const wd = dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
        days.push(`<button class="rv-gcal-day" type="button" data-day="${d}" aria-label="December ${d}, ${wd}">
          <span class="rv-gcal-wd">${wd}</span>
          <span class="rv-gcal-num">${d}</span>
          <span class="rv-gcal-dots">${dotDays[d] ? `<span class="rv-gcal-dot" data-dot style="background:${dotDays[d]}"></span>` : ''}</span>
        </button>`);
      }
      return `<div class="stage-inner rv-gcal-root" id="d">
        <div class="rv-gcal-stage">
          <div class="rv-gcal-wall">
            <img src="assets/calendar.webp" alt="Crimson twilight anime ocean" style="width:100%;height:100%;object-fit:cover;display:block">
          </div>
          <div class="rv-gcal-card">
            <div class="rv-gcal-head">
              <div class="rv-gcal-title"><div class="rv-gcal-mon">December</div><div class="rv-gcal-yr">2026 · WINTER</div></div>
              <div class="rv-gcal-nav">
                <button class="rv-gcal-btn" type="button" data-step="-1" aria-label="Previous day">‹</button>
                <button class="rv-gcal-btn" type="button" data-step="1" aria-label="Next day">›</button>
              </div>
            </div>
            <div class="rv-gcal-strip" id="rvGcStrip">
              <div class="rv-gcal-pill" id="rvGcPill"></div>
              ${days.join('')}
            </div>
            <div class="rv-gcal-foot"><span id="rvGcRead">Selected · Thursday, Dec 17</span><span class="rv-gcal-evt" id="rvGcEvt"></span></div>
          </div>
        </div>
        <div class="rv-out" data-out>Select a day in the strip — pill glides &amp; strip centers smoothly.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const strip = d.querySelector('#rvGcStrip');
      const pill = d.querySelector('#rvGcPill');
      const read = d.querySelector('#rvGcRead');
      const evt = d.querySelector('#rvGcEvt');
      const dayEls = Array.from(strip.querySelectorAll('.rv-gcal-day'));
      const events = { 4: 'Design review', 11: 'Release v0.4', 17: 'Winter gala · 19:00', 24: 'Holiday offsite', 29: 'Year-end retro' };
      let sel = 17;

      function selectDay(dayNum, smooth, announce) {
        sel = Math.max(1, Math.min(31, dayNum));
        const el = dayEls[sel - 1];
        if (!el) return;
        dayEls.forEach((n, i) => n.classList.toggle('is-sel', i === sel - 1));
        pill.style.width = el.offsetWidth + 'px';
        pill.style.transform = `translateX(${el.offsetLeft}px)`;
        const targetLeft = el.offsetLeft - strip.clientWidth / 2 + el.offsetWidth / 2;
        if (smooth) strip.scrollTo({ left: targetLeft, behavior: 'smooth' });
        else strip.scrollTo({ left: targetLeft, behavior: 'instant' });
        const dt = new Date(2026, 11, sel);
        const full = dt.toLocaleDateString('en-US', { weekday: 'long' });
        const short = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        read.textContent = 'Selected · ' + full + ', ' + short;
        evt.textContent = events[sel] || '';
        if (announce) out('selected Dec ' + sel + ' (' + full + ')' + (events[sel] ? ' · ' + events[sel] : ''));
      }
      // Let layout settle before positioning initial pill
      selectDay(17, false, false);
      requestAnimationFrame(() => selectDay(sel, false, false));

      dayEls.forEach((el) => {
        el.addEventListener('click', () => selectDay(Number(el.dataset.day), true, true));
      });
      d.querySelectorAll('.rv-gcal-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const step = Number(btn.dataset.step);
          const next = sel + step < 1 ? 31 : (sel + step > 31 ? 1 : sel + step);
          selectDay(next, true, true);
        });
      });
      const onResize = () => selectDay(sel, false, false);
      window.addEventListener('resize', onResize);
      return finish(d, () => window.removeEventListener('resize', onResize));
    }
  };

  /* ───────────────────── 5. 3D Folder Stack ───────────────────── */
  const F3_THUMBS = {
    Lumnia: `<img src="assets/japan.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    Prism: `<img src="assets/comet.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`,
    Vertex: `<img src="assets/cyber.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`
  };

  const folder_stack = {
    html() {
      const projects = ['Lumnia', 'Prism', 'Vertex'];
      return `<div class="stage-inner rv-f3-root" id="d">
        <div class="rv-f3-stage" id="rvF3Stage">
          <div class="rv-f3-floor"></div>
          <div class="rv-f3-wrap" id="rvF3Wrap" role="button" tabindex="0" aria-label="Branding folder">
            <svg class="rv-f3-back" viewBox="0 0 250 182">
              <defs><linearGradient id="f3back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d49d49"/><stop offset="1" stop-color="#b77d2c"/></linearGradient></defs>
              <path d="M0 22 Q0 10 10 10 L70 10 Q79 10 85 17 L94 28 L238 28 Q250 28 250 40 L250 170 Q250 182 238 182 L12 182 Q0 182 0 170 Z" fill="url(#f3back)"/>
              <path d="M6 32 L244 32 L244 174 L6 174 Z" fill="#8a5a19" opacity="0.16"/>
            </svg>
            <div class="rv-f3-paper"></div><div class="rv-f3-paper p2"></div>
            <div class="rv-f3-cards">
              ${projects.map((p, i) => `<div class="rv-f3-card c${i}" data-proj="${p}">
                <div class="rv-f3-thumb">${F3_THUMBS[p]}</div>
                <div class="rv-f3-cap"><span>${p}</span><span>↗</span></div>
              </div>`).join('')}
            </div>
            <div class="rv-f3-front">
              <div class="rv-f3-shine"></div>
              <div class="rv-f3-flabel"><div class="rv-f3-fname">Branding</div><div class="rv-f3-fmeta">3 projects</div></div>
            </div>
          </div>
        </div>
        <div class="rv-f3-cap-row">
          <div class="rv-f3-cap-title">Branding</div>
          <div class="rv-f3-cap-hint">hover to open · click folder to pin · click card to open</div>
        </div>
        <div class="rv-out" data-out>Folder closed — 3 projects inside.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const stage = d.querySelector('#rvF3Stage');
      const wrap = d.querySelector('#rvF3Wrap');
      let hovered = false, pinned = false, wasOpen = false;
      function sync() {
        const open = hovered || pinned;
        stage.classList.toggle('is-open', open);
        wrap.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open !== wasOpen) {
          wasOpen = open;
          out(open ? 'folder open — Lumnia, Prism, Vertex' : 'folder closed — 3 projects inside');
        }
      }
      const onEnter = () => { hovered = true; sync(); };
      const onLeave = () => { hovered = false; sync(); };
      wrap.addEventListener('mouseenter', onEnter);
      wrap.addEventListener('mouseleave', onLeave);
      wrap.addEventListener('click', (ev) => {
        const card = ev.target.closest('.rv-f3-card');
        if (card) {
          ev.stopPropagation();
          out('open project: ' + card.dataset.proj);
          return;
        }
        pinned = !pinned;
        sync();
        out(pinned ? 'pinned Branding folder open' : 'unpinned Branding folder');
      });
      wrap.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          pinned = !pinned;
          sync();
          out(pinned ? 'pinned Branding folder open' : 'unpinned Branding folder');
        }
      });
      return finish(d, () => {
        wrap.removeEventListener('mouseenter', onEnter);
        wrap.removeEventListener('mouseleave', onLeave);
      });
    }
  };

  /* ───────────────────── 6. Terminal Window ───────────────────── */
  const terminal_window = {
    html() {
      return `<div class="stage-inner rv-term-root" id="d">
        <div class="rv-twin">
          <div class="rv-twin-bar">
            <div class="rv-twin-dots"><span class="rv-twin-dot r"></span><span class="rv-twin-dot y"></span><span class="rv-twin-dot g"></span></div>
            <div class="rv-twin-title">serum — blood — 80×24</div>
            <button class="rv-twin-replay" type="button" id="rvTwReplay">Replay ↻</button>
          </div>
          <pre class="rv-twin-body" id="rvTwBody"></pre>
        </div>
        <div class="rv-out" data-out>Typewriter session · blood pkg lock → check → test</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const body = d.querySelector('#rvTwBody');
      const replay = d.querySelector('#rvTwReplay');
      const timers = new Set();
      let dead = false;
      function later(fn, ms) {
        const id = setTimeout(() => {
          timers.delete(id);
          if (!dead) fn();
        }, ms);
        timers.add(id);
        return id;
      }
      function clearAll() {
        timers.forEach(clearTimeout);
        timers.clear();
      }
      const script = [
        { cmd: 'blood pkg lock', outs: [['✓ locked 8 dependencies', 'ok'], ['  ui · motion · std.net +5 more', 'dim']] },
        { cmd: 'blood check', outs: [['✓ checked 75 files (0 errors) in 0.42s', 'ok']] },
        { cmd: 'blood test', outs: [['→ running 128 headless ui tests...', 'info'], ['✓ passed 128 / 128 · 0 failed · 1.94s', 'ok']] },
        { cmd: 'serum build --native', outs: [['✓ serum.app ready in 1.8s · 4.2 MB', 'ok']] }
      ];
      function play() {
        clearAll();
        body.innerHTML = '';
        let stepIdx = 0;
        function nextStep() {
          if (dead || stepIdx >= script.length) {
            const idle = document.createElement('span');
            idle.className = 'rv-tl';
            idle.innerHTML = '<span class="rv-tp">$</span> ';
            idle.appendChild(cur);
            body.appendChild(idle);
            out('session complete — click Replay to run again');
            return;
          }
          const s = script[stepIdx++];
          const line = document.createElement('span');
          line.className = 'rv-tl';
          const prompt = document.createElement('span');
          prompt.className = 'rv-tp';
          prompt.textContent = '$ ';
          const cmdSpan = document.createElement('span');
          cmdSpan.className = 'rv-tc';
          line.appendChild(prompt);
          line.appendChild(cmdSpan);
          line.appendChild(cur);
          body.appendChild(line);
          let ci = 0;
          function typeChar() {
            if (dead) return;
            if (ci < s.cmd.length) {
              cmdSpan.textContent += s.cmd[ci++];
              later(typeChar, 34 + ((ci * 17) % 23));
            } else {
              later(() => {
                cur.remove();
                s.outs.forEach(([txt, cls], oi) => {
                  const ol = document.createElement('span');
                  ol.className = 'rv-tl';
                  const glyph = txt.startsWith('✓') ? '<span class="rv-tok">✓</span>' + esc(txt.slice(1)) : cls === 'info' ? '<span class="rv-tinfo">→</span>' + esc(txt.slice(1)) : '<span class="rv-tdim">' + esc(txt) + '</span>';
                  ol.innerHTML = glyph;
                  later(() => {
                    ol.style.display = 'block';
                    body.appendChild(ol);
                    body.scrollTop = body.scrollHeight;
                  }, oi * 220);
                });
                later(nextStep, s.outs.length * 220 + 360);
              }, 260);
            }
          }
          cur.style.display = 'inline-block';
          typeChar();
        }
        const cur = document.createElement('span');
        cur.className = 'rv-tcur';
        nextStep();
      }
      // Keep cursor positioned cleanly: helper spans managed per line
      replay.addEventListener('click', () => { out('replaying terminal session...'); play(); });
      play();
      return finish(d, () => { dead = true; clearAll(); });
    }
  };

  /* ───────────────────── 7. Code Diff ───────────────────── */
  function hlCode(raw) {
    // Simple deterministic tokenizer for Blood code (strings, comments, keywords, numbers)
    const escRaw = esc(raw);
    const parts = escRaw.split(/(&quot;.*?&quot;)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('&quot;')) return `<span class="rv-tk-st">${part}</span>`;
      if (part.trim().startsWith('//')) return `<span class="rv-tk-cm">${part}</span>`;
      return part.split(/(\b(?:pub|priv|fn|let|if|else|return|for|in|true|false|match|struct)\b|\b\d+(?:\.\d+)?\b|\b(?:ui|f32|u64|bool|str)\b|serum\.Palette)/g).map((tok) => {
        if (!tok) return '';
        if (/^(pub|priv|fn|let|if|else|return|for|in|true|false|match)$/.test(tok)) return `<span class="rv-tk-kw">${tok}</span>`;
        if (/^(ui|f32|u64|bool|str|serum\.Palette)$/.test(tok)) return `<span class="rv-tk-ty">${tok}</span>`;
        if (/^\d/.test(tok)) return `<span class="rv-tk-num">${tok}</span>`;
        return tok;
      }).join('');
    }).join('');
  }

  const code_diff = {
    html() {
      const rows = [
        { t: 'hunk', text: '@@ -14,10 +14,11 @@ pub fn focus_ring(p: serumui.Palette, focus: bool) -> ui.Style' },
        { t: 'ctx', old: 14, nw: 14, code: '    let base = ui.Style {' },
        { t: 'del', old: 15, nw: '', code: '        border: .Some(p.border)' },
        { t: 'del', old: 16, nw: '', code: '        border_w: 1.0' },
        { t: 'del', old: 17, nw: '', code: '        radius: 8.0' },
        { t: 'add', old: '', nw: 15, code: '        border: .Some(if focus { p.accent } else { p.border })' },
        { t: 'add', old: '', nw: 16, code: '        border_w: if focus { 1.5 } else { 1.0 }' },
        { t: 'add', old: '', nw: 17, code: '        radius: 10.0' },
        { t: 'ctx', old: 18, nw: 18, code: '        animate: true' },
        { t: 'fold', n: 4 },
        { t: 'ctx', old: 23, nw: 24, code: '    }' },
        { t: 'del', old: 24, nw: '', code: '    return base.with_alpha(0.85)' },
        { t: 'add', old: '', nw: 25, code: '    return base.shadow(if focus { 12.0 } else { 0.0 })' }
      ];
      const hiddenRows = [
        { t: 'ctx', old: 19, nw: 19, code: '        pad: ui.Insets.all(8.0)' },
        { t: 'ctx', old: 20, nw: 20, code: '        hover_bg: .Some(p.accent_soft)' },
        { t: 'ctx', old: 21, nw: 21, code: '        // shared across native and web shells' },
        { t: 'ctx', old: 22, nw: 23, code: '        color: .Some(p.text)' }
      ];
      function renderRow(r) {
        if (r.t === 'hunk') return `<div class="rv-dline hunk"><span class="rv-dg"></span><span class="rv-dg"></span><span class="rv-dsign"></span><span class="rv-dcode">${esc(r.text)}</span></div>`;
        if (r.t === 'fold') return `<div class="rv-dline hunk rv-dexp" data-exp role="button" tabindex="0"><span class="rv-dg">⋯</span><span class="rv-dg">⋯</span><span class="rv-dsign">⌄</span><span class="rv-dcode">Show ${r.n} hidden lines</span></div>`;
        const sign = r.t === 'add' ? '+' : r.t === 'del' ? '-' : '';
        return `<div class="rv-dline ${r.t === 'add' ? 'add' : r.t === 'del' ? 'del' : ''}" data-kind="${r.t}">
          <span class="rv-dg">${r.old}</span><span class="rv-dg">${r.nw}</span><span class="rv-dsign">${sign}</span><span class="rv-dcode">${hlCode(r.code)}</span>
        </div>`;
      }
      return `<div class="stage-inner rv-cdiff-root" id="d">
        <div class="rv-dcard">
          <div class="rv-dhead">
            <div class="rv-dfile">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span>src/theme.blood</span>
            </div>
            <div class="rv-dmeta-r">
              <span class="rv-dadd">+5</span><span class="rv-ddel">−4</span>
              <button class="rv-dbtn" type="button" id="rvDCollapse">Collapse diff</button>
            </div>
          </div>
          <div class="rv-dcollapse" id="rvDColl">
            <div class="rv-dinner">
              <div class="rv-dlines" id="rvDLines">${rows.map(renderRow).join('')}</div>
            </div>
          </div>
          <div class="rv-dfoot">
            <label class="rv-dviewed"><input type="checkbox" id="rvDViewed"> Viewed</label>
            <span id="rvDCount">+5 additions · −4 deletions · 2 gutters</span>
          </div>
        </div>
        <div class="rv-out" data-out>Click the ⋯ hunk to expand hidden context, or Collapse diff.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const coll = d.querySelector('#rvDColl');
      const cbtn = d.querySelector('#rvDCollapse');
      const viewed = d.querySelector('#rvDViewed');
      const lines = d.querySelector('#rvDLines');
      const hidden = [
        [19, 19, '        pad: ui.Insets.all(8.0)'],
        [20, 20, '        hover_bg: .Some(p.accent_soft)'],
        [21, 21, '        // shared across native and web shells'],
        [22, 23, '        color: .Some(p.text)']
      ];
      let collapsed = false, expanded = false;

      function setCollapsed(next) {
        collapsed = next;
        coll.classList.toggle('is-closed', collapsed);
        cbtn.textContent = collapsed ? 'Expand diff' : 'Collapse diff';
        out(collapsed ? 'diff collapsed' : 'diff expanded');
      }
      cbtn.addEventListener('click', () => {
        viewed.checked = collapsed ? viewed.checked : false;
        if (!collapsed) viewed.checked = false;
        setCollapsed(!collapsed);
      });
      viewed.addEventListener('change', () => setCollapsed(viewed.checked));

      function bindExp() {
        const btn = lines.querySelector('[data-exp]');
        if (!btn) return;
        const toggle = () => {
          expanded = !expanded;
          if (expanded) {
            const html = hidden.map(([o, n, code]) => `<div class="rv-dline" data-hidden="1"><span class="rv-dg">${o}</span><span class="rv-dg">${n}</span><span class="rv-dsign"></span><span class="rv-dcode">${hlCode(code)}</span></div>`).join('');
            btn.insertAdjacentHTML('afterend', html);
            btn.querySelector('.rv-dcode').textContent = 'Hide 4 unchanged lines';
            out('expanded 4 hidden context lines');
          } else {
            lines.querySelectorAll('[data-hidden]').forEach((n) => n.remove());
            btn.querySelector('.rv-dcode').textContent = 'Show 4 hidden lines';
            out('collapsed unchanged context');
          }
        };
        btn.addEventListener('click', toggle);
        btn.addEventListener('keydown', (e) => { if (e.key === 'Enter') toggle(); });
      }
      bindExp();
      return finish(d, () => {});
    }
  };

  /* ───────────────────── 8. Empty State ───────────────────── */
  const FOLDER_PLUS_SVG = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>`;
  const CHECK_SVG = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const empty_state = {
    html() {
      return `<div class="stage-inner rv-es-root" id="d">
        <div class="rv-es-stage"><div class="rv-es-card" id="rvEsCard"></div></div>
        <div class="rv-out" data-out>Empty → populated state transition · click “+ New project”.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const card = d.querySelector('#rvEsCard');
      function renderEmpty() {
        card.innerHTML = `<div class="rv-es-in">
          <div class="rv-es-tile">${FOLDER_PLUS_SVG}</div>
          <div class="rv-es-title">No projects yet</div>
          <div class="rv-es-desc">Get started by creating a new project. All indexing runs locally on your device.</div>
          <div class="rv-es-actions">
            <button class="btn primary" type="button" id="rvEsNew">+ New project</button>
            <button class="btn secondary" type="button" id="rvEsImport">Import existing</button>
          </div>
        </div>`;
        card.querySelector('#rvEsNew').addEventListener('click', () => { out('action: CreateProject → created aurora-index'); renderCreated('aurora-index', 'created'); });
        card.querySelector('#rvEsImport').addEventListener('click', () => { out('imported local workspace ~/workspaces/blood-lsp'); renderCreated('blood-lsp', 'imported'); });
      }
      function renderCreated(name, mode) {
        card.innerHTML = `<div class="rv-es-in">
          <div class="rv-es-tile ok">${CHECK_SVG}</div>
          <div class="rv-es-title">Project ready</div>
          <div class="rv-es-desc">${mode === 'created' ? 'Your workspace is indexed and ready to search.' : 'Existing folder imported and indexed locally.'}</div>
          <div class="rv-es-proj">
            <div class="rv-es-proj-row">
              <span class="rv-es-pname"><span class="rv-es-gdot"></span>${esc(name)}</span>
              <span class="rv-es-pmeta">Ready</span>
            </div>
            <div class="rv-es-bar"><i></i></div>
            <div class="rv-es-proj-row"><span class="rv-es-pmeta">~/projects/${esc(name)}</span><span class="rv-es-pmeta">just now · 0 errors</span></div>
          </div>
          <div class="rv-es-actions">
            <button class="btn primary" type="button" id="rvEsOpen">Open project →</button>
          </div>
          <button class="rv-es-reset" type="button" id="rvEsReset">Reset to empty state</button>
        </div>`;
        card.querySelector('#rvEsOpen').addEventListener('click', () => out('open project: ' + name));
        card.querySelector('#rvEsReset').addEventListener('click', () => { renderEmpty(); out('reset to empty state'); });
      }
      renderEmpty();
      return finish(d, () => {});
    }
  };

  /* ───────────────────── 9. Mechanical Keyboard (75% Velokey) ───────────────────── */
  const KB_ICONS = {
    bdown: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 5v1m0 12v1M5 12h1m12 0h1M7.05 7.05l.7.7m8.5 8.5.7.7M7.05 16.95l.7-.7m8.5-8.5.7-.7"/></svg>`,
    bup: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`,
    dash: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="8" rx="1"/><rect x="14" y="4" width="6" height="5" rx="1"/><rect x="14" y="13" width="6" height="7" rx="1"/><rect x="4" y="16" width="6" height="4" rx="1"/></svg>`,
    search: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/></svg>`,
    mic: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`,
    moon: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`,
    prev: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><path d="M5 19V5"/></svg>`,
    play: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 16 12 6 20 6 4"/><path d="M19 5v14"/></svg>`,
    next: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><path d="M19 5v14"/></svg>`,
    mute: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m22 9-6 6m0-6 6 6"/></svg>`,
    vdown: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`,
    vup: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>`,
    frame: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h16M4 16h16M8 4v16M16 4v16"/></svg>`,
    bulb: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2Z"/></svg>`,
    bksp: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 12H5m6 6-6-6 6-6"/></svg>`,
    cmd: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 0 0 0-6Z"/></svg>`,
    up: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m18 15-6-6-6 6"/></svg>`,
    dn: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>`,
    lt: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>`,
    rt: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>`
  };

  const KB_THEMES = {
    classic: {
      accent: { bg: '#F57644', fg: 'rgba(0,0,0,0.68)' },
      dark:   { bg: '#737373', fg: 'rgba(255,255,255,0.82)' },
      light:  { bg: '#F5F5F5', fg: 'rgba(0,0,0,0.76)' },
      accentKeys: new Set(['Escape']),
      darkKeys: new Set(['F5','F6','F7','F8','F9','F13','Delete','F14','Backspace','PageUp','Tab','Backslash','PageDown','CapsLock','Enter','Home','ShiftLeft','ShiftRight','End','ControlLeft','AltLeft','MetaLeft','MetaRight','Fn','ControlRight'])
    },
    crimson: {
      accent: { bg: '#e02424', fg: '#ffffff' },
      dark:   { bg: '#272325', fg: 'rgba(255,255,255,0.82)' },
      light:  { bg: '#f3f1ed', fg: 'rgba(12,10,12,0.84)' },
      accentKeys: new Set(['Escape', 'Enter']),
      darkKeys: new Set(['F5','F6','F7','F8','F9','F13','Delete','F14','Backspace','PageUp','Tab','Backslash','PageDown','CapsLock','Home','ShiftLeft','ShiftRight','End','ControlLeft','AltLeft','MetaLeft','MetaRight','Fn','ControlRight'])
    },
    dolch: {
      accent: { bg: '#D73E42', fg: 'rgba(255,255,255,0.9)' },
      dark:   { bg: '#3E3B4C', fg: 'rgba(255,255,255,0.78)' },
      light:  { bg: '#4F5E78', fg: 'rgba(255,255,255,0.82)' },
      accentKeys: new Set(['Escape','Enter','Space']),
      darkKeys: new Set(['F5','F6','F7','F8','F9','F13','Delete','F14','Backspace','PageUp','Tab','Backquote','Backslash','PageDown','CapsLock','Home','ShiftLeft','ShiftRight','End','ControlLeft','AltLeft','MetaLeft','MetaRight','Fn','ControlRight'])
    },
    scarlet: {
      accent: { bg: '#E1E1E1', fg: '#8F4246' },
      dark:   { bg: '#D5868A', fg: 'rgba(255,255,255,0.88)' },
      light:  { bg: '#E4D7D7', fg: '#8F4246' },
      accentKeys: new Set(['Escape','Enter']),
      darkKeys: new Set(['F5','F6','F7','F8','F9','F13','Delete','F14','Backspace','PageUp','Tab','PageDown','CapsLock','Home','ShiftLeft','ShiftRight','End','ControlLeft','AltLeft','MetaLeft','MetaRight','Fn','ControlRight'])
    }
  };

  function kbPlayThock(ctx, heavy) {
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = heavy ? 115 : 175 + Math.random() * 28;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.07);
      // Short crisp top-out click
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = 'square';
      click.frequency.setValueAtTime(heavy ? 620 : 1120, now);
      click.frequency.exponentialRampToValueAtTime(240, now + 0.015);
      cg.gain.setValueAtTime(0.018, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      click.connect(cg); cg.connect(ctx.destination);
      click.start(now); click.stop(now + 0.02);
    } catch (_) {}
  }

  const KB_ROWS = [
    [
      ['Escape', 50, 'esc'], ['F1', 50, `${KB_ICONS.bdown}<span>F1</span>`], ['F2', 50, `${KB_ICONS.bup}<span>F2</span>`],
      ['F3', 50, `${KB_ICONS.dash}<span>F3</span>`], ['F4', 50, `${KB_ICONS.search}<span>F4</span>`],
      ['F5', 50, `${KB_ICONS.mic}<span>F5</span>`], ['F6', 50, `${KB_ICONS.moon}<span>F6</span>`],
      ['F7', 50, `${KB_ICONS.prev}<span>F7</span>`], ['F8', 50, `${KB_ICONS.play}<span>F8</span>`],
      ['F9', 50, `${KB_ICONS.next}<span>F9</span>`], ['F10', 50, `${KB_ICONS.mute}<span>F10</span>`],
      ['F11', 50, `${KB_ICONS.vdown}<span>F11</span>`], ['F12', 50, `${KB_ICONS.vup}<span>F12</span>`],
      ['F13', 50, KB_ICONS.frame], ['Delete', 50, 'del'], ['F14', 50, KB_ICONS.bulb]
    ],
    [
      ['Backquote', 50, '~', '`'], ['Digit1', 50, '!', '1'], ['Digit2', 50, '@', '2'], ['Digit3', 50, '#', '3'],
      ['Digit4', 50, '$', '4'], ['Digit5', 50, '%', '5'], ['Digit6', 50, '^', '6'], ['Digit7', 50, '&', '7'],
      ['Digit8', 50, '*', '8'], ['Digit9', 50, '(', '9'], ['Digit0', 50, ')', '0'], ['Minus', 50, '_', '-'],
      ['Equal', 50, '+', '='], ['Backspace', 100, KB_ICONS.bksp], ['PageUp', 50, 'pgup']
    ],
    [
      ['Tab', 75, 'tab'], ['KeyQ', 50, 'Q'], ['KeyW', 50, 'W'], ['KeyE', 50, 'E'], ['KeyR', 50, 'R'],
      ['KeyT', 50, 'T'], ['KeyY', 50, 'Y'], ['KeyU', 50, 'U'], ['KeyI', 50, 'I'], ['KeyO', 50, 'O'],
      ['KeyP', 50, 'P'], ['BracketLeft', 50, '{', '['], ['BracketRight', 50, '}', ']'],
      ['Backslash', 75, '|', '\\'], ['PageDown', 50, 'pgdn']
    ],
    [
      ['CapsLock', 100, 'caps lock'], ['KeyA', 50, 'A'], ['KeyS', 50, 'S'], ['KeyD', 50, 'D'], ['KeyF', 50, 'F'],
      ['KeyG', 50, 'G'], ['KeyH', 50, 'H'], ['KeyJ', 50, 'J'], ['KeyK', 50, 'K'], ['KeyL', 50, 'L'],
      ['Semicolon', 50, ':', ';'], ['Quote', 50, '"', "'"], ['Enter', 100, 'return'], ['Home', 50, 'home']
    ],
    [
      ['ShiftLeft', 123, 'shift'], ['KeyZ', 50, 'Z'], ['KeyX', 50, 'X'], ['KeyC', 50, 'C'], ['KeyV', 50, 'V'],
      ['KeyB', 50, 'B'], ['KeyN', 50, 'N'], ['KeyM', 50, 'M'], ['Comma', 50, '<', ','],
      ['Period', 50, '>', '.'], ['Slash', 50, '?', '/'], ['ShiftRight', 77, 'shift'],
      ['ArrowUp', 50, KB_ICONS.up], ['End', 50, 'end']
    ],
    [
      ['ControlLeft', 62, 'ctrl'], ['AltLeft', 62, 'option'], ['MetaLeft', 62, KB_ICONS.cmd],
      ['Space', 314, ''], ['MetaRight', 50, KB_ICONS.cmd], ['Fn', 50, 'fn'], ['ControlRight', 50, 'ctrl'],
      ['ArrowLeft', 50, KB_ICONS.lt], ['ArrowDown', 50, KB_ICONS.dn], ['ArrowRight', 50, KB_ICONS.rt]
    ]
  ];

  const mechanical_keyboard = {
    html() {
      const themeBtns = [['crimson', 'Crimson'], ['classic', 'Classic'], ['dolch', 'Dolch'], ['scarlet', 'Scarlet']]
        .map(([k, l], i) => `<button type="button" class="rv-kb-pill${i === 0 ? ' is-on' : ''}" data-kb-theme="${k}">${l}</button>`).join('');
      const rowsHTML = KB_ROWS.map((row) =>
        `<div class="rv-kb-row">${row.map(([code, w, top, bot]) => {
          const inner = bot !== undefined
            ? `<span>${top}</span><span>${bot}</span>`
            : top;
          return `<button type="button" class="rv-kb-btn" data-kc="${code}" style="width:${w}px" aria-label="${code}">
            <span class="rv-kb-shell" style="width:${w}px">
              <span class="rv-kb-face" style="width:${w - 13}px">${inner}</span>
              <i class="rv-kb-r"></i><i class="rv-kb-l"></i>
            </span>
          </button>`;
        }).join('')}</div>`
      ).join('');
      return `<div class="stage-inner rv-wide rv-kb-root" id="d">
        <div class="rv-kb-bar">
          <div class="rv-kb-themes">${themeBtns}</div>
          <div class="rv-kb-tools">
            <span class="rv-kb-read" data-kb-read>Type on your keyboard or click keys</span>
            <button type="button" class="rv-kb-pill is-on" data-kb-sound>Sound: On</button>
          </div>
        </div>
        <div class="rv-kb-stage" data-kb-stage>
          <div class="rv-kb-scaler" data-kb-scaler>
            <div class="rv-kb-chassis">
              <div class="rv-kb-plate">${rowsHTML}</div>
            </div>
          </div>
        </div>
        <div class="rv-out" data-out>75% sculpted Keychron-style layout · crimson colorway · physical key sync</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const stage = d.querySelector('[data-kb-stage]');
      const scaler = d.querySelector('[data-kb-scaler]');
      const read = d.querySelector('[data-kb-read]');
      const soundBtn = d.querySelector('[data-kb-sound]');
      const btns = Array.from(d.querySelectorAll('.rv-kb-btn'));
      const btnMap = new Map(btns.map((b) => [b.dataset.kc, b]));
      let themeName = 'crimson';
      let soundOn = true;
      let audioCtx = null;

      function ensureAudio() {
        if (!audioCtx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
          try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
        }
        return audioCtx;
      }

      function applyTheme(name) {
        themeName = name;
        const th = KB_THEMES[name] || KB_THEMES.crimson;
        btns.forEach((b) => {
          const kc = b.dataset.kc;
          const slot = th.accentKeys.has(kc) ? 'accent' : (th.darkKeys.has(kc) ? 'dark' : 'light');
          const c = th[slot];
          b.style.setProperty('--kbg', c.bg);
          b.style.setProperty('--kfg', c.fg);
        });
        d.querySelectorAll('[data-kb-theme]').forEach((t) => t.classList.toggle('is-on', t.dataset.kbTheme === name));
      }

      function fitScale() {
        const w = stage.clientWidth || 840;
        const target = Math.min(1.06, Math.max(0.22, (w - 16) / 832));
        scaler.style.transform = `scale(${target.toFixed(4)})`;
        stage.style.height = `${Math.round(332 * target + 24)}px`;
      }

      function pressVisual(code, from) {
        const b = btnMap.get(code);
        if (!b) return;
        const was = b.classList.contains('is-pressed');
        b.classList.add('is-pressed');
        if (!was) {
          if (soundOn) kbPlayThock(ensureAudio(), code === 'Space' || code === 'Enter' || code === 'Backspace');
          const label = code.replace(/^Key|^Digit/, '');
          read.textContent = `${label} · ${from}`;
          out(`mechanical_keyboard: ${code} down (${from})`);
        }
      }
      function releaseVisual(code) {
        const b = btnMap.get(code);
        if (b) b.classList.remove('is-pressed');
      }

      btns.forEach((b) => {
        const kc = b.dataset.kc;
        b.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          try { b.setPointerCapture(e.pointerId); } catch (_) {}
          pressVisual(kc, 'click');
        });
        b.addEventListener('pointerup', () => releaseVisual(kc));
        b.addEventListener('pointercancel', () => releaseVisual(kc));
        b.addEventListener('pointerleave', () => releaseVisual(kc));
      });

      const onKeyDown = (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (btnMap.has(e.code)) pressVisual(e.code, 'key');
      };
      const onKeyUp = (e) => {
        if (btnMap.has(e.code)) releaseVisual(e.code);
      };
      const onBlur = () => btns.forEach((b) => b.classList.remove('is-pressed'));

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      window.addEventListener('resize', fitScale);

      d.querySelectorAll('[data-kb-theme]').forEach((t) => {
        t.addEventListener('click', () => {
          applyTheme(t.dataset.kbTheme);
          out(`mechanical_keyboard: theme="${themeName}"`);
        });
      });
      soundBtn.addEventListener('click', () => {
        soundOn = !soundOn;
        soundBtn.classList.toggle('is-on', soundOn);
        soundBtn.textContent = `Sound: ${soundOn ? 'On' : 'Off'}`;
      });

      applyTheme('crimson');
      requestAnimationFrame(fitScale);
      setTimeout(fitScale, 120);

      return finish(d, () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('resize', fitScale);
        if (audioCtx && audioCtx.close) { try { audioCtx.close(); } catch (_) {} }
      });
    }
  };

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {
    glass_folder_cards,
    collapsible_sidebar,
    widget_grid,
    calendar_grid,
    folder_stack,
    terminal_window,
    code_diff,
    empty_state,
    mechanical_keyboard
  });
})();
