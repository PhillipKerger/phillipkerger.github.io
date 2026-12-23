/* ==========================================================================
   Phillip Kerger — Windows 95 Desktop, Window Manager & Classic Applets
   ========================================================================== */
(function (global) {
  'use strict';

  var SECTIONS = {
    '/': {
      id: 'home',
      title: 'Phillip Kerger - Home',
      icon: 'home',
      address: 'C:\\Phillip\\Home.htm',
      status: 'UC Berkeley IEOR · Assistant Teaching Professor'
    },
    '/research/': {
      id: 'research',
      title: 'Research - Phillip Kerger',
      icon: 'research',
      address: 'C:\\Phillip\\Research.htm',
      status: 'Optimization, Algorithms & Quantum Computing'
    },
    '/preprints/': {
      id: 'preprints',
      title: 'Preprints - Phillip Kerger',
      icon: 'preprints',
      address: 'C:\\Phillip\\Preprints\\*',
      status: '10 hosted PDF manuscripts'
    },
    '/teaching/': {
      id: 'teaching',
      title: 'Teaching - Phillip Kerger',
      icon: 'teaching',
      address: 'C:\\Phillip\\Teaching.htm',
      status: 'Courses, Workshops, Awards & Teaching Assistantships'
    },
    '/cv/': {
      id: 'cv',
      title: 'Curriculum Vitae - Phillip Kerger',
      icon: 'cv',
      address: 'C:\\Phillip\\CV.doc',
      status: 'Short CV (Last updated Fall 2024)'
    },
    '/blog/': {
      id: 'blog',
      title: 'Blog & Writing - Phillip Kerger',
      icon: 'blog',
      address: 'C:\\Phillip\\Blog.htm',
      status: 'Medium & Substack essays'
    },
    '/research/abstracts-and-info/': {
      id: 'overviews',
      title: 'Abstracts & Mini-Overviews - Phillip Kerger',
      icon: 'overviews',
      address: 'C:\\Phillip\\Research\\Overviews\\',
      status: 'Paper abstracts and accessible overviews'
    }
  };

  var WALLPAPERS = [
    { id: 'teal', name: 'Classic Windows 96 Teal (Default)', preview: '#008080' },
    { id: 'clouds', name: 'Windows 96 Clouds', preview: 'linear-gradient(180deg,#4b8ec9,#c5e2f8)' },
    { id: 'berkeley', name: 'UC Berkeley Navy', preview: '#003262' },
    { id: 'forest', name: 'Classic Forest Green', preview: '#1c5742' },
    { id: 'midnight', name: 'Midnight Blue', preview: '#002a5c' },
    { id: 'bricks', name: 'Retro Red Bricks', preview: '#7b2c20' }
  ];

  // Subtle opt-in Web Audio API synthesizer for authentic 1995 clicks & HDD seek sounds
  var AudioFX = (function () {
    var enabled = false;
    var ctx = null;

    function ensureCtx() {
      if (!ctx && (global.AudioContext || global.webkitAudioContext)) {
        var Ctor = global.AudioContext || global.webkitAudioContext;
        ctx = new Ctor();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function playTone(freq, duration, type, gainVal, delay) {
      if (!enabled) return;
      var c = ensureCtx();
      if (!c) return;
      var now = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(gainVal || 0.03, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    return {
      isEnabled: function () { return enabled; },
      setEnabled: function (val) {
        enabled = !!val;
        return enabled;
      },
      toggle: function () {
        enabled = !enabled;
        return enabled;
      },
      click: function () {
        playTone(720, 0.025, 'triangle', 0.025, 0);
      },
      hddTick: function () {
        playTone(130 + Math.random() * 90, 0.016, 'square', 0.012, 0);
      },
      complete: function () {
        playTone(523.25, 0.15, 'sine', 0.04, 0);
        playTone(659.25, 0.15, 'sine', 0.04, 0.12);
        playTone(783.99, 0.32, 'sine', 0.045, 0.24);
      }
    };
  })();

  function normalizePath(href) {
    try {
      var u = new URL(href, global.location.origin);
      var p = u.pathname;
      if (p === '/index.html') return '/';
      if (p.endsWith('/index.html')) p = p.slice(0, -10);
      if (p.length > 1 && !p.endsWith('/') && p.indexOf('.') === -1) p += '/';
      return p;
    } catch (e) {
      return '/';
    }
  }

  function isInternalHtmlLink(anchor) {
    if (!anchor || !anchor.getAttribute) return false;
    var raw = anchor.getAttribute('href');
    if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('javascript:')) {
      return false;
    }
    var u;
    try {
      u = new URL(anchor.href, global.location.origin);
    } catch (e) {
      return false;
    }
    var sameSite =
      u.origin === global.location.origin ||
      u.hostname === 'phillipkerger.github.io';
    if (!sameSite) return false;

    var p = u.pathname.toLowerCase();
    // Leave PDFs, images, csv, and standalone lp-discovery app to browser navigation
    if (
      p.endsWith('.pdf') ||
      p.endsWith('.png') ||
      p.endsWith('.jpg') ||
      p.endsWith('.jpeg') ||
      p.endsWith('.csv') ||
      p.startsWith('/lp-discovery')
    ) {
      return false;
    }
    return true;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Crisp Win95 Caption Button Glyphs
  var CAPTION_SVG = {
    minimize: '<svg width="9" height="9" viewBox="0 0 9 9" shape-rendering="crispEdges"><rect x="1" y="6" width="6" height="2" fill="#000"/></svg>',
    maximize: '<svg width="9" height="9" viewBox="0 0 9 9" shape-rendering="crispEdges"><rect x="0" y="0" width="9" height="2" fill="#000"/><rect x="0" y="0" width="1" height="9" fill="#000"/><rect x="8" y="0" width="1" height="9" fill="#000"/><rect x="0" y="8" width="9" height="1" fill="#000"/></svg>',
    restore: '<svg width="9" height="9" viewBox="0 0 9 9" shape-rendering="crispEdges"><rect x="2" y="0" width="7" height="2" fill="#000"/><rect x="8" y="0" width="1" height="6" fill="#000"/><rect x="6" y="5" width="3" height="1" fill="#000"/><rect x="0" y="3" width="7" height="2" fill="#000"/><rect x="0" y="3" width="1" height="6" fill="#000"/><rect x="6" y="3" width="1" height="6" fill="#000"/><rect x="0" y="8" width="7" height="1" fill="#000"/></svg>',
    close: '<svg width="9" height="9" viewBox="0 0 9 9" shape-rendering="crispEdges"><path d="M1,1 L2,1 L4,3 L5,3 L7,1 L8,1 L8,2 L6,4 L6,5 L8,7 L8,8 L7,8 L5,6 L4,6 L2,8 L1,8 L1,7 L3,5 L3,4 L1,2 Z" fill="#000"/></svg>'
  };

  // ---------- Desktop Controller ----------
  function initDesktop() {
    var desktopEl = document.getElementById('win95-desktop');
    var windowsLayer = document.getElementById('windows-layer');
    var taskbarList = document.getElementById('taskbar-windows');
    var startBtn = document.getElementById('start-btn');
    var startMenu = document.getElementById('start-menu');
    var contextMenu = document.getElementById('desktop-context-menu');
    var clockEl = document.getElementById('tray-clock');
    var soundBtn = document.getElementById('tray-sound');
    var displayBtn = document.getElementById('tray-display');
    var modalBackdrop = document.getElementById('win95-modal-backdrop');
    var modalDialog = document.getElementById('win95-modal-dialog');
    var powerOverlay = document.getElementById('win95-power-overlay');
    var dosOverlay = document.getElementById('win95-dos-overlay');

    if (!desktopEl || !windowsLayer) return;

    var windows = {}; // id -> windowState
    var windowOrder = []; // ids in creation order
    var activeWindowId = null;
    var zCounter = 20;
    var cascadeIndex = 0;
    var pageCache = {};
    var recycleEmptied = false;

    // Load saved wallpaper
    var savedWall = 'teal';
    try {
      savedWall = global.localStorage.getItem('pk_w95_wallpaper') || 'teal';
    } catch (e) {}
    desktopEl.setAttribute('data-wallpaper', savedWall);

    if (global.Win95Icons) {
      global.Win95Icons.hydrate(document);
      global.Win95Icons.setFavicon('home');
    }

    // Live system tray clock
    function updateClock() {
      if (!clockEl) return;
      var now = new Date();
      var h = now.getHours();
      var m = now.getMinutes();
      var ampm = h >= 12 ? 'PM' : 'AM';
      var h12 = h % 12;
      if (h12 === 0) h12 = 12;
      clockEl.textContent = h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
      clockEl.title = now.toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
    updateClock();
    global.setInterval(updateClock, 15000);

    // Sound tray toggle — synced with Media Player (zanarkand.wav / riverlands.wav)
    function refreshSoundIcon() {
      if (!soundBtn || !global.Win95Icons) return;
      var musicPlaying = global.Win95Media && global.Win95Media.isPlaying();
      var track = global.Win95Media ? global.Win95Media.getTrack() : { file: 'zanarkand.wav' };
      var on = musicPlaying || AudioFX.isEnabled();
      soundBtn.innerHTML = global.Win95Icons.getSvg(on ? 'speaker' : 'speaker-muted', 16);
      soundBtn.title = musicPlaying
        ? ('Playing ' + track.file + ' (click to mute)')
        : ('Sound Muted (click to play ' + track.file + ')');
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    refreshSoundIcon();
    if (global.Win95Media) {
      global.Win95Media.subscribe(function (st) {
        AudioFX.setEnabled(st.status === 'playing');
        refreshSoundIcon();
      });
    }
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        if (global.Win95Media) {
          if (global.Win95Media.isPlaying()) {
            global.Win95Media.pause();
            AudioFX.setEnabled(false);
          } else {
            AudioFX.setEnabled(true);
            global.Win95Media.play();
          }
        } else {
          AudioFX.toggle();
        }
        refreshSoundIcon();
      });
    }
    if (displayBtn) {
      displayBtn.addEventListener('click', function () {
        AudioFX.click();
        openDisplayProperties();
      });
    }

    // ---------- Window Management Helpers ----------

    function isMobileView() {
      return global.innerWidth <= 780;
    }

    function computeWindowBounds(opts) {
      var dw = desktopEl.clientWidth || global.innerWidth;
      var dh = desktopEl.clientHeight || (global.innerHeight - 30);

      if (isMobileView()) {
        return { left: 4, top: 4, width: Math.max(280, dw - 8), height: Math.max(240, dh - 8) };
      }

      var maxW = opts.centered ? (dw - 28) : (dw - 210);
      var w = Math.min(opts.width || 880, maxW);
      var h = opts.height ? Math.min(opts.height, dh - 14) : Math.max(360, dh - 12);
      if (w < 460) w = Math.min(opts.width || 740, dw - 24);

      var baseLeft = dw >= 1020 ? 196 : Math.max(12, Math.floor((dw - w) / 2));
      var baseTop = opts.height ? Math.max(10, Math.floor((dh - h) / 2) - 4) : 6;

      if (opts.position === 'bottom-right') {
        baseLeft = Math.max(10, dw - w - 14);
        baseTop = Math.max(6, dh - h - 10);
      } else if (opts.centered) {
        baseLeft = Math.max(14, Math.floor((dw - w) / 2));
        baseTop = Math.max(6, Math.floor((dh - h) / 2));
      } else {
        var step = cascadeIndex % 6;
        cascadeIndex++;
        var offsetX = step * 26;
        var offsetY = step * 20;
        baseLeft = Math.min(dw - w - 12, baseLeft + offsetX);
        if (!opts.height && step > 0) {
          h = Math.max(360, dh - 12 - offsetY);
        }
        baseTop = Math.min(dh - h - 6, baseTop + offsetY);
      }

      return {
        left: Math.max(8, baseLeft),
        top: Math.max(6, baseTop),
        width: Math.max(320, w),
        height: Math.max(220, h)
      };
    }

    function renderTaskbar() {
      if (!taskbarList) return;
      taskbarList.innerHTML = '';
      for (var i = 0; i < windowOrder.length; i++) {
        var id = windowOrder[i];
        var win = windows[id];
        if (!win) continue;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'win95-taskbar-item' + (activeWindowId === id && !win.minimized ? ' is-active' : '');
        btn.setAttribute('data-taskbar-win', id);
        btn.title = win.title;
        var iconHtml = global.Win95Icons ? global.Win95Icons.getSvg(win.icon, 16) : '';
        btn.innerHTML = iconHtml + '<span class="win95-taskbar-item-text">' + escapeHtml(win.title) + '</span>';
        (function (winId) {
          btn.addEventListener('click', function () {
            AudioFX.click();
            closeStartMenu();
            var w = windows[winId];
            if (!w) return;
            if (activeWindowId === winId && !w.minimized) {
              minimizeWindow(winId);
            } else {
              restoreAndFocusWindow(winId);
            }
          });
        })(id);
        taskbarList.appendChild(btn);
      }
    }

    function syncHistoryForWindow(win, push) {
      if (!win || !win.urlPath) return;
      var current = normalizePath(global.location.pathname);
      document.title = win.title;
      if (current !== win.urlPath) {
        try {
          if (push) {
            global.history.pushState({ winPath: win.urlPath }, win.title, win.urlPath);
          } else {
            global.history.replaceState({ winPath: win.urlPath }, win.title, win.urlPath);
          }
        } catch (e) {}
      }
    }

    function focusWindow(id, pushHistory) {
      var target = windows[id];
      if (!target) return;
      zCounter++;
      target.el.style.zIndex = zCounter;
      target.minimized = false;
      target.el.classList.remove('is-minimized');

      for (var k in windows) {
        if (Object.prototype.hasOwnProperty.call(windows, k)) {
          windows[k].el.classList.toggle('is-active', k === id);
        }
      }
      activeWindowId = id;
      renderTaskbar();
      if (target.onFocus) {
        try { target.onFocus(); } catch (e) {}
      }
      if (target.urlPath) {
        syncHistoryForWindow(target, pushHistory !== false);
      }
    }

    function restoreAndFocusWindow(id) {
      focusWindow(id, true);
    }

    function minimizeWindow(id) {
      var win = windows[id];
      if (!win) return;
      win.minimized = true;
      win.el.classList.add('is-minimized');
      win.el.classList.remove('is-active');
      if (activeWindowId === id) {
        activeWindowId = null;
        focusTopRemaining();
      } else {
        renderTaskbar();
      }
    }

    function toggleMaximizeWindow(id) {
      var win = windows[id];
      if (!win || !win.maximizable) return;
      win.maximized = !win.maximized;
      win.el.classList.toggle('is-maximized', win.maximized);
      var maxBtn = win.el.querySelector('[data-action="maximize"]');
      if (maxBtn) {
        maxBtn.innerHTML = win.maximized ? CAPTION_SVG.restore : CAPTION_SVG.maximize;
        maxBtn.title = win.maximized ? 'Restore' : 'Maximize';
      }
    }

    function closeWindow(id) {
      var win = windows[id];
      if (!win) return;
      if (win.onDestroy) {
        try { win.onDestroy(); } catch (e) {}
      }
      if (win.el && win.el.parentNode) {
        win.el.parentNode.removeChild(win.el);
      }
      delete windows[id];
      windowOrder = windowOrder.filter(function (item) { return item !== id; });
      if (activeWindowId === id) {
        activeWindowId = null;
        focusTopRemaining();
      } else {
        renderTaskbar();
      }
    }

    function focusTopRemaining() {
      var bestId = null;
      var bestZ = -1;
      for (var k in windows) {
        if (Object.prototype.hasOwnProperty.call(windows, k)) {
          var w = windows[k];
          if (w.minimized) continue;
          var z = parseInt(w.el.style.zIndex || '0', 10);
          if (z > bestZ) {
            bestZ = z;
            bestId = k;
          }
        }
      }
      if (bestId) {
        focusWindow(bestId, false);
      } else {
        renderTaskbar();
      }
    }

    // ---------- Window Chrome Builder (Menu Bar, Toolbar, Drag & Resize) ----------

    function buildMenuBarHtml(winId) {
      return (
        '<div class="win95-menubar" data-menubar="' + escapeHtml(winId) + '">' +
          '<div class="win95-menu-item">' +
            '<button type="button" class="win95-menu-trigger"><u>F</u>ile</button>' +
            '<div class="win95-menu-dropdown">' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/">Open Home</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/research/">Open Research</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/preprints/">Open Preprints</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/teaching/">Open Teaching</button>' +
              '<div class="win95-dropdown-sep"></div>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="print">Print Page...</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="close">Close Window</button>' +
            '</div>' +
          '</div>' +
          '<div class="win95-menu-item">' +
            '<button type="button" class="win95-menu-trigger"><u>V</u>iew</button>' +
            '<div class="win95-menu-dropdown">' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="maximize">Maximize / Restore</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="minimize">Minimize to Taskbar</button>' +
              '<div class="win95-dropdown-sep"></div>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="display">Desktop Wallpaper...</button>' +
            '</div>' +
          '</div>' +
          '<div class="win95-menu-item">' +
            '<button type="button" class="win95-menu-trigger"><u>G</u>o</button>' +
            '<div class="win95-menu-dropdown">' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/">Home</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/research/">Research</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/preprints/">Preprints</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/teaching/">Teaching</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/cv/">Curriculum Vitae</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/blog/">Blog &amp; Writing</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="open:/research/abstracts-and-info/">Abstracts &amp; Mini-Overviews</button>' +
            '</div>' +
          '</div>' +
          '<div class="win95-menu-item">' +
            '<button type="button" class="win95-menu-trigger"><u>L</u>inks</button>' +
            '<div class="win95-menu-dropdown">' +
              '<a class="win95-dropdown-btn" href="https://ieor.berkeley.edu/" target="_blank" rel="noopener">UC Berkeley IEOR</a>' +
              '<a class="win95-dropdown-btn" href="https://scholar.google.com/citations?user=2HbfNloAAAAJ&hl=en" target="_blank" rel="noopener">Google Scholar</a>' +
              '<a class="win95-dropdown-btn" href="https://github.com/phillipkerger" target="_blank" rel="noopener">GitHub</a>' +
              '<a class="win95-dropdown-btn" href="https://www.linkedin.com/in/phillip-kerger-17222780" target="_blank" rel="noopener">LinkedIn</a>' +
              '<a class="win95-dropdown-btn" href="https://medium.com/@kerger.p" target="_blank" rel="noopener">Medium</a>' +
              '<a class="win95-dropdown-btn" href="https://pkerger.substack.com/?r=3isukr&utm_campaign=pub-share-checklist" target="_blank" rel="noopener">Substack</a>' +
            '</div>' +
          '</div>' +
          '<div class="win95-menu-item">' +
            '<button type="button" class="win95-menu-trigger"><u>T</u>ools</button>' +
            '<div class="win95-menu-dropdown">' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="games">Games (Slay the CLI, Snake...)</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="mediaplayer">Media Player</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="defrag">Disk Defragmenter...</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="notepad">Notepad (Reviewer 2.txt)</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="recycle">Recycle Bin</button>' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="display">Display Properties...</button>' +
            '</div>' +
          '</div>' +
          '<div class="win95-menu-item">' +
            '<button type="button" class="win95-menu-trigger"><u>H</u>elp</button>' +
            '<div class="win95-menu-dropdown">' +
              '<button type="button" class="win95-dropdown-btn" data-menu-cmd="about">About Phillip 96...</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function buildToolbarHtml(activePath) {
      var items = [
        { path: '/', label: 'Home', icon: 'home' },
        { path: '/research/', label: 'Research', icon: 'research' },
        { path: '/preprints/', label: 'Preprints', icon: 'preprints' },
        { path: '/teaching/', label: 'Teaching', icon: 'teaching' },
        { path: '/cv/', label: 'CV', icon: 'cv' },
        { path: '/blog/', label: 'Blog', icon: 'blog' }
      ];
      var html = '<div class="win95-toolbar">';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var isCurr = activePath === it.path;
        html +=
          '<button type="button" class="w95-btn w95-btn-sm' + (isCurr ? ' is-active-tool' : '') + '" data-nav-path="' + it.path + '">' +
            '<span data-w95-icon="' + it.icon + '" data-w95-size="14"></span>' +
            '<span>' + it.label + '</span>' +
          '</button>';
      }
      html +=
        '<span class="win95-toolbar-sep" aria-hidden="true"></span>' +
        '<button type="button" class="w95-btn w95-btn-sm" data-launch-app="defrag">' +
          '<span data-w95-icon="defrag" data-w95-size="14"></span>' +
          '<span>Defrag</span>' +
        '</button>' +
      '</div>';
      return html;
    }

    function wireWindowInteractions(win) {
      var el = win.el;
      var titlebar = el.querySelector('.win95-titlebar');

      el.addEventListener('pointerdown', function () {
        if (activeWindowId !== win.id) {
          focusWindow(win.id, !!win.urlPath);
        }
        closeStartMenu();
        closeContextMenu();
      });

      // Caption buttons
      var minBtn = el.querySelector('[data-action="minimize"]');
      var maxBtn = el.querySelector('[data-action="maximize"]');
      var closeBtn = el.querySelector('[data-action="close"]');
      if (minBtn) {
        minBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          AudioFX.click();
          minimizeWindow(win.id);
        });
      }
      if (maxBtn) {
        maxBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          AudioFX.click();
          toggleMaximizeWindow(win.id);
        });
      }
      if (closeBtn) {
        closeBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          AudioFX.click();
          closeWindow(win.id);
        });
      }

      // Titlebar double-click maximize/restore & drag
      if (titlebar) {
        titlebar.addEventListener('dblclick', function (e) {
          if (e.target.closest('.win95-caption-btn')) return;
          toggleMaximizeWindow(win.id);
        });

        titlebar.addEventListener('pointerdown', function (e) {
          if (e.button !== 0 || e.target.closest('.win95-caption-btn')) return;
          if (win.maximized || isMobileView()) return;

          var startX = e.clientX;
          var startY = e.clientY;
          var origLeft = el.offsetLeft;
          var origTop = el.offsetTop;

          function onMove(ev) {
            var dw = desktopEl.clientWidth || global.innerWidth;
            var dh = desktopEl.clientHeight || (global.innerHeight - 30);
            var nx = origLeft + (ev.clientX - startX);
            var ny = origTop + (ev.clientY - startY);
            // Clamp so titlebar always remains reachable
            nx = Math.max(-el.offsetWidth + 90, Math.min(dw - 90, nx));
            ny = Math.max(0, Math.min(dh - 28, ny));
            el.style.left = nx + 'px';
            el.style.top = ny + 'px';
          }

          function onUp() {
            global.removeEventListener('pointermove', onMove);
            global.removeEventListener('pointerup', onUp);
          }

          global.addEventListener('pointermove', onMove);
          global.addEventListener('pointerup', onUp);
        });
      }

      // Bottom-right corner resize handle
      var resizeHandle = el.querySelector('.win95-resize-handle');
      if (resizeHandle) {
        resizeHandle.addEventListener('pointerdown', function (e) {
          if (e.button !== 0 || win.maximized || isMobileView()) return;
          e.stopPropagation();
          var startX = e.clientX;
          var startY = e.clientY;
          var origW = el.offsetWidth;
          var origH = el.offsetHeight;

          function onMove(ev) {
            var dw = desktopEl.clientWidth || global.innerWidth;
            var dh = desktopEl.clientHeight || (global.innerHeight - 30);
            var nw = Math.max(320, Math.min(dw - el.offsetLeft, origW + (ev.clientX - startX)));
            var nh = Math.max(220, Math.min(dh - el.offsetTop, origH + (ev.clientY - startY)));
            el.style.width = nw + 'px';
            el.style.height = nh + 'px';
          }

          function onUp() {
            global.removeEventListener('pointermove', onMove);
            global.removeEventListener('pointerup', onUp);
          }

          global.addEventListener('pointermove', onMove);
          global.addEventListener('pointerup', onUp);
        });
      }

      // Window Menu Bar dropdowns
      var menuItems = el.querySelectorAll('.win95-menu-item');
      for (var m = 0; m < menuItems.length; m++) {
        (function (item) {
          var trigger = item.querySelector('.win95-menu-trigger');
          if (!trigger) return;
          trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            var wasOpen = item.classList.contains('is-open');
            closeWindowMenus(el);
            if (!wasOpen) item.classList.add('is-open');
          });
          item.addEventListener('mouseenter', function () {
            if (el.querySelector('.win95-menu-item.is-open')) {
              closeWindowMenus(el);
              item.classList.add('is-open');
            }
          });
        })(menuItems[m]);
      }

      el.addEventListener('click', function (e) {
        var cmdBtn = e.target.closest('[data-menu-cmd]');
        if (cmdBtn) {
          var cmd = cmdBtn.getAttribute('data-menu-cmd');
          closeWindowMenus(el);
          AudioFX.click();
          if (cmd.startsWith('open:')) {
            openSection(cmd.slice(5));
          } else if (cmd === 'print') {
            global.print();
          } else if (cmd === 'close') {
            closeWindow(win.id);
          } else if (cmd === 'maximize') {
            toggleMaximizeWindow(win.id);
          } else if (cmd === 'minimize') {
            minimizeWindow(win.id);
          } else if (cmd === 'games') {
            openGamesFolder();
          } else if (cmd === 'mediaplayer') {
            openMediaPlayerWindow();
          } else if (cmd === 'defrag') {
            openDefragWindow();
          } else if (cmd === 'notepad') {
            openNotepadWindow();
          } else if (cmd === 'recycle') {
            openRecycleWindow();
          } else if (cmd === 'display') {
            openDisplayProperties();
          } else if (cmd === 'about') {
            openAboutDialog();
          }
          return;
        }

        var navBtn = e.target.closest('[data-nav-path]');
        if (navBtn) {
          e.preventDefault();
          AudioFX.click();
          openSection(navBtn.getAttribute('data-nav-path'));
          return;
        }

        var appBtn = e.target.closest('[data-launch-app]');
        if (appBtn) {
          e.preventDefault();
          AudioFX.click();
          launchApplet(appBtn.getAttribute('data-launch-app'));
          return;
        }

        // Intercept internal site links inside content panes so they open as Win95 windows
        var anchor = e.target.closest('a[href]');
        if (anchor && el.contains(anchor) && isInternalHtmlLink(anchor)) {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          AudioFX.click();
          var targetPath = normalizePath(anchor.href);
          openSection(targetPath);
        }
      });

      // Authentic IE3/Win95 link hover status readout
      var statusLeft = el.querySelector('[data-status-left]');
      if (statusLeft) {
        el.addEventListener('mouseover', function (e) {
          var a = e.target.closest('a[href]');
          if (a && el.contains(a)) {
            statusLeft.textContent = a.getAttribute('href');
          }
        });
        el.addEventListener('mouseout', function (e) {
          var a = e.target.closest('a[href]');
          if (a && el.contains(a)) {
            statusLeft.textContent = win.defaultStatus || 'Done';
          }
        });
      }

      hydratePageWidgets(el);
    }

    function closeWindowMenus(scope) {
      var opens = (scope || document).querySelectorAll('.win95-menu-item.is-open');
      for (var i = 0; i < opens.length; i++) {
        opens[i].classList.remove('is-open');
      }
    }

    // Wire interactive widgets inside content pages (Copy Email, Teaching Tabs, etc.)
    function hydratePageWidgets(root) {
      if (global.Win95Icons) {
        global.Win95Icons.hydrate(root);
      }

      // Copy Email button on Home page
      var copyBtn = root.querySelector('[data-copy-email]');
      if (copyBtn && !copyBtn.dataset.wired) {
        copyBtn.dataset.wired = '1';
        copyBtn.addEventListener('click', function () {
          AudioFX.click();
          var addr = ['kerger', 'berkeley.edu'].join('@');
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            global.navigator.clipboard.writeText(addr).then(function () {
              copyBtn.textContent = 'Copied!';
              global.setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1600);
            }).catch(function () {
              global.prompt('Email address:', addr);
            });
          } else {
            global.prompt('Email address:', addr);
          }
        });
      }

      // Teaching Property Sheet Tabs
      var tabBars = root.querySelectorAll('[data-teaching-tabs]');
      for (var t = 0; t < tabBars.length; t++) {
        (function (bar) {
          if (bar.dataset.wired) return;
          bar.dataset.wired = '1';
          var container = bar.parentElement;
          bar.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-tab-target]');
            if (!btn) return;
            AudioFX.click();
            var target = btn.getAttribute('data-tab-target');
            var btns = bar.querySelectorAll('[data-tab-target]');
            for (var i = 0; i < btns.length; i++) {
              btns[i].classList.toggle('is-active', btns[i] === btn);
            }
            var sections = container.querySelectorAll('[data-tab-section]');
            for (var s = 0; s < sections.length; s++) {
              var sec = sections[s];
              var show = target === 'all' || sec.getAttribute('data-tab-section') === target;
              sec.classList.toggle('is-hidden', !show);
            }
          });
        })(tabBars[t]);
      }
    }

    function createWindow(opts) {
      var id = opts.id;
      if (windows[id]) {
        restoreAndFocusWindow(id);
        return windows[id];
      }

      var bounds = computeWindowBounds(opts);
      var el = document.createElement('section');
      el.className = 'win95-window is-active';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', opts.title);
      el.style.left = bounds.left + 'px';
      el.style.top = bounds.top + 'px';
      el.style.width = bounds.width + 'px';
      el.style.height = bounds.height + 'px';

      var maximizable = opts.maximizable !== false;
      var iconSvg = global.Win95Icons ? global.Win95Icons.getSvg(opts.icon || 'home', 16) : '';

      var headerHtml =
        '<div class="win95-titlebar">' +
          '<div class="win95-titlebar-left">' +
            iconSvg +
            '<span class="win95-titlebar-title">' + escapeHtml(opts.title) + '</span>' +
          '</div>' +
          '<div class="win95-titlebar-controls">' +
            '<button type="button" class="win95-caption-btn" data-action="minimize" title="Minimize" aria-label="Minimize">' + CAPTION_SVG.minimize + '</button>' +
            (maximizable ? '<button type="button" class="win95-caption-btn" data-action="maximize" title="Maximize" aria-label="Maximize">' + CAPTION_SVG.maximize + '</button>' : '') +
            '<button type="button" class="win95-caption-btn" data-action="close" title="Close" aria-label="Close">' + CAPTION_SVG.close + '</button>' +
          '</div>' +
        '</div>';

      var chromeHtml = '';
      if (opts.browserChrome) {
        chromeHtml += buildMenuBarHtml(id);
        chromeHtml += buildToolbarHtml(opts.urlPath || '');
        chromeHtml +=
          '<div class="win95-addressbar">' +
            '<span class="win95-address-label">Address:</span>' +
            '<div class="win95-address-input">' +
              iconSvg +
              '<span>' + escapeHtml(opts.address || 'C:\\Phillip\\') + '</span>' +
            '</div>' +
          '</div>';
      }

      var bodyHtml = opts.dialogBody
        ? '<div class="win95-dialog-body" data-win-body></div>'
        : '<div class="win95-window-body"><div class="win95-window-content" data-win-body></div></div>';

      var statusHtml = opts.hideStatusBar ? '' : (
        '<div class="win95-statusbar">' +
          '<div class="win95-status-panel is-grow" data-status-left>' + escapeHtml(opts.status || 'Done') + '</div>' +
          '<div class="win95-status-panel"><span data-w95-icon="globe" data-w95-size="12"></span><span>Phillip 96</span></div>' +
          '<div class="win95-resize-handle" title="Resize window"></div>' +
        '</div>'
      );

      el.innerHTML = headerHtml + chromeHtml + bodyHtml + statusHtml;
      var bodyTarget = el.querySelector('[data-win-body]');
      if (typeof opts.contentHtml === 'string') {
        bodyTarget.innerHTML = opts.contentHtml;
      }

      windowsLayer.appendChild(el);

      var win = {
        id: id,
        title: opts.title,
        icon: opts.icon || 'home',
        urlPath: opts.urlPath || null,
        defaultStatus: opts.status || 'Done',
        maximizable: maximizable,
        minimized: false,
        maximized: false,
        el: el,
        bodyEl: bodyTarget,
        onDestroy: opts.onDestroy || null,
        onFocus: opts.onFocus || null
      };

      windows[id] = win;
      windowOrder.push(id);
      wireWindowInteractions(win);
      focusWindow(id, !!opts.pushHistory);
      return win;
    }

    // ---------- Load Jekyll Content Pages Dynamically ----------

    function openSection(rawPath, pushHistory) {
      var path = normalizePath(rawPath);
      var meta = SECTIONS[path] || {
        id: 'page:' + path,
        title: 'Phillip Kerger',
        icon: path.indexOf('/research/abstracts-and-info/') === 0 ? 'overviews' : 'paper',
        address: 'C:\\Phillip' + path.replace(/\//g, '\\'),
        status: 'Ready'
      };

      if (windows[meta.id]) {
        focusWindow(meta.id, pushHistory !== false);
        return;
      }

      if (pageCache[path]) {
        var cached = pageCache[path];
        createWindow({
          id: cached.id,
          title: cached.title,
          icon: cached.icon,
          address: cached.address,
          status: cached.status,
          urlPath: path,
          browserChrome: true,
          contentHtml: cached.html,
          pushHistory: pushHistory !== false
        });
        return;
      }

      var win = createWindow({
        id: meta.id,
        title: meta.title,
        icon: meta.icon,
        address: meta.address,
        status: 'Loading ' + path + '...',
        urlPath: path,
        browserChrome: true,
        contentHtml: '<p style="font-family:var(--w95-font-ui);font-size:12px;">Opening ' + escapeHtml(meta.address) + '...</p>',
        pushHistory: pushHistory !== false
      });

      global.fetch(path, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then(function (htmlText) {
          var parser = new global.DOMParser();
          var doc = parser.parseFromString(htmlText, 'text/html');
          var remoteDesk = doc.getElementById('win95-desktop');
          var remoteContent = doc.querySelector('[data-page-content]');
          if (!remoteContent) throw new Error('Missing content');

          var fetchedTitle = (remoteDesk && remoteDesk.getAttribute('data-initial-title')) || doc.title || meta.title;
          var fetchedIcon = (remoteDesk && remoteDesk.getAttribute('data-initial-icon')) || meta.icon;
          var fetchedAddr = (remoteDesk && remoteDesk.getAttribute('data-initial-address')) || meta.address;
          var fetchedStatus = (remoteDesk && remoteDesk.getAttribute('data-initial-status')) || meta.status;

          pageCache[path] = {
            id: meta.id,
            title: fetchedTitle,
            icon: fetchedIcon,
            address: fetchedAddr,
            status: fetchedStatus,
            html: remoteContent.innerHTML
          };

          if (windows[meta.id]) {
            win.title = fetchedTitle;
            win.icon = fetchedIcon;
            win.defaultStatus = fetchedStatus;
            var titleNode = win.el.querySelector('.win95-titlebar-title');
            if (titleNode) titleNode.textContent = fetchedTitle;
            var addrNode = win.el.querySelector('.win95-address-input span');
            if (addrNode) addrNode.textContent = fetchedAddr;
            var statusNode = win.el.querySelector('[data-status-left]');
            if (statusNode) statusNode.textContent = fetchedStatus;
            win.bodyEl.innerHTML = remoteContent.innerHTML;
            hydratePageWidgets(win.el);
            renderTaskbar();
            if (activeWindowId === meta.id) {
              document.title = fetchedTitle;
            }
          }
        })
        .catch(function () {
          // Graceful fallback: navigate directly if fetch fails
          global.location.href = path;
        });
    }

    // ---------- Built-in Win95 Applets ----------

    function openGamesFolder() {
      if (windows.games) {
        restoreAndFocusWindow('games');
        return;
      }
      var win = createWindow({
        id: 'games',
        title: 'Games - C:\\Phillip\\Games',
        icon: 'games',
        width: 560,
        height: 525,
        centered: true,
        status: '3 games installed · Slay the CLI, Snake 96, Minesweeper 96'
      });

      if (global.Win95Games) {
        global.Win95Games.renderGamesFolder(win.bodyEl, function (gameId) {
          AudioFX.click();
          launchApplet(gameId);
        });
      }
    }

    function openSlayControlsModal() {
      showModal({
        title: 'Slay the CLI — Controls',
        icon: 'slay',
        bodyHtml:
          '<div style="font-size:12px;line-height:1.45;">' +
            '<div style="font-weight:bold;margin-bottom:5px;">Click inside the terminal and play with your keyboard:</div>' +
            '<ul style="margin:0 0 8px;padding-left:18px;">' +
              '<li><strong>1–0</strong>: Select card / target / reward / path / shop item</li>' +
              '<li><strong>Arrows / Tab</strong>: Move hover cursor (or scroll map)</li>' +
              '<li><strong>Enter</strong>: Confirm / play selected item &middot; <strong>Esc</strong>: Cancel / close overlay</li>' +
              '<li><strong>e</strong>: End turn &middot; <strong>i</strong>: Full card/relic inspect &middot; <strong>m</strong>: Act map</li>' +
              '<li><strong>d / r / p</strong>: Deck, relics, potions &middot; <strong>w / x / z</strong>: Draw/discard/exhaust</li>' +
              '<li><strong>n / c</strong>: New run / Continue on menu &middot; <strong>a / A</strong>: Ascension &middot; <strong>S</strong>: Settings (Vim keys!)</li>' +
            '</ul>' +
            '<div style="font-size:11px;color:#404040;">Your run auto-saves after every action. Maximize the window for 120+ column full ASCII portraits!</div>' +
          '</div>',
        buttons: [{ label: 'Got It', primary: true }]
      });
    }

    function openSlayWindow() {
      if (windows.slay) {
        restoreAndFocusWindow('slay');
        return;
      }
      var dw = desktopEl.clientWidth || global.innerWidth;
      var dh = desktopEl.clientHeight || (global.innerHeight - 30);
      var session = null;
      var win = createWindow({
        id: 'slay',
        title: 'MS-DOS Prompt - SLAY.EXE (Slay the CLI)',
        icon: 'slay',
        width: Math.min(1050, Math.max(700, dw - 44)),
        height: Math.max(460, dh - 14),
        centered: true,
        dialogBody: true,
        status: 'Slay the CLI by Anthony Krivonos · Unofficial fan port (Not affiliated with Mega Crit Games LLC)',
        onDestroy: function () {
          if (session) session.destroy();
        },
        onFocus: function () {
          if (session) session.focus();
        }
      });

      win.bodyEl.style.padding = '2px';
      win.bodyEl.style.overflow = 'hidden';

      if (global.Win95Games) {
        session = global.Win95Games.createSlay(win.bodyEl, {
          onMaximize: function () { toggleMaximizeWindow('slay'); },
          onShowControls: openSlayControlsModal,
          onClose: function () { closeWindow('slay'); },
          onClickSound: function () { AudioFX.click(); }
        });
      }
    }

    function openSnakeWindow() {
      if (windows.snake) {
        restoreAndFocusWindow('snake');
        return;
      }
      var session = null;
      var win = createWindow({
        id: 'snake',
        title: 'Snake 96 - SNAKE.EXE',
        icon: 'snake',
        width: 472,
        height: 465,
        centered: true,
        maximizable: false,
        dialogBody: true,
        hideStatusBar: true,
        onDestroy: function () {
          if (session) session.destroy();
        }
      });

      if (global.Win95Games) {
        session = global.Win95Games.createSnake(win.bodyEl, {
          onClickSound: function () { AudioFX.click(); },
          onEatSound: function () { AudioFX.complete(); },
          onGameOverSound: function () { AudioFX.hddTick(); }
        });
      }
    }

    function openMinesweeperWindow() {
      if (windows.minesweeper) {
        restoreAndFocusWindow('minesweeper');
        return;
      }
      var session = null;
      var win = createWindow({
        id: 'minesweeper',
        title: 'Minesweeper 96 - WINMINE.EXE',
        icon: 'minesweeper',
        width: 396,
        height: 492,
        centered: true,
        maximizable: false,
        dialogBody: true,
        hideStatusBar: true,
        onDestroy: function () {
          if (session) session.destroy();
        }
      });

      if (global.Win95Games) {
        session = global.Win95Games.createMinesweeper(win.bodyEl, {
          onClickSound: function () { AudioFX.click(); },
          onWinSound: function () { AudioFX.complete(); }
        });
      }
    }

    function openMediaPlayerWindow() {
      if (windows.mediaplayer) {
        restoreAndFocusWindow('mediaplayer');
        return;
      }
      var initTrack = global.Win95Media ? global.Win95Media.getTrack() : { file: 'zanarkand.wav', path: 'C:\\Phillip\\Music\\zanarkand.wav' };
      var session = null;
      var win = createWindow({
        id: 'mediaplayer',
        title: 'Media Player - ' + initTrack.file,
        icon: 'mediaplayer',
        width: 430,
        height: 314,
        position: 'bottom-right',
        maximizable: false,
        dialogBody: true,
        status: initTrack.path + ' · 44.1 kHz',
        onDestroy: function () {
          if (session) session.destroy();
        }
      });

      if (global.Win95Media) {
        session = global.Win95Media.createPlayer(win.bodyEl, {
          onClickSound: function () { AudioFX.click(); },
          onTrackChange: function (tr) {
            var nextTitle = 'Media Player - ' + tr.file;
            var nextStatus = tr.path + ' · 44.1 kHz';
            win.title = nextTitle;
            win.defaultStatus = nextStatus;
            var titleNode = win.el.querySelector('.win95-titlebar-title');
            if (titleNode) titleNode.textContent = nextTitle;
            var statusNode = win.el.querySelector('[data-status-left]');
            if (statusNode) statusNode.textContent = nextStatus;
            renderTaskbar();
          },
          onClose: function () { closeWindow('mediaplayer'); }
        });
      }
    }

    function openDefragWindow() {
      if (windows.defrag) {
        restoreAndFocusWindow('defrag');
        return;
      }
      var session = null;
      var win = createWindow({
        id: 'defrag',
        title: 'Defragmenting Drive C:',
        icon: 'defrag',
        width: 635,
        height: 468,
        centered: true,
        dialogBody: true,
        hideStatusBar: true,
        onDestroy: function () {
          if (session) session.destroy();
        }
      });

      if (global.Win95Defrag) {
        session = global.Win95Defrag.create(win.bodyEl, {
          onClose: function () { closeWindow('defrag'); },
          onShowLegend: openDefragLegendModal,
          playTick: function () { AudioFX.hddTick(); },
          playDone: function () { AudioFX.complete(); }
        });
      }
    }

    function openDefragLegendModal() {
      showModal({
        title: 'Defrag Legend',
        icon: 'defrag',
        bodyHtml:
          '<div style="display:flex;flex-direction:column;gap:7px;">' +
            '<div><strong>Cluster Color Key (Drive C:)</strong></div>' +
            '<div class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-opt"></span>Optimized (defragmented) data at beginning of drive</div>' +
            '<div class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-frag"></span>Fragmented data that needs to be moved</div>' +
            '<div class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-read"></span>Data currently being read</div>' +
            '<div class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-write"></span>Data currently being written</div>' +
            '<div class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-free"></span>Unused free space</div>' +
            '<div class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-unmov"></span>Data that cannot be moved (system files)</div>' +
          '</div>',
        buttons: [{ label: 'Close', primary: true }]
      });
    }

    function openNotepadWindow() {
      if (windows.notepad) {
        restoreAndFocusWindow('notepad');
        return;
      }
      var initialText =
        'REVIEWER_2.TXT — Phillip Kerger (UC Berkeley IEOR)\n' +
        '===================================================\n\n' +
        '"The proposed schemes are too abstract."\n' +
        '    — Reviewer 2\n\n' +
        '---------------------------------------------------\n' +
        'Tip: This is a live Windows 96 Notepad.\n' +
        'Feel free to jot down notes, math ideas, or\n' +
        'press F5 to insert the current time and date!\n';

      var win = createWindow({
        id: 'notepad',
        title: 'Reviewer 2.txt - Notepad',
        icon: 'notepad',
        width: 500,
        height: 350,
        dialogBody: false,
        status: 'Ln 1, Col 1'
      });

      win.bodyEl.style.padding = '0';
      win.bodyEl.style.background = 'transparent';
      win.bodyEl.style.boxShadow = 'none';
      win.bodyEl.innerHTML =
        '<div class="win95-toolbar" style="padding:2px 4px;">' +
          '<button type="button" class="w95-btn w95-btn-sm" data-np="time">Insert Time/Date (F5)</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-np="reset">Reset Note</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-np="clear">Clear</button>' +
        '</div>' +
        '<textarea class="w95-notepad-area" spellcheck="false" aria-label="Notepad text editor"></textarea>';

      var ta = win.bodyEl.querySelector('textarea');
      ta.value = initialText;
      var statusLeft = win.el.querySelector('[data-status-left]');

      function updateCaretStatus() {
        if (!statusLeft) return;
        var before = ta.value.slice(0, ta.selectionStart);
        var lines = before.split('\n');
        statusLeft.textContent = 'Ln ' + lines.length + ', Col ' + (lines[lines.length - 1].length + 1);
      }

      ta.addEventListener('keyup', updateCaretStatus);
      ta.addEventListener('click', updateCaretStatus);
      ta.addEventListener('keydown', function (e) {
        if (e.key === 'F5') {
          e.preventDefault();
          insertTimestamp();
        }
      });

      function insertTimestamp() {
        var stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString();
        var s = ta.selectionStart;
        var en = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + stamp + ta.value.slice(en);
        ta.selectionStart = ta.selectionEnd = s + stamp.length;
        ta.focus();
        updateCaretStatus();
      }

      win.bodyEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-np]');
        if (!btn) return;
        AudioFX.click();
        var act = btn.getAttribute('data-np');
        if (act === 'time') insertTimestamp();
        if (act === 'reset') { ta.value = initialText; updateCaretStatus(); }
        if (act === 'clear') { ta.value = ''; ta.focus(); updateCaretStatus(); }
      });
    }

    function openRecycleWindow() {
      if (windows.recycle) {
        restoreAndFocusWindow('recycle');
        return;
      }

      var win = createWindow({
        id: 'recycle',
        title: 'Recycle Bin',
        icon: recycleEmptied ? 'recycle-empty' : 'recycle',
        width: 600,
        height: 390,
        status: recycleEmptied ? '0 object(s)' : '6 object(s) (1.63 MB)'
      });

      function renderRecycleBody() {
        var rows = recycleEmptied ? '' : (
          '<tr><td>rejected_draft_v14_FINAL_final (4).tex</td><td>C:\\Phillip\\Drafts</td><td>412 KB</td><td>LaTeX Source</td></tr>' +
          '<tr><td>P=NP-proof.pdf</td><td>C:\\Phillip\\TopSecret</td><td>3 KB</td><td>PDF Document</td></tr>' +
          '<tr><td>trimodular_counterexample_nope.pdf</td><td>C:\\Phillip\\Scratch</td><td>294 KB</td><td>PDF Document</td></tr>' +
          '<tr><td>quantum_speedup_O_tilde_constants.xls</td><td>C:\\Phillip\\NASA_QuAIL</td><td>688 KB</td><td>Excel 96 Sheet</td></tr>' +
          '<tr><td>slay-the-spire-rant.doc</td><td>C:\\Phillip\\Gaming</td><td>184 KB</td><td>Word 96 Doc</td></tr>' +
          '<tr><td>reviewer2_extra_comments.doc</td><td>C:\\Phillip\\Reviews</td><td>46 KB</td><td>Word 96 Doc</td></tr>'
        );

        win.bodyEl.innerHTML =
          '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
            '<button type="button" class="w95-btn w95-btn-sm" data-rb="empty"' + (recycleEmptied ? ' disabled' : '') + '>Empty Recycle Bin</button>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-rb="restore"' + (recycleEmptied ? ' disabled' : '') + '>Restore All</button>' +
          '</div>' +
          (recycleEmptied
            ? '<p style="color:#606060;font-style:italic;padding:18px 8px;">Recycle Bin is empty. Your proofs are squeaky clean!</p>'
            : '<table class="w95-recycle-table"><thead><tr><th>Name</th><th>Original Location</th><th>Size</th><th>Type</th></tr></thead><tbody>' + rows + '</tbody></table>');

        var st = win.el.querySelector('[data-status-left]');
        if (st) st.textContent = recycleEmptied ? '0 object(s)' : '6 object(s) (1.63 MB)';
      }

      renderRecycleBody();

      win.bodyEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-rb]');
        if (!btn) return;
        AudioFX.click();
        var act = btn.getAttribute('data-rb');
        if (act === 'empty') {
          showModal({
            title: 'Confirm Multiple File Delete',
            icon: 'recycle',
            bodyHtml: 'Are you sure you want to permanently delete these 6 items (including P=NP-proof.pdf and Reviewer 2\'s extra comments)?',
            buttons: [
              {
                label: 'Yes',
                primary: true,
                onClick: function () {
                  recycleEmptied = true;
                  var deskGlyph = desktopEl.querySelector('[data-desktop-recycle-glyph]');
                  if (deskGlyph && global.Win95Icons) {
                    deskGlyph.innerHTML = global.Win95Icons.getSvg('recycle-empty', 32);
                  }
                  renderRecycleBody();
                }
              },
              { label: 'No' }
            ]
          });
        } else if (act === 'restore') {
          showModal({
            title: 'Recycle Bin',
            icon: 'info',
            bodyHtml: 'Nice try — those hidden polylog constants in <code>O-tilde</code> are better left in the Recycle Bin!',
            buttons: [{ label: 'OK', primary: true }]
          });
        }
      });
    }

    function openDisplayProperties() {
      if (windows.display) {
        restoreAndFocusWindow('display');
        return;
      }

      var currentWall = desktopEl.getAttribute('data-wallpaper') || 'teal';
      var selectedWall = currentWall;

      var win = createWindow({
        id: 'display',
        title: 'Display Properties',
        icon: 'display',
        width: 360,
        height: 448,
        centered: true,
        maximizable: false,
        dialogBody: true,
        hideStatusBar: true
      });

      function renderDisplay() {
        var activeObj = WALLPAPERS.filter(function (w) { return w.id === selectedWall; })[0] || WALLPAPERS[0];
        var optsHtml = WALLPAPERS.map(function (w) {
          return '<button type="button" class="w95-wallpaper-opt' + (w.id === selectedWall ? ' is-selected' : '') + '" data-wall="' + w.id + '">' + escapeHtml(w.name) + '</button>';
        }).join('');

        win.bodyEl.innerHTML =
          '<fieldset class="w95-groupbox" style="background:var(--w95-bg);margin-bottom:10px;">' +
            '<legend>Background Preview</legend>' +
            '<div class="w95-display-preview">' +
              '<div class="w95-display-screen" style="background:' + activeObj.preview + ';">' +
                '<div class="w95-display-mini-win"><div class="w95-display-mini-bar"></div></div>' +
              '</div>' +
            '</div>' +
            '<div style="font-weight:bold;margin-bottom:4px;">Wallpaper:</div>' +
            '<div class="w95-wallpaper-list">' + optsHtml + '</div>' +
          '</fieldset>' +
          '<div style="display:flex;justify-content:flex-end;gap:6px;">' +
            '<button type="button" class="w95-btn w95-btn-primary" data-disp="ok">OK</button>' +
            '<button type="button" class="w95-btn" data-disp="apply">Apply</button>' +
            '<button type="button" class="w95-btn" data-disp="cancel">Cancel</button>' +
          '</div>';
      }

      function applyWall(wallId) {
        desktopEl.setAttribute('data-wallpaper', wallId);
        try { global.localStorage.setItem('pk_w95_wallpaper', wallId); } catch (e) {}
      }

      renderDisplay();

      win.bodyEl.addEventListener('click', function (e) {
        var wBtn = e.target.closest('[data-wall]');
        if (wBtn) {
          AudioFX.click();
          selectedWall = wBtn.getAttribute('data-wall');
          renderDisplay();
          return;
        }
        var dBtn = e.target.closest('[data-disp]');
        if (!dBtn) return;
        AudioFX.click();
        var act = dBtn.getAttribute('data-disp');
        if (act === 'apply') {
          applyWall(selectedWall);
        } else if (act === 'ok') {
          applyWall(selectedWall);
          closeWindow('display');
        } else if (act === 'cancel') {
          closeWindow('display');
        }
      });
    }

    function openAboutDialog() {
      showModal({
        title: 'About Phillip 96',
        icon: 'home',
        bodyHtml:
          '<div>' +
            '<div style="font-weight:bold;font-size:14px;color:var(--w95-navy);margin-bottom:6px;">Phillip Kerger 96 (Berkeley IEOR Edition)</div>' +
            '<p style="margin:0 0 8px;">Personal academic website &amp; interactive Windows 96 desktop.</p>' +
            '<div style="background:#fff;padding:7px 9px;font-family:var(--w95-font-mono);font-size:11px;" class="w95-sunken">' +
              'Build:  Phillip96 v3.14.159.26<br>' +
              'Dept:   UC Berkeley IEOR<br>' +
              'Memory: 640 KB (enough for any TU matrix)<br>' +
              'Status: 0% Fragmented · Go Bears!' +
            '</div>' +
          '</div>',
        buttons: [{ label: 'OK', primary: true }]
      });
    }

    function openShutDownDialog() {
      showModal({
        title: 'Shut Down Windows',
        icon: 'shutdown',
        bodyHtml:
          '<div>' +
            '<div>Are you sure you want to:</div>' +
            '<div class="win95-radio-group">' +
              '<label><input type="radio" name="w95-sd" value="poweroff" checked> Shut down the computer?</label>' +
              '<label><input type="radio" name="w95-sd" value="restart"> Restart the computer?</label>' +
              '<label><input type="radio" name="w95-sd" value="dos"> Restart the computer in MS-DOS mode?</label>' +
            '</div>' +
          '</div>',
        buttons: [
          {
            label: 'Yes',
            primary: true,
            onClick: function () {
              var checked = modalDialog.querySelector('input[name="w95-sd"]:checked');
              var mode = checked ? checked.value : 'poweroff';
              if (mode === 'poweroff') {
                powerOverlay.hidden = false;
              } else if (mode === 'restart') {
                global.location.reload();
              } else if (mode === 'dos') {
                openDosMode();
              }
            }
          },
          { label: 'No' }
        ]
      });
    }

    function openDosMode() {
      if (!dosOverlay) return;
      dosOverlay.hidden = false;
      var outEl = dosOverlay.querySelector('[data-dos-output]');
      var inputEl = dosOverlay.querySelector('[data-dos-input]');
      outEl.textContent =
        'Microsoft(R) Windows 96 [Version 4.00.960 — Phillip Kerger Edition]\n' +
        '(C) UC Berkeley IEOR. Type HELP for commands, or WIN to return to desktop.\n\n';
      inputEl.value = '';
      inputEl.focus();
    }

    // Wire MS-DOS & Power-Off Overlays
    if (powerOverlay) {
      var powerOnBtn = powerOverlay.querySelector('[data-power-on]');
      if (powerOnBtn) {
        powerOnBtn.addEventListener('click', function () {
          powerOverlay.hidden = true;
        });
      }
    }

    if (dosOverlay) {
      var dosInput = dosOverlay.querySelector('[data-dos-input]');
      var dosOut = dosOverlay.querySelector('[data-dos-output]');
      if (dosInput && dosOut) {
        dosOverlay.addEventListener('click', function () { dosInput.focus(); });
        dosInput.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          var cmd = dosInput.value.trim();
          var lc = cmd.toLowerCase();
          dosOut.textContent += 'C:\\PHILLIP> ' + cmd + '\n';
          dosInput.value = '';

          if (lc === 'win' || lc === 'exit') {
            dosOverlay.hidden = true;
            return;
          } else if (lc === 'cls') {
            dosOut.textContent = '';
          } else if (lc === 'help') {
            dosOut.textContent +=
              'Available commands:\n' +
              '  DIR       List website directories\n' +
              '  BIO       Print quick bio\n' +
              '  SLAY      Launch Slay the CLI (by Anthony Krivonos)\n' +
              '  GAMES     Open Games folder\n' +
              '  MPLAYER   Open Media Player (zanarkand.wav)\n' +
              '  DEFRAG    Return to desktop & run Disk Defragmenter\n' +
              '  CLS       Clear screen\n' +
              '  WIN       Return to Windows 96 desktop\n\n';
          } else if (lc === 'dir') {
            dosOut.textContent +=
              ' Volume in drive C is PHILLIP96\n' +
              ' HOME      HTM     UC Berkeley IEOR Home\n' +
              ' RESEARCH  HTM     Publications, Preprints & Talks\n' +
              ' PREPRINTS <DIR>   10 Hosted PDF Manuscripts\n' +
              ' TEACHING  HTM     Courses, Awards & Workshops\n' +
              ' CV        DOC     Curriculum Vitae\n' +
              ' BLOG      HTM     Medium & Substack\n' +
              ' GAMES     <DIR>   Slay the CLI, Snake 96, Minesweeper 96\n' +
              ' ZANARKND  WAV     Zanarkand - Win96\n' +
              ' RIVERLND  WAV     Riverlands - Win96\n' +
              ' DEFRAG    EXE     Disk Defragmenter\n\n';
          } else if (lc === 'mplayer' || lc === 'music') {
            dosOverlay.hidden = true;
            openMediaPlayerWindow();
            return;
          } else if (lc === 'slay' || lc === 'slay.exe') {
            dosOverlay.hidden = true;
            openSlayWindow();
            return;
          } else if (lc === 'games') {
            dosOverlay.hidden = true;
            openGamesFolder();
            return;
          } else if (lc === 'bio') {
            dosOut.textContent +=
              'Phillip Kerger — Assistant Teaching Professor, UC Berkeley IEOR.\n' +
              'PhD in Applied Mathematics (JHU). Research: Optimization, Algorithms,\n' +
              'Quantum Computing & Complexity. Plays bass, guitar, and soccer.\n\n';
          } else if (lc === 'defrag') {
            dosOverlay.hidden = true;
            openDefragWindow();
            return;
          } else if (cmd !== '') {
            dosOut.textContent += 'Bad command or file name. Type HELP or WIN.\n\n';
          }
          dosOverlay.scrollTop = dosOverlay.scrollHeight;
        });
      }
    }

    function launchApplet(name) {
      if (name === 'defrag') openDefragWindow();
      else if (name === 'games') openGamesFolder();
      else if (name === 'mediaplayer') openMediaPlayerWindow();
      else if (name === 'slay') openSlayWindow();
      else if (name === 'snake') openSnakeWindow();
      else if (name === 'minesweeper') openMinesweeperWindow();
      else if (name === 'notepad') openNotepadWindow();
      else if (name === 'recycle') openRecycleWindow();
      else if (name === 'display') openDisplayProperties();
      else if (name === 'about') openAboutDialog();
      else if (name === 'shutdown') openShutDownDialog();
    }

    // ---------- Reusable Classic Win95 Modal ----------

    function showModal(opts) {
      if (!modalBackdrop || !modalDialog) return;
      var iconSvg = global.Win95Icons ? global.Win95Icons.getSvg(opts.icon || 'info', 32) : '';
      var buttonsHtml = (opts.buttons || [{ label: 'OK', primary: true }]).map(function (b, idx) {
        return '<button type="button" class="w95-btn' + (b.primary ? ' w95-btn-primary' : '') + '" data-modal-btn="' + idx + '">' + escapeHtml(b.label) + '</button>';
      }).join('');

      modalDialog.innerHTML =
        '<div class="win95-titlebar" style="cursor:default;">' +
          '<div class="win95-titlebar-left"><span>' + escapeHtml(opts.title || 'Phillip 96') + '</span></div>' +
          '<div class="win95-titlebar-controls">' +
            '<button type="button" class="win95-caption-btn" data-modal-close aria-label="Close">' + CAPTION_SVG.close + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="win95-modal-content">' +
          '<div style="flex-shrink:0;">' + iconSvg + '</div>' +
          '<div style="flex:1;min-width:0;">' + opts.bodyHtml + '</div>' +
        '</div>' +
        '<div class="win95-modal-actions">' + buttonsHtml + '</div>';

      modalBackdrop.hidden = false;

      function dismiss() {
        modalBackdrop.hidden = true;
      }

      var closeX = modalDialog.querySelector('[data-modal-close]');
      if (closeX) closeX.addEventListener('click', dismiss);

      var btns = modalDialog.querySelectorAll('[data-modal-btn]');
      for (var i = 0; i < btns.length; i++) {
        (function (btnEl, idx) {
          btnEl.addEventListener('click', function () {
            AudioFX.click();
            var spec = opts.buttons[idx];
            dismiss();
            if (spec && spec.onClick) spec.onClick();
          });
        })(btns[i], i);
      }
    }

    // ---------- Start Menu & Context Menu ----------

    function closeStartMenu() {
      if (!startMenu || !startBtn) return;
      startMenu.hidden = true;
      startBtn.classList.remove('is-open');
      startBtn.setAttribute('aria-expanded', 'false');
      var openSubs = startMenu.querySelectorAll('.win95-start-item.is-open');
      for (var i = 0; i < openSubs.length; i++) openSubs[i].classList.remove('is-open');
    }

    function toggleStartMenu() {
      if (!startMenu || !startBtn) return;
      var willOpen = startMenu.hidden;
      closeContextMenu();
      closeWindowMenus();
      if (willOpen) {
        startMenu.hidden = false;
        startBtn.classList.add('is-open');
        startBtn.setAttribute('aria-expanded', 'true');
      } else {
        closeStartMenu();
      }
    }

    function closeContextMenu() {
      if (contextMenu) contextMenu.hidden = true;
    }

    if (startBtn) {
      startBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        AudioFX.click();
        toggleStartMenu();
      });
    }

    if (startMenu) {
      startMenu.addEventListener('click', function (e) {
        var subParent = e.target.closest('.win95-start-item[data-has-sub]');
        if (subParent && !e.target.closest('.win95-start-submenu')) {
          e.preventDefault();
          e.stopPropagation();
          var wasOpen = subParent.classList.contains('is-open');
          var allSubs = startMenu.querySelectorAll('.win95-start-item.is-open');
          for (var i = 0; i < allSubs.length; i++) allSubs[i].classList.remove('is-open');
          if (!wasOpen) subParent.classList.add('is-open');
          return;
        }

        var pathTrigger = e.target.closest('[data-start-path]');
        if (pathTrigger) {
          e.preventDefault();
          AudioFX.click();
          closeStartMenu();
          openSection(pathTrigger.getAttribute('data-start-path'));
          return;
        }

        var appTrigger = e.target.closest('[data-start-app]');
        if (appTrigger) {
          e.preventDefault();
          AudioFX.click();
          closeStartMenu();
          launchApplet(appTrigger.getAttribute('data-start-app'));
          return;
        }

        if (e.target.closest('a[href]')) {
          closeStartMenu();
        }
      });
    }

    // Desktop right-click context menu
    desktopEl.addEventListener('contextmenu', function (e) {
      if (e.target.closest('.win95-window') || !contextMenu) return;
      e.preventDefault();
      closeStartMenu();
      closeWindowMenus();
      contextMenu.hidden = false;
      var x = Math.min(e.clientX, global.innerWidth - 185);
      var y = Math.min(e.clientY, global.innerHeight - 165);
      contextMenu.style.left = Math.max(4, x) + 'px';
      contextMenu.style.top = Math.max(4, y) + 'px';
    });

    if (contextMenu) {
      contextMenu.addEventListener('click', function (e) {
        var item = e.target.closest('[data-ctx]');
        if (!item) return;
        AudioFX.click();
        closeContextMenu();
        var act = item.getAttribute('data-ctx');
        if (act === 'home') openSection('/');
        else if (act === 'games') openGamesFolder();
        else if (act === 'mediaplayer') openMediaPlayerWindow();
        else if (act === 'defrag') openDefragWindow();
        else if (act === 'display') openDisplayProperties();
        else if (act === 'about') openAboutDialog();
        else if (act === 'refresh') {
          clearIconSelection();
        }
      });
    }

    // ---------- Desktop Shortcut Icons ----------

    function clearIconSelection() {
      var selected = desktopEl.querySelectorAll('.desktop-icon.is-selected');
      for (var i = 0; i < selected.length; i++) {
        selected[i].classList.remove('is-selected');
      }
    }

    function activateDesktopIcon(iconEl) {
      var path = iconEl.getAttribute('data-desktop-path');
      var app = iconEl.getAttribute('data-desktop-app');
      AudioFX.click();
      if (path) openSection(path);
      else if (app) launchApplet(app);
    }

    var desktopIcons = desktopEl.querySelectorAll('.desktop-icon');
    var isCoarsePointer = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;

    for (var d = 0; d < desktopIcons.length; d++) {
      (function (iconEl) {
        iconEl.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          closeStartMenu();
          closeContextMenu();
          closeWindowMenus();

          clearIconSelection();
          iconEl.classList.add('is-selected');

          // On mobile/touch devices, single tap opens immediately for effortless usability
          if (isCoarsePointer || isMobileView()) {
            activateDesktopIcon(iconEl);
          }
        });

        iconEl.addEventListener('dblclick', function (e) {
          e.preventDefault();
          e.stopPropagation();
          activateDesktopIcon(iconEl);
        });

        iconEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activateDesktopIcon(iconEl);
          }
        });
      })(desktopIcons[d]);
    }

    // Clicking empty desktop clears selection and menus
    desktopEl.addEventListener('click', function (e) {
      if (!e.target.closest('.desktop-icon')) clearIconSelection();
      if (!e.target.closest('#start-menu') && !e.target.closest('#start-btn')) closeStartMenu();
      if (!e.target.closest('#desktop-context-menu')) closeContextMenu();
      if (!e.target.closest('.win95-menubar')) closeWindowMenus();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeStartMenu();
        closeContextMenu();
        closeWindowMenus();
        if (modalBackdrop && !modalBackdrop.hidden) {
          modalBackdrop.hidden = true;
        }
      }
    });

    // Browser Back / Forward sync
    global.addEventListener('popstate', function () {
      var p = normalizePath(global.location.pathname);
      openSection(p, false);
    });

    // ---------- Hydrate the Initial Jekyll-Rendered Window ----------

    var initialEl = document.getElementById('initial-win95-window');
    if (initialEl) {
      var initPath = normalizePath(desktopEl.getAttribute('data-initial-path') || global.location.pathname);
      var initMeta = SECTIONS[initPath] || {
        id: desktopEl.getAttribute('data-initial-id') || ('page:' + initPath),
        title: desktopEl.getAttribute('data-initial-title') || document.title || 'Phillip Kerger',
        icon: desktopEl.getAttribute('data-initial-icon') || 'home',
        address: desktopEl.getAttribute('data-initial-address') || ('C:\\Phillip' + initPath.replace(/\//g, '\\')),
        status: desktopEl.getAttribute('data-initial-status') || 'Done'
      };

      var initTitle = desktopEl.getAttribute('data-initial-title') || initMeta.title;
      var initIcon = desktopEl.getAttribute('data-initial-icon') || initMeta.icon;
      var initAddr = desktopEl.getAttribute('data-initial-address') || initMeta.address;
      var initStatus = desktopEl.getAttribute('data-initial-status') || initMeta.status;
      var contentNode = initialEl.querySelector('[data-page-content]');

      // Cache initial SSR page HTML so reopening it later is instant
      if (contentNode) {
        pageCache[initPath] = {
          id: initMeta.id,
          title: initTitle,
          icon: initIcon,
          address: initAddr,
          status: initStatus,
          html: contentNode.innerHTML
        };
      }

      // Remove temporary SSR shell and mount through the full interactive window manager
      initialEl.parentNode.removeChild(initialEl);

      createWindow({
        id: initMeta.id,
        title: initTitle,
        icon: initIcon,
        address: initAddr,
        status: initStatus,
        urlPath: initPath,
        browserChrome: true,
        contentHtml: pageCache[initPath] ? pageCache[initPath].html : '',
        pushHistory: false
      });

      // Keep clean initial URL history state
      try {
        global.history.replaceState({ winPath: initPath }, initTitle, global.location.href);
      } catch (e) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDesktop);
  } else {
    initDesktop();
  }
})(window);
