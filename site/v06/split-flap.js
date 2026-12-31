/* SerumUI — Split-Flap Board.
   Mechanical airport-board characters on a horizontal hinge: the top flap of
   the old glyph falls 0→-90°, then the bottom flap of the new glyph swings
   90→0° with a shadow and centre seam. */
(function (global) {
  'use strict';

  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·—: ';

  function makeCell(ch, w, h) {
    var el = document.createElement('span');
    el.className = 'v6-sf-cell';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.innerHTML =
      '<span class="v6-sf-half v6-sf-top"><i>' + ch + '</i></span>' +
      '<span class="v6-sf-half v6-sf-bottom"><i>' + ch + '</i></span>' +
      '<span class="v6-sf-half v6-sf-flap-top"><i>' + ch + '</i></span>' +
      '<span class="v6-sf-half v6-sf-flap-bottom"><i>' + ch + '</i></span>' +
      '<span class="v6-sf-hinge"></span>';
    var parts = {
      el: el,
      top: el.querySelector('.v6-sf-top i'),
      bottom: el.querySelector('.v6-sf-bottom i'),
      flapTop: el.querySelector('.v6-sf-flap-top'),
      flapTopI: el.querySelector('.v6-sf-flap-top i'),
      flapBottom: el.querySelector('.v6-sf-flap-bottom'),
      flapBottomI: el.querySelector('.v6-sf-flap-bottom i'),
      current: ch,
      queued: null,
      busy: false,
      t1: 0,
      t2: 0
    };
    return parts;
  }

  function flip(cell, next, speed) {
    next = next || ' ';
    if (cell.busy) { cell.queued = next; return; }
    if (cell.current === next) return;
    cell.busy = true;
    var dur = speed || 170;
    cell.flapTopI.textContent = cell.current;
    cell.flapBottomI.textContent = next;
    cell.flapTop.style.transition = 'none';
    cell.flapBottom.style.transition = 'none';
    cell.flapTop.style.transform = 'rotateX(0deg)';
    cell.flapBottom.style.transform = 'rotateX(90deg)';
    cell.flapTop.classList.add('active');
    cell.flapBottom.classList.add('active');
    // Force layout before transitioning.
    void cell.flapTop.offsetWidth;
    cell.flapTop.style.transition = 'transform ' + dur + 'ms cubic-bezier(.45,.05,.55,.95)';
    cell.flapTop.style.transform = 'rotateX(-90deg)';
    cell.t1 = setTimeout(function () {
      cell.top.textContent = next;
      cell.flapBottom.style.transition = 'transform ' + dur + 'ms cubic-bezier(.45,.05,.55,.95)';
      cell.flapBottom.style.transform = 'rotateX(0deg)';
      cell.t2 = setTimeout(function () {
        cell.bottom.textContent = next;
        cell.flapTop.classList.remove('active');
        cell.flapBottom.classList.remove('active');
        cell.flapTop.style.transition = 'none';
        cell.flapBottom.style.transition = 'none';
        cell.current = next;
        cell.busy = false;
        if (cell.queued !== null && cell.queued !== next) {
          var q = cell.queued; cell.queued = null; flip(cell, q, dur);
        } else cell.queued = null;
      }, dur);
    }, dur);
  }

  function rowOf(host, label, cells, width, height, accent) {
    var row = document.createElement('div');
    row.className = 'v6-sf-row' + (accent ? ' accent' : '');
    var tag = document.createElement('span');
    tag.className = 'v6-sf-tag';
    tag.textContent = label;
    var chars = document.createElement('span');
    chars.className = 'v6-sf-chars';
    row.appendChild(tag);
    row.appendChild(chars);
    host.appendChild(row);
    return chars;
  }

  function mount(host, options) {
    var opts = Object.assign({
      width: 30,
      height: 44,
      speed: 170,
      onStatus: null
    }, options || {});
    var cw = opts.width, ch = opts.height, speed = opts.speed;
    host.innerHTML = '<div class="v6-sf">' +
      '<div class="v6-sf-head"><span>DEPARTURES · SERUM STATION</span><span class="v6-sf-clock" id="v6SfClock">00:00:00</span></div>' +
      '<div class="v6-sf-rows" id="v6SfRows"></div>' +
      '<div class="v6-sf-foot"><span>SPLIT-FLAP · 3D HINGE</span><span>ON TIME</span></div>' +
      '</div>';
    var rowsHost = host.querySelector('#v6SfRows');
    var clockEl = host.querySelector('#v6SfClock');

    var defs = [
      { tag: 'SERUMUI', text: 'CRIMSON NOCTURNE', accent: true },
      { tag: 'BLOOD  ', text: '0.0.25 RELEASE   ' },
      { tag: 'REGISTRY', text: 'READY  ·  ON TIME' }
    ];
    var rows = defs.map(function (d, idx) {
      var container = rowOf(rowsHost, d.tag, null, cw, ch, d.accent);
      var cells = [];
      for (var i = 0; i < d.text.length; i++) {
        var c = makeCell(d.text[i] === ' ' ? ' ' : d.text[i], cw, ch);
        container.appendChild(c.el);
        cells.push(c);
      }
      return { cells: cells, text: d.text };
    });
    // Digital clock row.
    var clockRow = rowOf(rowsHost, 'LOCAL  ', null, cw, ch, false);
    var clockCells = [];
    for (var ci = 0; ci < 8; ci++) {
      var cc = makeCell('0', cw, ch);
      clockRow.appendChild(cc.el);
      clockCells.push(cc);
    }

    function setRow(row, text) {
      var s = String(text);
      for (var i = 0; i < row.cells.length; i++) {
        var next = s[i] === undefined ? ' ' : s[i].toUpperCase();
        flip(row.cells[i], next, speed);
      }
      row.text = s;
    }

    var timer = 0;
    var disposed = false;
    function tickClock() {
      if (disposed) return;
      var d = new Date();
      var str = [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) {
        return String(n).padStart(2, '0');
      }).join(':');
      clockEl.textContent = str;
      for (var i = 0; i < clockCells.length; i++) flip(clockCells[i], str[i], speed);
    }
    tickClock();
    timer = setInterval(tickClock, 1000);

    function scramble() {
      var words = ['ARTERIAL LIGHT  ', 'SLATE LAB       ', 'EMBER PACK      ', 'PLASMA NORD     ', 'HIGH CONTRAST   '];
      var w = words[Math.floor(Math.random() * words.length)];
      rows.forEach(function (r, i) {
        var s = i === 0 ? w : r.text;
        for (var j = 0; j < r.cells.length; j++) {
          if (s[j] === ' ') continue;
          var g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          flip(r.cells[j], g, 95);
        }
      });
      setTimeout(function () {
        setRow(rows[0], w);
        rows.forEach(function (r, i) { if (i > 0) setRow(r, r.text); });
      }, 320);
      if (opts.onStatus) opts.onStatus('scrambled', w.trim());
    }

    return {
      scramble: scramble,
      setRow: function (i, text) { if (rows[i]) setRow(rows[i], text); },
      dispose: function () {
        disposed = true;
        clearInterval(timer);
        rows.forEach(function (r) { r.cells.forEach(function (c) { clearTimeout(c.t1); clearTimeout(c.t2); }); });
        clockCells.forEach(function (c) { clearTimeout(c.t1); clearTimeout(c.t2); });
      }
    };
  }

  global.SerumSplitFlap = { mount: mount };
})(window);
