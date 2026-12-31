/* SerumUI — previews of the picture components: carousels, a colour picker, a player, a QR code, a heart and a plan. */
(function () {
  'use strict';
  var here = document.currentScript.src;
  var V = '?v=12';

  var PHOTOS = [
    ['dunes', 'Red dunes', 'The last light on a desert.'],
    ['lily', 'White lily', 'Open for one morning.'],
    ['bridge', 'Night bridge', 'A city on the far side of the water.'],
    ['cup', 'First cup', 'Coffee on a red table.'],
    ['fog', 'Into the fog', 'A track that ends among the trees.'],
    ['clock', 'Half past twelve', 'An old face that still keeps time.'],
    ['boat', 'Red boat', 'Alone on green water.'],
    ['blossom', 'Blossom', 'Two weeks in spring.']
  ].map(function (s) {
    return { image: new URL('../assets/photos/' + s[0] + '.webp', here).href, title: s[1], text: s[2] };
  });

  // Outlines on a 24 by 24 grid.
  var ORGANS = {
    from: [
      { title: 'Mail', icon: 'M3 6h18v12H3z M3 7l9 7 9-7' },
      { title: 'Files', icon: 'M3 6h6l2 2.5h10V19H3z' },
      { title: 'Chat', icon: 'M4 5h16v11h-9l-5 4v-4H4z' }
    ],
    to: [
      { title: 'Reports', icon: 'M6 3h8l4 4v14H6z M9 17v-3 M12 17v-6 M15 17v-4' },
      { title: 'Calendar', icon: 'M4 6h16v14H4z M4 10.5h16 M8 3v5 M16 3v5' },
      { title: 'Alerts', icon: 'M6 17V11a6 6 0 0 1 12 0v6l2 1.5H4z M10 21h4' }
    ]
  };

  var TASKS = [
    { id: 'taste', title: 'Taste the brief', text: 'Find out what the client is really after.', open: true, parts: [
      { title: 'Talk to the client', text: 'An hour, and no slides.', status: 'done', tools: ['calendar', 'notes'] },
      { title: 'Read the old plans', text: 'Everything from the last two years.', status: 'working', tools: ['files', 'browser'] },
      { title: 'Write it on one page', text: 'If it takes two, it is not clear yet.', status: 'stuck', tools: ['editor'] }
    ] },
    { id: 'bones', title: 'Set the bones', text: 'The parts and how they hang together.', parts: [
      { title: 'Name every part', text: 'One name each, used everywhere.', status: 'waiting', tools: ['whiteboard'] },
      { title: 'Draw how blood flows', text: 'Where data comes from and where it goes.', status: 'waiting', tools: ['diagrams'] }
    ] },
    { id: 'plan', title: 'Plan the operation', text: 'Who does what, and when.', needs: ['taste', 'bones'], parts: [
      { title: 'Share out the work', text: 'Nobody holds two knives.', status: 'waiting', tools: ['calendar'] },
      { title: 'List what can go wrong', text: 'And what we do when it does.', status: 'waiting', tools: ['notes'] }
    ] },
    { id: 'room', title: 'Prepare the room', text: 'Tools, tests and a clean table.', status: 'working' },
    { id: 'cut', title: 'Make the first cut', text: 'Something small that works from end to end.', needs: ['plan', 'room'], status: 'waiting' }
  ];

  var BOOKS = [
    { title: 'Macbeth', author: 'William Shakespeare', year: 1623, color: '#6f1119', thick: 0.105,
      text: 'When shall we three meet again? In thunder, lightning, or in rain?' },
    { title: 'Frankenstein', author: 'Mary Shelley', year: 1818, color: '#26343a', thick: 0.14,
      text: 'You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.' },
    { title: 'The Red Death', author: 'Edgar Allan Poe', year: 1842, color: '#a3161f', thick: 0.09,
      text: 'The “Red Death” had long devastated the country. No pestilence had ever been so fatal, or so hideous. Blood was its Avatar and its seal.' },
    { title: 'Carmilla', author: 'Sheridan Le Fanu', year: 1872, color: '#4b2a45', thick: 0.11,
      text: 'In Styria, we, though by no means magnificent people, inhabit a castle, or schloss.' },
    { title: 'Dracula', author: 'Bram Stoker', year: 1897, color: '#17110f', thick: 0.17,
      text: 'Left Munich at 8:35 P.M., on 1st May, arriving at Vienna early next morning.' },
    { title: 'Jekyll and Hyde', author: 'Robert Louis Stevenson', year: 1886, color: '#7a5a2b', thick: 0.1,
      text: 'Mr. Utterson the lawyer was a man of a rugged countenance that was never lighted by a smile.' },
    { title: 'The Tell-Tale Heart', author: 'Edgar Allan Poe', year: 1843, color: '#39402c', thick: 0.12,
      text: 'True! Nervous, very, very dreadfully nervous I had been and am; but why will you say that I am mad?' },
    { title: 'The Turn of the Screw', author: 'Henry James', year: 1898, color: '#1f3247', thick: 0.13,
      text: 'The story had held us, round the fire, sufficiently breathless.' }
  ];

  function pills(name, items) {
    return '<div class="ps-pills" role="group" aria-label="' + name + '">' + items.map(function (t, i) {
      return '<button class="ps-pill' + (i ? '' : ' on') + '" aria-pressed="' + !i + '" data-' + name.toLowerCase() + '="' + i + '">' + t + '</button>';
    }).join('') + '</div>';
  }

  /** A palette colour as the canvas text needs it. */
  function color(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  /** `spec.open(module)` is its function, and `spec.options(look)` what goes with it beside the wasm and the backend. */
  function demo(spec) {
    var words = spec.steps || ['Previous', 'Next'];
    function html() {
      return '<div class="stage-inner ps-root ps-bleed" id="d">' +
        '<div class="ps-panel gpu-panel picture-panel" style="height:min(560px,78vh)"></div>' +
        '<div class="ps-controls">' + (spec.looks ? pills('Look', spec.looks) : '') + (spec.tops ? pills('Style', spec.tops) : '') + pills('Backend', ['Auto', 'WebGPU', 'WebGL2']) +
        '<span class="ps-grow"></span><button class="ps-btn" data-step="-1">' + words[0] + '</button><button class="ps-btn" data-step="1">' + words[1] + '</button></div>' +
        '<div class="ps-out">' + spec.hint + '</div></div>';
    }
    function mount(root) {
      var gone = false, view = null, turn = 0, look = 0, style = 0, backend = 0, panel = root.querySelector('.picture-panel');
      function start() {
        var mine = ++turn, options = spec.options(look, style);
        if (view) view.remove();
        view = root._gpu = null;
        panel.style.background = options.tints[0];
        panel.style.setProperty('--stage-page', options.tints[0]);
        panel.style.setProperty('--stage-ink', options.stageInk || color('--text'));
        panel.style.setProperty('--accent', options.tints[1]);
        import(new URL(spec.file + V, here).href).then(function (module) {
          if (gone || mine !== turn) return null;
          return module[spec.name](panel, Object.assign({
            wasm: new URL('serum_gpu.wasm' + V, here).href, backend: ['auto', 'webgpu', 'webgl2'][backend]
          }, options));
        }).then(function (v) {
          if (!v) return;
          if (gone || mine !== turn) v.remove(); else view = root._gpu = v;
        }).catch(function (error) { console.warn(error); panel.classList.add('is-fallback'); });
      }
      function choice(attr, set) {
        var all = root.querySelectorAll('[data-' + attr + ']');
        all.forEach(function (b, i) {
          b.onclick = function () {
            all.forEach(function (x, j) { x.classList.toggle('on', i === j); x.setAttribute('aria-pressed', String(i === j)); });
            set(i);
            start();
          };
        });
      }
      choice('look', function (i) { look = i; });
      // Changes the view that is there, so what it shows is kept.
      root.querySelectorAll('[data-style]').forEach(function (b, i, all) {
        b.onclick = function () {
          all.forEach(function (x, j) { x.classList.toggle('on', i === j); x.setAttribute('aria-pressed', String(i === j)); });
          style = i;
          if (view) spec.restyle(view, i);
        };
      });
      choice('backend', function (i) { backend = i; });
      root.querySelectorAll('[data-step]').forEach(function (b) { b.onclick = function () { if (view) view.step(+b.dataset.step * (spec.by || 1)); }; });
      start();
      return function () { gone = true; if (view) view.remove(); };
    }
    return { html: html, mount: mount };
  }

  function palette() { return [color('--bg'), color('--accent'), document.documentElement.classList.contains('is-light') ? '#ffffff' : color('--text')]; }

  window.V04_DEMOS = window.V04_DEMOS || {};
  window.V04_DEMOS.lens_carousel = demo({
    file: 'lens-carousel.js', name: 'lensCarousel', looks: ['Blood', 'Ice'],
    hint: 'drag or use the arrow keys, click a picture to open it, Escape to close',
    options: function (look) {
      return look ? { cards: PHOTOS, tints: ['#ffffff', '#009dff', '#ffffff'], stageInk: '#111111' } : { cards: PHOTOS, tints: palette() };
    }
  });
  window.V04_DEMOS.pulse_reel = demo({
    file: 'pulse-reel.js', name: 'pulseReel', hint: 'drag it fast and the heart races, click for a stronger beat',
    options: function () { return { cards: PHOTOS, tints: palette(), ink: color('--text'), soft: color('--muted') }; }
  });
  window.V04_DEMOS.blood_deck = demo({
    file: 'blood-deck.js', name: 'bloodDeck', hint: 'click or pull down to drop a page, click the pool to touch the blood',
    options: function () { var t = palette(); return { cards: PHOTOS, tints: [t[0], t[1], '#ffffff'] }; }
  });
  window.V04_DEMOS.double_helix = demo({
    file: 'double-helix.js', name: 'doubleHelix', hint: 'drag to turn it, click a picture to unzip the strands',
    options: function () { var t = palette(); return { cards: PHOTOS, tints: [t[0], t[1], color('--text')] }; }
  });
  window.V04_DEMOS.moon_dial = demo({
    file: 'moon-dial.js', name: 'moonDial', hint: 'drag up or down to turn it, click a picture to bring it forward, click the moon for an eclipse',
    options: function () { var t = palette(); return { cards: PHOTOS, tints: [t[0], t[1], '#f6ece6'] }; }
  });
  window.V04_DEMOS.blood_mixer = demo({
    file: 'blood-mixer.js', name: 'bloodMixer', steps: ['Remove a drop', 'Add a drop'],
    hint: 'drag a drop to change its colour, let it go on another to mix them, arrow keys move the picked one',
    options: function () { var t = palette(); return { colors: ['#c4101d', '#6d28d9', '#f59e0b'], tints: [t[0], t[1], '#ffffff'] }; }
  });
  window.V04_DEMOS.vein_player = demo({
    file: 'vein-player.js', name: 'veinPlayer', steps: ['Back 2 s', 'Skip 2 s'], by: 2,
    hint: 'click the film to pause it and the colour drains out, point at the vein to see it swell',
    options: function () {
      return { src: new URL('../assets/film/serum.webm', here).href, title: 'Eight still lives', autoplay: true, loop: true, stageInk: '#ffffff', tints: ['#050405', '#d8141f', '#ffece6'] };
    }
  });
  window.V04_DEMOS.clot_code = demo({
    file: 'clot-code.js', name: 'clotCode', tops: ['Clot', 'Beat', 'Drip', 'Vein'], steps: ['Let go', 'Show code'],
    hint: 'show the code and scan it, click it to knock the cells aside',
    options: function (look, style) {
      var t = palette();
      return { text: 'https://github.com/rishabhx29/serumui', arrival: ['clot', 'beat', 'drip', 'vein'][style], tints: [t[0], t[1], '#f8f0ea'] };
    },
    restyle: function (view, i) { view.setArrival(['clot', 'beat', 'drip', 'vein'][i]); }
  });
  window.V04_DEMOS.mitosis_row = demo({
    file: 'mitosis-row.js', name: 'mitosisRow', hint: 'drag, use the arrow keys or click a cell to grow it',
    options: function () { var t = palette(); return { cards: PHOTOS, tints: [t[0], t[1], '#fff1ea'] }; }
  });
  window.V04_DEMOS.circulation = demo({
    file: 'circulation.js', name: 'circulation', steps: ['Heal all', 'Race the heart'],
    hint: 'click a place to cut its vessel, click it again to heal it, click the heart to make it race',
    options: function () { var t = palette(); return { from: ORGANS.from, to: ORGANS.to, tints: [t[0], t[1], '#ffece6'] }; }
  });
  window.V04_DEMOS.drip_plan = demo({
    file: 'drip-plan.js', name: 'dripPlan', steps: ['Start again', 'Next step'],
    hint: 'click a vessel to move its task on, click a name to open it',
    options: function () { return { tasks: TASKS, tints: palette() }; }
  });
  window.V04_DEMOS.blood_library = demo({
    file: 'blood-library.js', name: 'bloodLibrary', hint: 'click a book, or use the arrow keys, Escape puts it back',
    options: function () { return { books: BOOKS, tints: palette() }; }
  });
})();
