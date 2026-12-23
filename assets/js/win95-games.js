/* ==========================================================================
   Phillip 96 Games Suite:
   1. Games Folder Explorer (C:\Phillip\Games)
   2. Slay the CLI (by Anthony Krivonos) — 256-color in-browser ANSI terminal
   3. Snake 96 (SNAKE.EXE)
   4. Minesweeper 96 (WINMINE.EXE)
   ========================================================================== */
(function (global) {
  'use strict';

  // ---------- xterm-256 Color Table ----------
  var ANSI_16 = [
    '#12121b', '#c25454', '#6fce87', '#ffd75e',
    '#5f9ad0', '#b98ad6', '#66d9ef', '#c9d0e0',
    '#6f7a92', '#e06a7a', '#8be9a1', '#ffe9a0',
    '#9fb8e8', '#d4a6f0', '#8be9fd', '#f0e8d2'
  ];
  var CUBE = [0, 95, 135, 175, 215, 255];

  function xterm256ToHex(n) {
    if (n < 0 || n > 255) return '#c9d0e0';
    if (n < 16) return ANSI_16[n];
    if (n < 232) {
      var idx = n - 16;
      var r = CUBE[Math.floor(idx / 36)];
      var g = CUBE[Math.floor((idx % 36) / 6)];
      var b = CUBE[idx % 6];
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }
    var gray = 8 + (n - 232) * 10;
    return 'rgb(' + gray + ',' + gray + ',' + gray + ')';
  }

  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Converts an ANSI SGR frame from slay-the-cli into crisp HTML spans
  function ansiFrameToHtml(raw) {
    // Strip OSC sequences (\x1b]...\x07) and private/screen control CSI sequences
    var cleaned = raw
      .replace(/\x1b\][^\x07]*\x07/g, '')
      .replace(/\x1b\[\?[0-9;]*[A-Za-z]/g, '')
      .replace(/\x1b\[[0-9;]*[HJKA-GLMPSTXZnst]/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '');

    var fg = null;
    var bg = null;
    var bold = false;
    var dim = false;
    var inverse = false;

    var out = [];
    var re = /\x1b\[([0-9;]*)m/g;
    var lastIndex = 0;
    var match;

    function pushText(text) {
      if (!text) return;
      var safe = escapeHtml(text);
      if (!fg && !bg && !bold && !dim && !inverse) {
        out.push(safe);
        return;
      }
      var styles = [];
      if (inverse) {
        styles.push('background:' + (fg || '#c9d0e0'));
        styles.push('color:' + (bg || '#12121b'));
      } else {
        if (fg) styles.push('color:' + fg);
        if (bg) styles.push('background:' + bg);
      }
      if (bold) styles.push('font-weight:bold');
      if (dim) styles.push('opacity:0.55');
      out.push('<span style="' + styles.join(';') + '">' + safe + '</span>');
    }

    while ((match = re.exec(cleaned)) !== null) {
      pushText(cleaned.slice(lastIndex, match.index));
      lastIndex = re.lastIndex;

      var paramsStr = match[1];
      var codes = paramsStr === '' ? [0] : paramsStr.split(';').map(function (x) {
        return parseInt(x, 10) || 0;
      });

      for (var i = 0; i < codes.length; i++) {
        var c = codes[i];
        if (c === 0) {
          fg = null; bg = null; bold = false; dim = false; inverse = false;
        } else if (c === 1) {
          bold = true;
        } else if (c === 2) {
          dim = true;
        } else if (c === 7) {
          inverse = true;
        } else if (c === 22) {
          bold = false; dim = false;
        } else if (c === 27) {
          inverse = false;
        } else if (c === 38 && codes[i + 1] === 5 && i + 2 < codes.length) {
          fg = xterm256ToHex(codes[i + 2]);
          i += 2;
        } else if (c === 48 && codes[i + 1] === 5 && i + 2 < codes.length) {
          bg = xterm256ToHex(codes[i + 2]);
          i += 2;
        } else if (c === 38 && codes[i + 1] === 2 && i + 4 < codes.length) {
          fg = 'rgb(' + codes[i + 2] + ',' + codes[i + 3] + ',' + codes[i + 4] + ')';
          i += 4;
        } else if (c === 48 && codes[i + 1] === 2 && i + 4 < codes.length) {
          bg = 'rgb(' + codes[i + 2] + ',' + codes[i + 3] + ',' + codes[i + 4] + ')';
          i += 4;
        } else if (c === 39) {
          fg = null;
        } else if (c === 49) {
          bg = null;
        } else if (c >= 30 && c <= 37) {
          fg = ANSI_16[c - 30];
        } else if (c >= 90 && c <= 97) {
          fg = ANSI_16[c - 90 + 8];
        } else if (c >= 40 && c <= 47) {
          bg = ANSI_16[c - 40];
        } else if (c >= 100 && c <= 107) {
          bg = ANSI_16[c - 100 + 8];
        }
      }
    }

    pushText(cleaned.slice(lastIndex));
    return out.join('');
  }

  // Lazy-loader for the compiled Slay the CLI browser bundle
  var slayLoadPromise = null;
  function loadSlayBundle() {
    if (global.SlayTheCli) return Promise.resolve(global.SlayTheCli);
    if (slayLoadPromise) return slayLoadPromise;
    slayLoadPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = '/assets/js/slay-the-cli.bundle.js?v=96.12';
      script.async = true;
      script.onload = function () {
        if (global.SlayTheCli) resolve(global.SlayTheCli);
        else reject(new Error('SlayTheCli failed to initialize'));
      };
      script.onerror = function () {
        slayLoadPromise = null;
        reject(new Error('Failed to load Slay the CLI bundle'));
      };
      document.head.appendChild(script);
    });
    return slayLoadPromise;
  }

  // Convert DOM KeyboardEvent to raw terminal byte string for slay-the-cli keys.ts
  function keyEventToBytes(e) {
    if (e.metaKey || e.altKey) return null;
    if (e.ctrlKey) {
      if (e.key === 'c' || e.key === 'C') return '\x03';
      return null;
    }
    switch (e.key) {
      case 'Enter': return '\r';
      case 'Escape': return '\x1b';
      case 'Backspace': return '\x7f';
      case 'Tab': return e.shiftKey ? '\x1b[Z' : '\t';
      case 'ArrowUp': return '\x1b[A';
      case 'ArrowDown': return '\x1b[B';
      case 'ArrowRight': return '\x1b[C';
      case 'ArrowLeft': return '\x1b[D';
      default:
        if (e.key.length === 1) {
          var code = e.key.charCodeAt(0);
          if (code >= 0x20 && code <= 0x7e) return e.key;
        }
        return null;
    }
  }

  function stringToBytes(s) {
    var arr = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) {
      arr[i] = s.charCodeAt(i) & 0xff;
    }
    return arr;
  }

  // =========================================================================
  // 1. Slay the CLI Browser Session
  // =========================================================================
  function createSlaySession(containerEl, options) {
    var onMaximize = (options && options.onMaximize) || function () {};
    var onShowControls = (options && options.onShowControls) || function () {};
    var onClose = (options && options.onClose) || function () {};
    var onClickSound = (options && options.onClickSound) || function () {};

    containerEl.innerHTML =
      '<div class="w96-slay-shell">' +
        '<div class="win95-toolbar w96-slay-toolbar">' +
          '<button type="button" class="w95-btn w95-btn-sm" data-slay="max"><span>Maximize</span></button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-slay="restart"><span>Restart</span></button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-slay="clear-save"><span>Reset Save</span></button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-slay="controls"><span>Controls</span></button>' +
          '<span class="win95-toolbar-sep" aria-hidden="true"></span>' +
          '<a class="w95-btn w95-btn-sm" href="https://github.com/anthonykrivonos/slay-the-cli" target="_blank" rel="noopener">' +
            '<span data-w95-icon="github" data-w95-size="14"></span><span>by Anthony Krivonos &#8599;</span>' +
          '</a>' +
          '<span class="w96-slay-dims" data-slay-dims>--x--</span>' +
        '</div>' +
        '<div class="w96-slay-viewport" tabindex="0" data-slay-viewport aria-label="Slay the CLI terminal (click to focus and type)">' +
          '<pre class="w96-slay-screen" data-slay-screen>Loading C:\\PHILLIP\\GAMES\\SLAY.EXE...\n\nSlay the CLI by Anthony Krivonos\nInitializing Spire engine (370 cards, 181 relics, 65 monsters)...</pre>' +
          '<div class="w96-slay-ended" data-slay-ended hidden>' +
            '<div style="margin-bottom:10px;font-weight:bold;">Session exited cleanly (your run is auto-saved).</div>' +
            '<div style="display:flex;gap:8px;justify-content:center;">' +
              '<button type="button" class="w95-btn w95-btn-primary" data-slay="restart">Launch Again</button>' +
              '<button type="button" class="w95-btn" data-slay="quit-win">Close Window</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="w96-slay-quickkeys" data-slay-quickkeys>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="n">n: New</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="c">c: Cont</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\r">Enter</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\x1b">Esc</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\t">Tab</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="e">e: End Turn</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="i">i: Inspect</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="m">m: Map</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="1">1</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="2">2</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="3">3</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="4">4</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="5">5</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\x1b[A">&#8593;</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\x1b[B">&#8595;</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\x1b[D">&#8592;</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-send="\x1b[C">&#8594;</button>' +
        '</div>' +
      '</div>';

    if (global.Win95Icons) {
      global.Win95Icons.hydrate(containerEl);
    }

    var viewportEl = containerEl.querySelector('[data-slay-viewport]');
    var screenEl = containerEl.querySelector('[data-slay-screen]');
    var dimsEl = containerEl.querySelector('[data-slay-dims]');
    var endedEl = containerEl.querySelector('[data-slay-ended]');

    var cols = 120;
    var rows = 38;
    var dataCb = null;
    var resizeCbs = [];
    var destroyed = false;
    var running = false;
    var resizeObserver = null;
    var measureSpan = null;

    function measureTerminalGrid() {
      if (!viewportEl || !screenEl) return false;
      var rect = viewportEl.getBoundingClientRect();
      if (rect.width < 100 || rect.height < 100) return false;

      // Adapt font size smoothly so desktop hits >= 120x36 (full ASCII portraits!)
      // while smaller viewports still reach >= 80x24 comfortably.
      var fontSize = 13;
      if (rect.width < 660) fontSize = 9.5;
      else if (rect.width < 820) fontSize = 11;
      else if (rect.width < 960) fontSize = 12;
      screenEl.style.fontSize = fontSize + 'px';

      if (!measureSpan) {
        measureSpan = document.createElement('span');
        measureSpan.textContent = 'MMMMMMMMMM';
        measureSpan.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;pointer-events:none;font-family:inherit;line-height:inherit;';
        screenEl.appendChild(measureSpan);
      }
      measureSpan.style.fontSize = fontSize + 'px';
      var mRect = measureSpan.getBoundingClientRect();
      var cellW = (mRect.width / 10) || (fontSize * 0.6);
      var cellH = mRect.height || (fontSize * 1.24);

      var availW = Math.max(0, rect.width - 18);
      var availH = Math.max(0, rect.height - 14);
      var nextCols = Math.max(80, Math.min(165, Math.floor(availW / cellW)));
      var nextRows = Math.max(24, Math.min(54, Math.floor(availH / cellH)));

      var changed = (nextCols !== cols || nextRows !== rows);
      cols = nextCols;
      rows = nextRows;
      if (dimsEl) dimsEl.textContent = cols + 'x' + rows;
      return changed;
    }

    function sendInput(str) {
      if (!running || !dataCb || !str) return;
      dataCb(stringToBytes(str));
    }

    function stopCurrentRun() {
      if (running && dataCb) {
        running = false;
        dataCb(stringToBytes('\x03'));
      }
      dataCb = null;
      resizeCbs = [];
    }

    function launchGame() {
      if (destroyed) return;
      stopCurrentRun();
      endedEl.hidden = true;
      measureTerminalGrid();

      loadSlayBundle()
        .then(function (api) {
          if (destroyed) return;
          measureTerminalGrid();
          running = true;
          resizeCbs = [];
          dataCb = null;

          var termPort = {
            isTTY: function () { return true; },
            cols: function () { return cols; },
            rows: function () { return rows; },
            write: function (chunk) {
              if (destroyed || !chunk) return;
              // Only repaint full frames (app.ts emits CURSOR_HOME + lines)
              if (chunk.indexOf('\x1b[H') !== -1 || chunk.indexOf('\n') !== -1) {
                screenEl.innerHTML = ansiFrameToHtml(chunk);
                if (measureSpan) screenEl.appendChild(measureSpan);
              }
            },
            onData: function (cb) {
              dataCb = cb;
            },
            onResize: function (cb) {
              resizeCbs.push(cb);
            },
            setup: function () {},
            restore: function () {}
          };

          viewportEl.focus();

          api.start({ term: termPort }).then(function () {
            running = false;
            if (!destroyed) {
              endedEl.hidden = false;
            }
          }).catch(function (err) {
            running = false;
            if (!destroyed) {
              screenEl.textContent = 'Slay the CLI error: ' + (err && err.message ? err.message : String(err));
            }
          });
        })
        .catch(function (err) {
          if (!destroyed) {
            screenEl.textContent = 'Unable to load Slay the CLI:\n' + (err && err.message ? err.message : String(err));
          }
        });
    }

    // Keyboard input handling (scoped to focused viewport)
    function onKeyDown(e) {
      if (destroyed || !running) return;
      var bytes = keyEventToBytes(e);
      if (bytes === null) return;
      e.preventDefault();
      e.stopPropagation();
      sendInput(bytes);
    }

    viewportEl.addEventListener('keydown', onKeyDown);
    viewportEl.addEventListener('pointerdown', function () {
      viewportEl.focus();
    });

    // Toolbar & quick-key buttons
    containerEl.addEventListener('click', function (e) {
      var sendBtn = e.target.closest('[data-send]');
      if (sendBtn) {
        e.preventDefault();
        viewportEl.focus();
        sendInput(sendBtn.getAttribute('data-send'));
        return;
      }

      var actBtn = e.target.closest('[data-slay]');
      if (!actBtn) return;
      onClickSound();
      var act = actBtn.getAttribute('data-slay');
      if (act === 'max') {
        onMaximize();
        global.setTimeout(function () {
          if (measureTerminalGrid()) {
            for (var i = 0; i < resizeCbs.length; i++) resizeCbs[i]();
          }
          viewportEl.focus();
        }, 40);
      } else if (act === 'restart') {
        launchGame();
      } else if (act === 'clear-save') {
        if (global.SlayTheCli) global.SlayTheCli.clearSave();
        launchGame();
      } else if (act === 'controls') {
        onShowControls();
      } else if (act === 'quit-win') {
        onClose();
      }
    });

    // Observe window resizes for Anthony's fluid layout
    if (typeof global.ResizeObserver !== 'undefined') {
      resizeObserver = new global.ResizeObserver(function () {
        if (destroyed) return;
        if (measureTerminalGrid() && running) {
          for (var i = 0; i < resizeCbs.length; i++) resizeCbs[i]();
        }
      });
      resizeObserver.observe(viewportEl);
    }

    global.setTimeout(launchGame, 30);

    return {
      focus: function () {
        if (viewportEl) viewportEl.focus();
      },
      destroy: function () {
        destroyed = true;
        stopCurrentRun();
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
      }
    };
  }

  // =========================================================================
  // 2. Snake 96 (SNAKE.EXE)
  // =========================================================================
  function createSnakeSession(containerEl, options) {
    var onClickSound = (options && options.onClickSound) || function () {};
    var onEatSound = (options && options.onEatSound) || function () {};
    var onGameOverSound = (options && options.onGameOverSound) || function () {};

    var BEST_KEY = 'pk_w96_snake_best_v1';
    var bestScore = 0;
    try {
      bestScore = parseInt(global.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    } catch (e) {}

    containerEl.innerHTML =
      '<div class="w96-snake-wrap">' +
        '<div class="w96-game-hud">' +
          '<div class="w96-led-box">SCORE <span data-sn-score>000</span></div>' +
          '<div class="w96-led-box">BEST <span data-sn-best>' + String(bestScore).padStart(3, '0') + '</span></div>' +
          '<div style="display:flex;gap:4px;align-items:center;margin-left:auto;">' +
            '<label style="font-size:11px;">Speed:</label>' +
            '<select class="w96-select" data-sn-speed aria-label="Snake speed">' +
              '<option value="145">Chill</option>' +
              '<option value="105" selected>Classic</option>' +
              '<option value="72">Turbo</option>' +
            '</select>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-sn-pause>Pause</button>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-sn-restart>New</button>' +
          '</div>' +
        '</div>' +
        '<div class="w96-snake-stage" tabindex="0" data-sn-stage>' +
          '<canvas class="w96-snake-canvas" width="432" height="324" data-sn-canvas></canvas>' +
        '</div>' +
        '<div class="w96-snake-footer">' +
          '<span data-sn-msg>Use Arrow keys or WASD to play (Space = Pause)</span>' +
          '<div class="w96-dpad">' +
            '<button type="button" class="w95-btn w95-btn-sm" data-dir="up" aria-label="Up">&#8593;</button>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-dir="left" aria-label="Left">&#8592;</button>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-dir="down" aria-label="Down">&#8595;</button>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-dir="right" aria-label="Right">&#8594;</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var stageEl = containerEl.querySelector('[data-sn-stage]');
    var canvas = containerEl.querySelector('[data-sn-canvas]');
    var ctx = canvas.getContext('2d');
    var scoreEl = containerEl.querySelector('[data-sn-score]');
    var bestEl = containerEl.querySelector('[data-sn-best]');
    var speedEl = containerEl.querySelector('[data-sn-speed]');
    var pauseBtn = containerEl.querySelector('[data-sn-pause]');
    var restartBtn = containerEl.querySelector('[data-sn-restart]');
    var msgEl = containerEl.querySelector('[data-sn-msg]');

    var COLS = 24;
    var ROWS = 18;
    var CELL = 18;

    var snake = [];
    var dir = { x: 1, y: 0 };
    var queue = [];
    var food = { x: 16, y: 9 };
    var score = 0;
    var paused = false;
    var gameOver = false;
    var started = false;
    var timerId = null;
    var destroyed = false;

    function spawnFood() {
      var free = [];
      for (var y = 0; y < ROWS; y++) {
        for (var x = 0; x < COLS; x++) {
          var hit = false;
          for (var i = 0; i < snake.length; i++) {
            if (snake[i].x === x && snake[i].y === y) { hit = true; break; }
          }
          if (!hit) free.push({ x: x, y: y });
        }
      }
      if (free.length === 0) return null;
      return free[Math.floor(Math.random() * free.length)];
    }

    function resetGame() {
      snake = [
        { x: 7, y: 9 },
        { x: 6, y: 9 },
        { x: 5, y: 9 },
        { x: 4, y: 9 }
      ];
      dir = { x: 1, y: 0 };
      queue = [];
      score = 0;
      paused = false;
      gameOver = false;
      started = false;
      food = spawnFood() || { x: 16, y: 9 };
      scoreEl.textContent = '000';
      pauseBtn.textContent = 'Pause';
      msgEl.textContent = 'Press any Arrow / WASD key to start!';
      draw();
      scheduleTick();
      stageEl.focus();
    }

    function scheduleTick() {
      if (timerId) global.clearInterval(timerId);
      var ms = parseInt(speedEl.value, 10) || 105;
      timerId = global.setInterval(step, ms);
    }

    function enqueueDir(nx, ny) {
      if (gameOver) {
        resetGame();
        return;
      }
      if (!started) {
        started = true;
        msgEl.textContent = 'Eat apples, avoid walls & tail! (Space = Pause)';
      }
      var last = queue.length > 0 ? queue[queue.length - 1] : dir;
      if (last.x === -nx && last.y === -ny) return;
      if (last.x === nx && last.y === ny) return;
      if (queue.length < 3) queue.push({ x: nx, y: ny });
    }

    function step() {
      if (destroyed || paused || gameOver || !started) return;
      if (queue.length > 0) dir = queue.shift();

      var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
        endGame();
        return;
      }
      for (var i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
          endGame();
          return;
        }
      }

      snake.unshift(head);
      if (food && head.x === food.x && head.y === food.y) {
        score += 10;
        scoreEl.textContent = String(score).padStart(3, '0');
        onEatSound();
        if (score > bestScore) {
          bestScore = score;
          bestEl.textContent = String(bestScore).padStart(3, '0');
          try { global.localStorage.setItem(BEST_KEY, String(bestScore)); } catch (e) {}
        }
        food = spawnFood();
        if (!food) {
          gameOver = true;
          msgEl.textContent = 'YOU WIN! Perfect board! Press Enter or New to replay.';
        }
      } else {
        snake.pop();
      }
      draw();
    }

    function endGame() {
      gameOver = true;
      onGameOverSound();
      msgEl.textContent = 'Game Over! Score: ' + score + ' — Press Enter or click New.';
      draw();
    }

    function draw() {
      ctx.fillStyle = '#0b1e1e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle retro grid
      ctx.strokeStyle = '#123030';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= COLS; gx++) {
        ctx.beginPath();
        ctx.moveTo(gx * CELL + 0.5, 0);
        ctx.lineTo(gx * CELL + 0.5, canvas.height);
        ctx.stroke();
      }
      for (var gy = 0; gy <= ROWS; gy++) {
        ctx.beginPath();
        ctx.moveTo(0, gy * CELL + 0.5);
        ctx.lineTo(canvas.width, gy * CELL + 0.5);
        ctx.stroke();
      }

      // Apple
      if (food) {
        var fx = food.x * CELL;
        var fy = food.y * CELL;
        ctx.fillStyle = '#e53935';
        ctx.fillRect(fx + 3, fy + 4, CELL - 6, CELL - 6);
        ctx.fillStyle = '#ff8a80';
        ctx.fillRect(fx + 5, fy + 6, 3, 3);
        ctx.fillStyle = '#66bb6a';
        ctx.fillRect(fx + 8, fy + 1, 4, 3);
      }

      // Snake
      for (var i = snake.length - 1; i >= 0; i--) {
        var seg = snake[i];
        var sx = seg.x * CELL;
        var sy = seg.y * CELL;
        ctx.fillStyle = i === 0 ? '#76ff03' : (i % 2 === 0 ? '#00c853' : '#00a844');
        ctx.fillRect(sx + 1, sy + 1, CELL - 2, CELL - 2);
        ctx.fillStyle = i === 0 ? '#ccff90' : '#69f0ae';
        ctx.fillRect(sx + 2, sy + 2, CELL - 6, 2);
        if (i === 0) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(sx + 5, sy + 5, 2, 2);
          ctx.fillRect(sx + 11, sy + 5, 2, 2);
        }
      }

      if (gameOver || paused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffff00';
        ctx.font = 'bold 22px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(paused ? 'PAUSED' : 'GAME OVER', canvas.width / 2, canvas.height / 2 - 6);
        ctx.fillStyle = '#ffffff';
        ctx.font = '13px "Tahoma", sans-serif';
        ctx.fillText(
          paused ? 'Press Space to Resume' : 'Score: ' + score + ' · Press Enter to Play Again',
          canvas.width / 2,
          canvas.height / 2 + 18
        );
      }
    }

    stageEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); enqueueDir(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); enqueueDir(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); enqueueDir(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); enqueueDir(1, 0); }
      else if (e.key === ' ') {
        e.preventDefault();
        if (!gameOver && started) {
          paused = !paused;
          pauseBtn.textContent = paused ? 'Resume' : 'Pause';
          draw();
        }
      } else if (e.key === 'Enter' && gameOver) {
        e.preventDefault();
        resetGame();
      }
    });

    pauseBtn.addEventListener('click', function () {
      onClickSound();
      if (gameOver || !started) return;
      paused = !paused;
      pauseBtn.textContent = paused ? 'Resume' : 'Pause';
      draw();
      stageEl.focus();
    });

    restartBtn.addEventListener('click', function () {
      onClickSound();
      resetGame();
    });

    speedEl.addEventListener('change', function () {
      scheduleTick();
      stageEl.focus();
    });

    containerEl.addEventListener('click', function (e) {
      var dBtn = e.target.closest('[data-dir]');
      if (!dBtn) return;
      var d = dBtn.getAttribute('data-dir');
      if (d === 'up') enqueueDir(0, -1);
      else if (d === 'down') enqueueDir(0, 1);
      else if (d === 'left') enqueueDir(-1, 0);
      else if (d === 'right') enqueueDir(1, 0);
      stageEl.focus();
    });

    resetGame();

    return {
      destroy: function () {
        destroyed = true;
        if (timerId) {
          global.clearInterval(timerId);
          timerId = null;
        }
      }
    };
  }

  // =========================================================================
  // 3. Minesweeper 96 (WINMINE.EXE)
  // =========================================================================
  function createMinesweeperSession(containerEl, options) {
    var onClickSound = (options && options.onClickSound) || function () {};
    var onWinSound = (options && options.onWinSound) || function () {};

    var PRESETS = {
      beginner: { rows: 9, cols: 9, mines: 10 },
      intermediate: { rows: 14, cols: 14, mines: 30 }
    };

    var currentPreset = 'beginner';
    var rows = 9, cols = 9, totalMines = 10;
    var board = [];
    var firstClick = true;
    var gameOver = false;
    var won = false;
    var flagMode = false;
    var flagsPlaced = 0;
    var revealedCount = 0;
    var seconds = 0;
    var timerId = null;
    var destroyed = false;

    containerEl.innerHTML =
      '<div class="w96-mine-wrap">' +
        '<div class="win95-toolbar" style="padding:3px 4px;margin-bottom:6px;">' +
          '<button type="button" class="w95-btn w95-btn-sm is-active-tool" data-ms-mode="beginner">Beginner (9x9)</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-ms-mode="intermediate">Intermediate (14x14)</button>' +
          '<button type="button" class="w95-btn w95-btn-sm" data-ms-flag style="margin-left:auto;">Flag Mode: Off</button>' +
        '</div>' +
        '<div class="w96-mine-panel w95-sunken-thin">' +
          '<div class="w96-mine-header">' +
            '<div class="w96-led-counter" data-ms-mines>010</div>' +
            '<button type="button" class="w95-btn w96-mine-face" data-ms-face title="New Game">:)</button>' +
            '<div class="w96-led-counter" data-ms-timer>000</div>' +
          '</div>' +
          '<div class="w96-mine-grid" data-ms-grid></div>' +
        '</div>' +
        '<div style="font-size:11px;margin-top:6px;color:#202020;text-align:center;" data-ms-status>' +
          'Left-click to reveal · Right-click (or Flag Mode) to flag mines' +
        '</div>' +
      '</div>';

    var gridEl = containerEl.querySelector('[data-ms-grid]');
    var minesEl = containerEl.querySelector('[data-ms-mines]');
    var timerEl = containerEl.querySelector('[data-ms-timer]');
    var faceBtn = containerEl.querySelector('[data-ms-face]');
    var flagBtn = containerEl.querySelector('[data-ms-flag]');
    var statusEl = containerEl.querySelector('[data-ms-status]');

    function formatLed(n) {
      var clamped = Math.max(-99, Math.min(999, n));
      if (clamped < 0) return '-' + String(Math.abs(clamped)).padStart(2, '0');
      return String(clamped).padStart(3, '0');
    }

    function stopTimer() {
      if (timerId) {
        global.clearInterval(timerId);
        timerId = null;
      }
    }

    function startTimer() {
      if (timerId) return;
      timerId = global.setInterval(function () {
        if (destroyed || gameOver || won) { stopTimer(); return; }
        seconds = Math.min(999, seconds + 1);
        timerEl.textContent = formatLed(seconds);
      }, 1000);
    }

    function neighbors(r, c) {
      var list = [];
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          var nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) list.push([nr, nc]);
        }
      }
      return list;
    }

    function placeMines(safeR, safeC) {
      var placed = 0;
      while (placed < totalMines) {
        var r = Math.floor(Math.random() * rows);
        var c = Math.floor(Math.random() * cols);
        if (board[r][c].mine) continue;
        if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
        board[r][c].mine = true;
        placed++;
      }
      for (var r2 = 0; r2 < rows; r2++) {
        for (var c2 = 0; c2 < cols; c2++) {
          var cnt = 0;
          var nbs = neighbors(r2, c2);
          for (var i = 0; i < nbs.length; i++) {
            if (board[nbs[i][0]][nbs[i][1]].mine) cnt++;
          }
          board[r2][c2].adj = cnt;
        }
      }
    }

    function initBoard() {
      stopTimer();
      var spec = PRESETS[currentPreset];
      rows = spec.rows;
      cols = spec.cols;
      totalMines = spec.mines;
      board = [];
      firstClick = true;
      gameOver = false;
      won = false;
      flagsPlaced = 0;
      revealedCount = 0;
      seconds = 0;

      for (var r = 0; r < rows; r++) {
        var row = [];
        for (var c = 0; c < cols; c++) {
          row.push({ mine: false, adj: 0, open: false, flag: false, boom: false });
        }
        board.push(row);
      }

      minesEl.textContent = formatLed(totalMines);
      timerEl.textContent = '000';
      faceBtn.textContent = ':)';
      statusEl.textContent = 'Left-click to reveal · Right-click (or Flag Mode) to flag mines';
      renderBoard();
    }

    function revealCell(r, c) {
      var cell = board[r][c];
      if (cell.open || cell.flag || gameOver || won) return;

      if (firstClick) {
        firstClick = false;
        placeMines(r, c);
        startTimer();
      }

      if (cell.mine) {
        cell.open = true;
        cell.boom = true;
        gameOver = true;
        stopTimer();
        faceBtn.textContent = 'X(';
        statusEl.textContent = 'Boom! Click :) to try again.';
        for (var rr = 0; rr < rows; rr++) {
          for (var cc = 0; cc < cols; cc++) {
            if (board[rr][cc].mine) board[rr][cc].open = true;
          }
        }
        renderBoard();
        return;
      }

      // BFS flood-fill for zeros
      var stack = [[r, c]];
      while (stack.length > 0) {
        var cur = stack.pop();
        var cr = cur[0], cc2 = cur[1];
        var item = board[cr][cc2];
        if (item.open || item.flag || item.mine) continue;
        item.open = true;
        revealedCount++;
        if (item.adj === 0) {
          var nbs = neighbors(cr, cc2);
          for (var i = 0; i < nbs.length; i++) {
            var nr = nbs[i][0], nc = nbs[i][1];
            if (!board[nr][nc].open && !board[nr][nc].flag) stack.push([nr, nc]);
          }
        }
      }

      if (revealedCount === rows * cols - totalMines) {
        won = true;
        stopTimer();
        faceBtn.textContent = 'B)';
        minesEl.textContent = '000';
        statusEl.textContent = 'Cleared all ' + totalMines + ' mines in ' + seconds + 's! Go Bears!';
        for (var wr = 0; wr < rows; wr++) {
          for (var wc = 0; wc < cols; wc++) {
            if (board[wr][wc].mine) board[wr][wc].flag = true;
          }
        }
        onWinSound();
      }
      renderBoard();
    }

    function toggleFlag(r, c) {
      if (gameOver || won) return;
      var cell = board[r][c];
      if (cell.open) return;
      cell.flag = !cell.flag;
      flagsPlaced += cell.flag ? 1 : -1;
      minesEl.textContent = formatLed(totalMines - flagsPlaced);
      renderBoard();
    }

    function renderBoard() {
      gridEl.style.gridTemplateColumns = 'repeat(' + cols + ', 22px)';
      var html = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var cell = board[r][c];
          var cls = 'w96-mine-cell';
          var txt = '';
          if (cell.open) {
            cls += ' is-open';
            if (cell.boom) { cls += ' is-boom'; txt = '*'; }
            else if (cell.mine) { txt = '*'; }
            else if (cell.adj > 0) { cls += ' n-' + cell.adj; txt = String(cell.adj); }
          } else if (cell.flag) {
            cls += ' is-flag';
            txt = 'P';
          }
          html.push(
            '<button type="button" class="' + cls + '" data-r="' + r + '" data-c="' + c + '" aria-label="Cell ' + (r + 1) + ',' + (c + 1) + '">' +
              (txt === 'P' ? '<span style="color:#cc0000;">&#9873;</span>' : (txt === '*' ? '&#10038;' : txt)) +
            '</button>'
          );
        }
      }
      gridEl.innerHTML = html.join('');
    }

    gridEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.w96-mine-cell');
      if (!btn) return;
      onClickSound();
      var r = parseInt(btn.getAttribute('data-r'), 10);
      var c = parseInt(btn.getAttribute('data-c'), 10);
      if (flagMode) toggleFlag(r, c);
      else revealCell(r, c);
    });

    gridEl.addEventListener('contextmenu', function (e) {
      var btn = e.target.closest('.w96-mine-cell');
      if (!btn) return;
      e.preventDefault();
      var r = parseInt(btn.getAttribute('data-r'), 10);
      var c = parseInt(btn.getAttribute('data-c'), 10);
      toggleFlag(r, c);
    });

    faceBtn.addEventListener('click', function () {
      onClickSound();
      initBoard();
    });

    flagBtn.addEventListener('click', function () {
      onClickSound();
      flagMode = !flagMode;
      flagBtn.textContent = flagMode ? 'Flag Mode: ON' : 'Flag Mode: Off';
      flagBtn.classList.toggle('is-active-tool', flagMode);
    });

    containerEl.addEventListener('click', function (e) {
      var modeBtn = e.target.closest('[data-ms-mode]');
      if (!modeBtn) return;
      onClickSound();
      currentPreset = modeBtn.getAttribute('data-ms-mode');
      var all = containerEl.querySelectorAll('[data-ms-mode]');
      for (var i = 0; i < all.length; i++) {
        all[i].classList.toggle('is-active-tool', all[i] === modeBtn);
      }
      initBoard();
    });

    initBoard();

    return {
      destroy: function () {
        destroyed = true;
        stopTimer();
      }
    };
  }

  // =========================================================================
  // 4. Games Folder Explorer Renderer
  // =========================================================================
  function renderGamesFolder(containerEl, onLaunch) {
    containerEl.innerHTML =
      '<div class="w96-games-grid">' +
        '<div class="w96-game-card" data-game-card="slay" tabindex="0">' +
          '<div class="w96-game-card-top">' +
            '<span data-w95-icon="slay" data-w95-size="32"></span>' +
            '<div>' +
              '<div class="w96-game-card-title">Slay the CLI <span class="w96-game-exe">SLAY.EXE</span></div>' +
              '<div class="w96-game-card-author">by <a href="https://github.com/anthonykrivonos/slay-the-cli" target="_blank" rel="noopener">Anthony Krivonos</a></div>' +
            '</div>' +
          '</div>' +
          '<p class="w96-game-card-desc">The purest way to play the greatest game of all time. All 4 characters, 370 cards, 181 relics, Ascension 0-20, Acts 1-4 + the Heart — straight from the command prompt.</p>' +
          '<div class="w95-item-actions">' +
            '<button type="button" class="w95-btn w95-btn-primary" data-play-game="slay"><span data-w95-icon="slay" data-w95-size="14"></span><span>Play Slay the CLI</span></button>' +
            '<a class="w95-btn" href="https://github.com/anthonykrivonos/slay-the-cli" target="_blank" rel="noopener"><span data-w95-icon="github" data-w95-size="14"></span><span>GitHub</span></a>' +
          '</div>' +
        '</div>' +

        '<div class="w96-game-card" data-game-card="snake" tabindex="0">' +
          '<div class="w96-game-card-top">' +
            '<span data-w95-icon="snake" data-w95-size="32"></span>' +
            '<div>' +
              '<div class="w96-game-card-title">Snake 96 <span class="w96-game-exe">SNAKE.EXE</span></div>' +
              '<div class="w96-game-card-author">Arcade Classic</div>' +
            '</div>' +
          '</div>' +
          '<p class="w96-game-card-desc">Guide your snake across the grid, eat apples to grow longer, and avoid the walls and your own tail. Features 3 speed settings and high-score tracking.</p>' +
          '<div class="w95-item-actions">' +
            '<button type="button" class="w95-btn" data-play-game="snake"><span data-w95-icon="snake" data-w95-size="14"></span><span>Play Snake 96</span></button>' +
          '</div>' +
        '</div>' +

        '<div class="w96-game-card" data-game-card="minesweeper" tabindex="0">' +
          '<div class="w96-game-card-top">' +
            '<span data-w95-icon="minesweeper" data-w95-size="32"></span>' +
            '<div>' +
              '<div class="w96-game-card-title">Minesweeper 96 <span class="w96-game-exe">WINMINE.EXE</span></div>' +
              '<div class="w96-game-card-author">Windows 96 Entertainment Pack</div>' +
            '</div>' +
          '</div>' +
          '<p class="w96-game-card-desc">Clear the minefield without detonating a single mine. Use logic, numbered clues, and flags across Beginner (9x9) and Intermediate (14x14) boards.</p>' +
          '<div class="w95-item-actions">' +
            '<button type="button" class="w95-btn" data-play-game="minesweeper"><span data-w95-icon="minesweeper" data-w95-size="14"></span><span>Play Minesweeper 96</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="w96-legal-note">' +
        'Note: <em>Slay the CLI</em> is an unofficial, non-commercial fan port by Anthony Krivonos (embedded with author permission), not affiliated with Mega Crit Games LLC. Support the original creators — buy <em>Slay the Spire</em>!' +
      '</div>';

    if (global.Win95Icons) {
      global.Win95Icons.hydrate(containerEl);
    }

    containerEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-play-game]');
      if (btn) {
        onLaunch(btn.getAttribute('data-play-game'));
      }
    });

    containerEl.addEventListener('dblclick', function (e) {
      if (e.target.closest('a, button')) return;
      var card = e.target.closest('[data-game-card]');
      if (card) onLaunch(card.getAttribute('data-game-card'));
    });
  }

  global.Win95Games = {
    renderGamesFolder: renderGamesFolder,
    createSlay: createSlaySession,
    createSnake: createSnakeSession,
    createMinesweeper: createMinesweeperSession
  };
})(window);
