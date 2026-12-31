/* SerumUI — Round 09 demo: Glide Select
 * Ported from React Bits (GlideSelect) via reactbits.dev (MIT).
 * A select whose menu pops from the triggered corner and whose highlight
 * pill glides between rows as the pointer moves or as you scrub by dragging
 * across the list. Full keyboard + typeahead support. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var CHEVRON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var TICK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.6 4.4 4.4L19 7.4"/></svg>';
  var SIZES = { sm: { chip: 32, row: 28, font: 12 }, md: { chip: 38, row: 34, font: 13 }, lg: { chip: 44, row: 40, font: 14 } };
  var GAP = 1, MENU_GAP = 6, POP_MS = 180, POP_OUT = 120;

  function optionHTML(it, i, selected, menuId) {
    return '<div class="v9-gs-option" role="option" id="' + menuId + '-' + i + '" data-index="' + i + '" aria-selected="' + (i === selected ? 'true' : 'false') + '">' +
      '<span class="v9-gs-name">' + it.label + '</span>' +
      (it.tag ? '<span class="v9-gs-tag">' + it.tag + '</span>' : '') +
      '<span class="v9-gs-check"' + (i === selected ? ' data-on' : '') + ' aria-hidden="true">' + TICK + '</span>' +
    '</div>';
  }
  function selectHTML(key, label, options, selected, menuWidth, size) {
    var opts = '';
    for (var i = 0; i < options.length; i++) opts += optionHTML(options[i], i, selected, 'v9-gs-' + key + '-list');
    return '<div class="v9-gs" data-gs="' + key + '" data-size="' + (size || 'md') + '" style="--gs-menu-w:' + menuWidth + 'px">' +
      '<button type="button" class="v9-gs-trigger" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="v9-gs-' + key + '-list" aria-label="' + label + '" data-gs-trigger>' +
        '<span class="v9-gs-label" data-gs-label>' + options[selected].label + '</span>' +
        '<span class="v9-gs-chevron">' + CHEVRON + '</span>' +
      '</button>' +
      '<div class="v9-gs-menu" data-gs-menu data-side="bottom" data-align="left" hidden>' +
        '<div class="v9-gs-list" id="v9-gs-' + key + '-list" role="listbox" aria-label="' + label + '" data-gs-list>' +
          '<span class="v9-gs-pill" data-gs-pill aria-hidden="true"></span>' + opts +
        '</div>' +
      '</div>' +
    '</div>';
  }

  window.V04_DEMOS.glide_select = {
    html: function () {
      var plans = [
        { label: 'Starter' }, { label: 'Studio', tag: 'Popular' }, { label: 'Scale', tag: 'Teams' }, { label: 'Enterprise' }
      ];
      var regions = [
        { label: 'Frankfurt', tag: 'EU' }, { label: 'Virginia', tag: 'US' }, { label: 'Singapore', tag: 'APAC' }, { label: 'Mumbai', tag: 'IN' }
      ];
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-ctl-scene v9-gs-scene">' +
            '<div class="v9-gs-panel">' +
              '<div class="v9-gs-field"><span>Plan</span>' + selectHTML('plan', 'Plan', plans, 1, 224, 'md') + '</div>' +
              '<div class="v9-gs-field"><span>Region</span>' + selectHTML('region', 'Region', regions, 0, 208, 'md') + '</div>' +
              '<div class="v9-gs-summary"><i></i><span>Deploying <b data-gs-plan>Studio</b> to <b data-gs-region>Frankfurt</b></span></div>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Glide select controls">' +
            '<span class="v9-dock-label">Glide select</span>' +
            '<button type="button" data-act="size">Size: Md</button>' +
            '<button type="button" data-act="cycle">Cycle plan</button>' +
            '<button type="button" data-act="flip">Menu: Bottom</button>' +
          '</div>' +
          '<p class="v9-hint">Open a select, then glide the pointer down the list — or press and drag across the rows to scrub and release to pick. Type a letter to jump; <kbd class="v9-kbd">Esc</kbd> closes.</p>' +
          '<p class="v9-readout" data-out>glide_select · Studio / Frankfurt</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var reduce = V.reduced();
      var planOut = root.querySelector('[data-gs-plan]');
      var regionOut = root.querySelector('[data-gs-region]');
      var sizeBtn = root.querySelector('[data-act="size"]');
      var cycleBtn = root.querySelector('[data-act="cycle"]');
      var flipBtn = root.querySelector('[data-act="flip"]');
      var curSize = 'md', placement = 'bottom';
      var selects = [];
      var alive = true;

      function syncSummary() {
        planOut.textContent = selects[0].label();
        regionOut.textContent = selects[1].label();
      }
      function setSize(size) {
        curSize = size;
        var S = SIZES[size];
        selects.forEach(function (s) {
          s.el.setAttribute('data-size', size);
          s.el.style.setProperty('--gs-chip', S.chip + 'px');
          s.el.style.setProperty('--gs-row', S.row + 'px');
          s.el.style.setProperty('--gs-font', S.font + 'px');
          s.step = S.row + GAP;
        });
      }
      function setPlacement(p) {
        selects.forEach(function (s) { s.placement = p; });
      }

      function makeSelect(el, cfg) {
        var trigger = el.querySelector('[data-gs-trigger]');
        var labelEl = el.querySelector('[data-gs-label]');
        var menu = el.querySelector('[data-gs-menu]');
        var list = el.querySelector('[data-gs-list]');
        var pill = el.querySelector('[data-gs-pill]');
        var options = Array.prototype.slice.call(el.querySelectorAll('.v9-gs-option'));
        var S = SIZES[curSize];
        var obj = { el: el, step: S.row + GAP, placement: placement, label: function () { return cfg.options[selected] ? cfg.options[selected].label : ''; } };
        var selected = cfg.selected, active = null, phase = 'closed', instant = false, scrub = null, closeTimer = 0, swapTimer = 0;

        function positionPill(duration) {
          pill.style.transitionDuration = duration;
          if (active === null) {
            pill.style.opacity = '0';
            return;
          }
          var jump = instant || pill.style.opacity !== '1';
          pill.style.transitionDuration = jump ? '0ms, 150ms' : '';
          pill.style.transform = 'translateY(' + (active * obj.step) + 'px)';
          pill.style.opacity = '1';
          instant = false;
          list.toggleAttribute('data-live', active !== null);
          trigger.setAttribute('aria-activedescendant', active !== null ? menu.id + '-' + active : '');
          options.forEach(function (o, i) { o.style.transform = ''; });
          var sel = options[selected];
          if (sel) sel.style.transform = '';
        }
        function computeSide() {
          var r = el.getBoundingClientRect();
          var need = menu.offsetHeight + MENU_GAP;
          var side = obj.placement;
          if (obj.placement === 'bottom' && r.bottom + need > window.innerHeight) side = 'top';
          else if (obj.placement === 'top' && r.top - need < 0) side = 'bottom';
          menu.setAttribute('data-side', side);
          el.style.setProperty('--gs-origin', (side === 'bottom' ? 'top' : 'bottom') + ' left');
        }
        function applyActive() {
          if (active === null) { positionPill(); return; }
          positionPill();
          trigger.setAttribute('aria-activedescendant', options[active] ? options[active].id : '');
        }
        function open(viaKey) {
          if (!cfg.options.length) return;
          clearTimeout(closeTimer);
          instant = viaKey;
          active = selected >= 0 ? selected : viaKey ? 0 : null;
          phase = 'open';
          menu.hidden = false;
          trigger.setAttribute('aria-expanded', 'true');
          computeSide();
          menu.style.transitionDuration = instant ? '0ms' : '';
          menu.setAttribute('data-state', 'closed');
          void menu.offsetHeight;
          menu.setAttribute('data-state', 'open');
          pill.style.transition = 'none';
          pill.style.transform = 'translateY(' + (Math.max(0, selected) * obj.step) + 'px)';
          pill.style.opacity = '0';
          void pill.offsetHeight;
          pill.style.transition = '';
          list.toggleAttribute('data-live', active !== null);
          applyActive();
          if (out) out('glide_select → ' + cfg.key + ' open');
        }
        function close(mode) {
          active = null;
          pill.style.opacity = '0';
          list.removeAttribute('data-live');
          trigger.setAttribute('aria-expanded', 'false');
          trigger.removeAttribute('aria-activedescendant');
          clearTimeout(closeTimer);
          if (mode === 'instant') {
            phase = 'closed';
            menu.hidden = true;
            return;
          }
          menu.style.transitionDuration = '';
          menu.setAttribute('data-state', 'closed');
          phase = 'closing';
          closeTimer = setTimeout(function () {
            if (!alive) return;
            phase = 'closed';
            menu.hidden = true;
          }, POP_OUT + 20);
        }
        function pick(i, viaKey) {
          var it = cfg.options[i];
          if (!it) { close('instant'); return; }
          if (it.value !== cfg.value || i !== selected) {
            var changed = i !== selected;
            cfg.value = it.value;
            selected = i;
            labelEl.textContent = it.label;
            labelEl.removeAttribute('data-empty');
            options.forEach(function (o, j) {
              o.setAttribute('aria-selected', j === i ? 'true' : 'false');
              var chk = o.querySelector('.v9-gs-check');
              if (j === i) chk.setAttribute('data-on', ''); else chk.removeAttribute('data-on');
            });
            if (changed) {
              el.setAttribute('data-swap', '');
              clearTimeout(swapTimer);
              swapTimer = setTimeout(function () { el.removeAttribute('data-swap'); }, 200);
              cfg.onPick(it, i);
            }
          }
          close(viaKey ? 'instant' : 'pop');
          try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
        }
        function typeahead(from, ch) {
          var c = ch.toLowerCase(), n = cfg.options.length;
          for (var k = 1; k <= n; k++) {
            var i = (from + k) % n;
            if (cfg.options[i].label.toLowerCase().indexOf(c) === 0) return i;
          }
          return from;
        }
        function onTriggerPointerDown(e) {
          if (e.button !== 0) return;
          try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
          if (phase === 'open') close('pop');
          else open(false);
        }
        function onTriggerClick(e) {
          if (e.detail !== 0) return;
          if (phase === 'open') close('instant');
          else open(true);
        }
        function onTriggerKey(e) {
          var k = e.key, n = cfg.options.length;
          var cur = active !== null ? active : Math.max(0, selected);
          if (phase !== 'open') {
            if (k === 'Enter' || k === ' ' || k === 'ArrowDown' || k === 'ArrowUp') {
              e.preventDefault();
              open(true);
            }
            return;
          }
          function go(i) {
            e.preventDefault();
            instant = true;
            active = Math.min(n - 1, Math.max(0, i));
            applyActive();
          }
          if (k === 'ArrowDown' || k === 'ArrowUp') go(active === null ? cur : cur + (k === 'ArrowDown' ? 1 : -1));
          else if (k === 'Home' || k === 'End') go(k === 'Home' ? 0 : n - 1);
          else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(cur, true); }
          else if (k === 'Escape' || k === 'Tab') {
            if (k === 'Escape') e.preventDefault();
            close('instant');
          } else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) go(typeahead(cur, k));
        }
        function rowAt(clientY) {
          if (!scrub) return null;
          var i = Math.floor((clientY - scrub.top) / obj.step);
          return i >= 0 && i < cfg.options.length ? i : null;
        }
        function onListDown(e) {
          if (scrub || e.button !== 0 || !e.isPrimary) return;
          e.preventDefault();
          try { list.setPointerCapture(e.pointerId); } catch (err) {}
          scrub = { id: e.pointerId, top: list.getBoundingClientRect().top };
          instant = true;
          active = rowAt(e.clientY);
          applyActive();
        }
        function onListMove(e) {
          if (!scrub || scrub.id !== e.pointerId) return;
          var i = rowAt(e.clientY);
          if (i !== active) { active = i; instant = true; applyActive(); }
        }
        function onListUp(e) {
          if (!scrub || scrub.id !== e.pointerId) return;
          var i = e.type === 'pointerup' ? rowAt(e.clientY) : null;
          scrub = null;
          if (i !== null) pick(i, false);
        }
        function onListOver(e) {
          if (e.pointerType === 'touch' || scrub) return;
          var row = e.target.closest ? e.target.closest('[data-index]') : null;
          if (!row) return;
          var i = Number(row.getAttribute('data-index'));
          if (i !== active) {
            instant = pill.style.opacity !== '1';
            active = i;
            applyActive();
          }
        }
        function onListLeave() {
          if (!scrub) { active = null; applyActive(); }
        }
        function onDocDown(e) {
          if (phase === 'closed') return;
          if (!el.contains(e.target)) close('pop');
        }
        function onOptionClick(e) {
          if (e.detail === 0) pick(Number(e.currentTarget.getAttribute('data-index')), true);
        }

        trigger.addEventListener('pointerdown', onTriggerPointerDown);
        trigger.addEventListener('click', onTriggerClick);
        trigger.addEventListener('keydown', onTriggerKey);
        list.addEventListener('pointerdown', onListDown);
        list.addEventListener('pointermove', onListMove);
        list.addEventListener('pointerup', onListUp);
        list.addEventListener('pointercancel', onListUp);
        list.addEventListener('lostpointercapture', onListUp);
        list.addEventListener('pointerover', onListOver);
        list.addEventListener('pointerleave', onListLeave);
        options.forEach(function (o) { o.addEventListener('click', onOptionClick); });
        document.addEventListener('pointerdown', onDocDown, true);

        obj.open = function () { if (phase !== 'open') open(true); };
        obj.close = function () { if (phase !== 'closed') close('instant'); };
        obj.pick = function (i) { pick(i, false); };
        obj.setDisabled = function (d) { trigger.disabled = !!d; if (d) el.setAttribute('data-disabled', ''); else el.removeAttribute('data-disabled'); if (d) close('instant'); };
        obj.destroy = function () {
          alive = false;
          clearTimeout(closeTimer);
          clearTimeout(swapTimer);
          document.removeEventListener('pointerdown', onDocDown, true);
        };
        return obj;
      }

      var cfgs = [
        {
          key: 'plan', selected: 1, value: 'studio', options: [{ label: 'Starter', value: 'starter' }, { label: 'Studio', value: 'studio', tag: 'Popular' }, { label: 'Scale', value: 'scale', tag: 'Teams' }, { label: 'Enterprise', value: 'enterprise' }],
          onPick: function (it) { out('glide_select · plan ' + it.label.toLowerCase()); }
        },
        {
          key: 'region', selected: 0, value: 'fra', options: [{ label: 'Frankfurt', value: 'fra', tag: 'EU' }, { label: 'Virginia', value: 'iad', tag: 'US' }, { label: 'Singapore', value: 'sin', tag: 'APAC' }, { label: 'Mumbai', value: 'bom', tag: 'IN' }],
          onPick: function (it) { out('glide_select · region ' + it.label.toLowerCase()); }
        }
      ];
      var els = Array.prototype.slice.call(root.querySelectorAll('[data-gs]'));
      cfgs.forEach(function (c, i) { c.onPick = c.onPick; selects.push(makeSelect(els[i], c)); });
      selects.forEach(function (s) { s.setDisabled = s.setDisabled; });

      function onSize() {
        var order = ['sm', 'md', 'lg'], names = ['Sm', 'Md', 'Lg'];
        curSize = order[(order.indexOf(curSize) + 1) % order.length];
        sizeBtn.textContent = 'Size: ' + names[order.indexOf(curSize)];
        sizeBtn.classList.toggle('on', curSize !== 'md');
        selects.forEach(function (s) { s.close(); });
        setSize(curSize);
        if (out) out('glide_select → size ' + curSize);
      }
      function onCycle() {
        var next = (selects[0].indexNow() + 1) % cfgs[0].options.length;
        selects[0].pick(next);
        syncSummary();
      }
      function onFlip() {
        placement = placement === 'bottom' ? 'top' : 'bottom';
        flipBtn.textContent = 'Menu: ' + (placement === 'bottom' ? 'Bottom' : 'Top');
        flipBtn.classList.toggle('on', placement === 'top');
        selects.forEach(function (s) { s.close(); });
        setPlacement(placement);
        if (out) out('glide_select → menu ' + placement);
      }
      // expose index for cycle
      selects.forEach(function (s, i) {
        s.indexNow = function () { return cfgs[i].options.findIndex(function (o) { return o.value === cfgs[i].value; }); };
      });
      sizeBtn.addEventListener('click', onSize);
      cycleBtn.addEventListener('click', onCycle);
      flipBtn.addEventListener('click', onFlip);

      return function cleanup() {
        alive = false;
        selects.forEach(function (s) { s.destroy(); });
      };
    }
  };
})();
