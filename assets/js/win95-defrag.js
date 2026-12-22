/* ==========================================================================
   Authentic Windows 95 Disk Defragmenter (DEFRAG.EXE)
   ~60-second realistic cluster-map defragmentation animation
   ========================================================================== */
(function (global) {
  'use strict';

  var COLS = 48;
  var ROWS = 22;
  var TOTAL = COLS * ROWS; // 1056 clusters
  var CELL = 11;
  var GAP = 1;
  var STEP = CELL + GAP;

  // Cluster states
  var FREE = 0;
  var OPT = 1;      // Optimized / contiguous (dark navy)
  var FRAG = 2;     // Fragmented / needs moving (cyan)
  var READING = 3;  // Currently reading (bright red)
  var WRITING = 4;  // Currently writing (bright green)
  var UNMOV = 5;    // Unmovable system file (red-slashed white)
  var END_DATA = 6; // Low-priority data (amber)

  var FILES = [
    'C:\\WINDOWS\\SYSTEM\\VMM32.VXD',
    'C:\\PHILLIP\\PAPERS\\DELTA_MODULAR_IP.TEX',
    'C:\\PHILLIP\\PAPERS\\CONGRUENCY_SUBMODULAR.PDF',
    'C:\\PHILLIP\\PAPERS\\DERIVATIVE_FREE_CONVEX.PDF',
    'C:\\PHILLIP\\PAPERS\\BINARY_FIRST_ORDER.TEX',
    'C:\\PHILLIP\\PAPERS\\UNIVERSAL_TRANSFER_ICML.PDF',
    'C:\\PHILLIP\\QUANTUM\\NASA_QUAIL_QUBO.DAT',
    'C:\\PHILLIP\\QUANTUM\\MIND_THE_O_TILDE.LOG',
    'C:\\PHILLIP\\TEACHING\\INDENG_142B_ML.PPT',
    'C:\\PHILLIP\\TEACHING\\INDENG_240_OPT.PPT',
    'C:\\PHILLIP\\TEACHING\\HALLOWEEN_BEAR_2025.BMP',
    'C:\\PHILLIP\\LEAN4\\ORACLE_GAP_PROOF.LEAN',
    'C:\\PHILLIP\\MUSIC\\BASS_LINE_DEMO.WAV',
    'C:\\PHILLIP\\SOCCER\\WEEKEND_MATCH.TXT',
    'C:\\WINDOWS\\EXPLORER.EXE',
    'C:\\WINDOWS\\WIN386.SWP'
  ];

  function createDefragSession(containerEl, options) {
    var onClose = (options && options.onClose) || function () {};
    var onShowLegend = (options && options.onShowLegend) || function () {};
    var playTick = (options && options.playTick) || function () {};
    var playDone = (options && options.playDone) || function () {};

    containerEl.innerHTML =
      '<div class="w95-defrag-wrap">' +
        '<div class="w95-defrag-top">' +
          '<div class="w95-defrag-info">' +
            '<div class="w95-defrag-status" data-defrag-status>Checking drive C: for errors...</div>' +
            '<div class="w95-defrag-file" data-defrag-file>Preparing Drive C: (PHILLIP95) — 1,056 clusters</div>' +
            '<div class="w95-progress-track" data-defrag-progress aria-label="Defragmentation progress"></div>' +
            '<div class="w95-defrag-meta-row">' +
              '<span data-defrag-pct>0% Complete</span>' +
              '<span data-defrag-elapsed>Elapsed: 00:00</span>' +
            '</div>' +
          '</div>' +
          '<div class="w95-defrag-controls">' +
            '<button type="button" class="w95-btn" data-defrag-pause><span><u>P</u>ause</span></button>' +
            '<button type="button" class="w95-btn" data-defrag-stop><span><u>S</u>top</span></button>' +
            '<button type="button" class="w95-btn" data-defrag-toggle><span><u>H</u>ide Details &lt;&lt;</span></button>' +
            '<button type="button" class="w95-btn" data-defrag-legend><span><u>L</u>egend</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="w95-defrag-complete-banner" data-defrag-banner hidden>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span data-w95-icon="info" data-w95-size="24"></span>' +
            '<div><strong>Defragmentation of drive C: is complete.</strong><br>You can quit Disk Defragmenter now.</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-shrink:0;">' +
            '<button type="button" class="w95-btn" data-defrag-restart>Defrag Again</button>' +
            '<button type="button" class="w95-btn w95-btn-primary" data-defrag-quit>Quit</button>' +
          '</div>' +
        '</div>' +
        '<div class="w95-defrag-details" data-defrag-details>' +
          '<div class="w95-defrag-canvas-box">' +
            '<canvas class="w95-defrag-canvas" width="' + (COLS * STEP + 1) + '" height="' + (ROWS * STEP + 1) + '" data-defrag-canvas></canvas>' +
          '</div>' +
          '<div class="w95-defrag-legend-strip">' +
            '<span class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-opt"></span>Optimized</span>' +
            '<span class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-frag"></span>Fragmented</span>' +
            '<span class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-read"></span>Reading</span>' +
            '<span class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-write"></span>Writing</span>' +
            '<span class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-free"></span>Free space</span>' +
            '<span class="w95-legend-item"><span class="w95-legend-swatch w95-swatch-unmov"></span>Unmovable</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (global.Win95Icons) {
      global.Win95Icons.hydrate(containerEl);
    }

    var statusEl = containerEl.querySelector('[data-defrag-status]');
    var fileEl = containerEl.querySelector('[data-defrag-file]');
    var progressEl = containerEl.querySelector('[data-defrag-progress]');
    var pctEl = containerEl.querySelector('[data-defrag-pct]');
    var elapsedEl = containerEl.querySelector('[data-defrag-elapsed]');
    var pauseBtn = containerEl.querySelector('[data-defrag-pause]');
    var stopBtn = containerEl.querySelector('[data-defrag-stop]');
    var toggleBtn = containerEl.querySelector('[data-defrag-toggle]');
    var legendBtn = containerEl.querySelector('[data-defrag-legend]');
    var bannerEl = containerEl.querySelector('[data-defrag-banner]');
    var restartBtn = containerEl.querySelector('[data-defrag-restart]');
    var quitBtn = containerEl.querySelector('[data-defrag-quit]');
    var detailsEl = containerEl.querySelector('[data-defrag-details]');
    var canvas = containerEl.querySelector('[data-defrag-canvas]');
    var ctx = canvas.getContext('2d');

    // Build 28 chunky Win95 progress blocks
    var BLOCK_COUNT = 28;
    var blocks = [];
    for (var b = 0; b < BLOCK_COUNT; b++) {
      var blk = document.createElement('div');
      blk.className = 'w95-progress-block';
      progressEl.appendChild(blk);
      blocks.push(blk);
    }

    // Internal simulation state
    var grid = new Uint8Array(TOTAL);
    var activeReads = [];
    var activeWrites = [];
    var paused = false;
    var stopped = false;
    var complete = false;
    var destroyed = false;
    var phase = 'scan'; // 'scan' -> 'defrag' -> 'verify' -> 'done'
    var scanCursor = 0;
    var writeCursor = 0;
    var verifyCursor = 0;
    var totalMovable = 0;
    var movedCount = 0;
    var elapsedMs = 0;
    var lastFrameTime = 0;
    var stepAccumulator = 0;
    var tickCounter = 0;
    var rafId = null;

    // Seeded pseudo-random for nice visual dispersion each run
    var seed = (Date.now() & 0xffff) || 1995;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    function initDisk() {
      grid.fill(FREE);
      activeReads = [];
      activeWrites = [];
      paused = false;
      stopped = false;
      complete = false;
      phase = 'scan';
      scanCursor = 0;
      writeCursor = 0;
      verifyCursor = 0;
      movedCount = 0;
      elapsedMs = 0;
      stepAccumulator = 0;
      tickCounter = 0;

      // First ~32 clusters already optimized (boot/system sector)
      for (var i = 0; i < 32; i++) {
        grid[i] = OPT;
      }

      // Place a few realistic unmovable system clusters (IO.SYS / swap blocks)
      var unmovStarts = [44, 158, 312, 540, 765];
      for (var u = 0; u < unmovStarts.length; u++) {
        var base = unmovStarts[u];
        var len = u === 3 ? 5 : 3;
        for (var k = 0; k < len && base + k < TOTAL; k++) {
          grid[base + k] = UNMOV;
        }
      }

      // Generate realistically fragmented clusters (~460 data blocks in scattered runs)
      var idx = 36;
      totalMovable = 0;
      while (idx < TOTAL - 18) {
        if (grid[idx] === UNMOV) {
          idx++;
          continue;
        }
        var isRun = rand() < 0.44;
        var runLen = 2 + Math.floor(rand() * 9);
        if (isRun) {
          var kind = rand() < 0.14 ? END_DATA : FRAG;
          for (var r = 0; r < runLen && idx < TOTAL - 12; r++, idx++) {
            if (grid[idx] === FREE) {
              grid[idx] = kind;
              totalMovable++;
            }
          }
        } else {
          idx += 2 + Math.floor(rand() * 11);
        }
      }

      // Advance writeCursor past initial optimized prefix
      writeCursor = 0;
      while (writeCursor < TOTAL && (grid[writeCursor] === OPT || grid[writeCursor] === UNMOV)) {
        writeCursor++;
      }

      bannerEl.hidden = true;
      pauseBtn.disabled = false;
      stopBtn.disabled = false;
      pauseBtn.innerHTML = '<span><u>P</u>ause</span>';
      stopBtn.innerHTML = '<span><u>S</u>top</span>';
      statusEl.textContent = 'Checking drive C: for errors...';
      fileEl.textContent = 'Reading File Allocation Table (FAT32)...';
      updateProgress(0);
      updateElapsed(0);
      drawGrid();
    }

    function formatTime(ms) {
      var totalSec = Math.floor(ms / 1000);
      var m = Math.floor(totalSec / 60);
      var s = totalSec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function updateElapsed(ms) {
      elapsedEl.textContent = 'Elapsed: ' + formatTime(ms);
    }

    function updateProgress(pct) {
      var clamped = Math.max(0, Math.min(100, Math.round(pct)));
      pctEl.textContent = clamped + '% Complete';
      var filled = Math.round((clamped / 100) * BLOCK_COUNT);
      for (var i = 0; i < BLOCK_COUNT; i++) {
        if (i < filled) {
          blocks[i].classList.add('is-filled');
        } else {
          blocks[i].classList.remove('is-filled');
        }
      }
    }

    function drawCell(index, overrideState) {
      var col = index % COLS;
      var row = Math.floor(index / COLS);
      var x = col * STEP + 1;
      var y = row * STEP + 1;
      var state = overrideState !== undefined ? overrideState : grid[index];

      // Background white cell
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, CELL, CELL);

      if (state === FREE) {
        return;
      }

      if (state === UNMOV) {
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(x, y, CELL, CELL);
        ctx.fillStyle = '#cc0000';
        for (var d = 0; d < CELL; d++) {
          ctx.fillRect(x + d, y + (CELL - 1 - d), 2, 1);
        }
        ctx.fillStyle = '#808080';
        ctx.fillRect(x, y, 2, 2);
        return;
      }

      var fill = '#000080';
      var hi = '#2048b8';
      var lo = '#000040';
      if (state === FRAG) {
        fill = '#00b8d4';
        hi = '#66ecff';
        lo = '#007a8c';
      } else if (state === END_DATA) {
        fill = '#e6b800';
        hi = '#ffe566';
        lo = '#997a00';
      } else if (state === READING) {
        fill = '#ff0000';
        hi = '#ff8080';
        lo = '#990000';
      } else if (state === WRITING) {
        fill = '#00cc00';
        hi = '#80ff80';
        lo = '#007700';
      }

      ctx.fillStyle = fill;
      ctx.fillRect(x, y, CELL, CELL);
      // Subtle crisp Win95 micro-bevel on each cluster block
      ctx.fillStyle = hi;
      ctx.fillRect(x, y, CELL - 1, 1);
      ctx.fillRect(x, y, 1, CELL - 1);
      ctx.fillStyle = lo;
      ctx.fillRect(x + 1, y + CELL - 1, CELL - 1, 1);
      ctx.fillRect(x + CELL - 1, y + 1, 1, CELL - 1);
    }

    function drawGrid() {
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (var i = 0; i < TOTAL; i++) {
        drawCell(i);
      }

      for (var r = 0; r < activeReads.length; r++) {
        drawCell(activeReads[r], READING);
      }
      for (var w = 0; w < activeWrites.length; w++) {
        drawCell(activeWrites[w], WRITING);
      }
    }

    function findNextFragment(afterIndex) {
      // Pick from later scattered blocks first (or nearest fragmented cluster)
      // Mix between scanning forward and grabbing trailing fragments for authentic visual sweep
      var start = Math.max(afterIndex, writeCursor);
      if (tickCounter % 5 === 0) {
        // Grab a trailing fragment from the far end to pull it inward
        for (var j = TOTAL - 1; j >= start; j--) {
          if (grid[j] === FRAG || grid[j] === END_DATA) {
            return j;
          }
        }
      }
      for (var i = start; i < TOTAL; i++) {
        if (grid[i] === FRAG || grid[i] === END_DATA) {
          return i;
        }
      }
      return -1;
    }

    function findTempFreeSlot() {
      for (var i = TOTAL - 1; i > writeCursor + 20; i--) {
        if (grid[i] === FREE) return i;
      }
      return -1;
    }

    function advanceWriteCursor() {
      while (writeCursor < TOTAL && (grid[writeCursor] === OPT || grid[writeCursor] === UNMOV)) {
        writeCursor++;
      }
    }

    function stepSimulation() {
      tickCounter++;
      activeReads = [];
      activeWrites = [];

      if (phase === 'scan') {
        statusEl.textContent = scanCursor < TOTAL / 2
          ? 'Checking drive C: for errors...'
          : 'Reading drive information...';
        fileEl.textContent = 'Analyzing cluster ' + Math.min(TOTAL, scanCursor + 32) + ' of ' + TOTAL + '...';
        for (var s = 0; s < 32 && scanCursor < TOTAL; s++, scanCursor++) {
          if (grid[scanCursor] === FRAG || grid[scanCursor] === END_DATA) {
            activeReads.push(scanCursor);
          }
        }
        updateProgress((scanCursor / TOTAL) * 4);
        if (scanCursor >= TOTAL) {
          phase = 'defrag';
          statusEl.textContent = 'Defragmenting file system...';
        }
        drawGrid();
        return;
      }

      if (phase === 'defrag') {
        advanceWriteCursor();

        // Check if writeCursor sits on a fragmented block already at the frontier
        var src = -1;
        if (writeCursor < TOTAL && (grid[writeCursor] === FRAG || grid[writeCursor] === END_DATA)) {
          // Occasionally relocate a blocking fragment out of the way first, just like Win95 DEFRAG
          if (tickCounter % 11 === 0) {
            var tmp = findTempFreeSlot();
            if (tmp !== -1) {
              grid[tmp] = grid[writeCursor];
              grid[writeCursor] = FREE;
              activeReads.push(writeCursor);
              activeWrites.push(tmp);
              playTick();
              drawGrid();
              return;
            }
          }
          src = writeCursor;
        } else {
          src = findNextFragment(writeCursor + 1);
        }

        if (src === -1 || writeCursor >= TOTAL) {
          phase = 'verify';
          verifyCursor = 0;
          statusEl.textContent = 'Verifying defragmented drive C:...';
          fileEl.textContent = 'Updating File Allocation Table...';
          drawGrid();
          return;
        }

        // Move cluster from src -> writeCursor
        if (src !== writeCursor) {
          grid[src] = FREE;
        }
        grid[writeCursor] = OPT;
        activeReads.push(src);
        activeWrites.push(writeCursor);
        // Also flash 1-2 nearby upcoming fragments as look-ahead read buffer
        if (src + 1 < TOTAL && (grid[src + 1] === FRAG || grid[src + 1] === END_DATA)) {
          activeReads.push(src + 1);
        }

        movedCount++;
        writeCursor++;
        advanceWriteCursor();

        var defragRatio = totalMovable > 0 ? Math.min(1, movedCount / totalMovable) : 1;
        var pct = 4 + defragRatio * 92; // 4% -> 96%
        updateProgress(pct);

        if (pct < 35) {
          statusEl.textContent = 'Defragmenting file system...';
        } else if (pct < 75) {
          statusEl.textContent = 'Consolidating files and free space...';
        } else {
          statusEl.textContent = 'Optimizing contiguous blocks on drive C:...';
        }

        if (tickCounter % 8 === 0) {
          var fName = FILES[Math.floor(tickCounter / 8) % FILES.length];
          fileEl.textContent = 'Moving: ' + fName + ' (cluster ' + src + ' -> ' + (writeCursor - 1) + ')';
        }

        if (tickCounter % 3 === 0) {
          playTick();
        }
        drawGrid();
        return;
      }

      if (phase === 'verify') {
        var chunk = 26;
        for (var v = 0; v < chunk && verifyCursor < TOTAL; v++, verifyCursor++) {
          if (grid[verifyCursor] === OPT) {
            activeWrites.push(verifyCursor);
          }
        }
        updateProgress(96 + (verifyCursor / TOTAL) * 4);
        if (verifyCursor >= TOTAL) {
          phase = 'done';
          complete = true;
          activeReads = [];
          activeWrites = [];
          updateProgress(100);
          statusEl.textContent = 'Drive C: is 0% fragmented — Defragmentation Complete!';
          fileEl.textContent = 'All ' + totalMovable + ' file clusters successfully optimized.';
          bannerEl.hidden = false;
          pauseBtn.disabled = true;
          stopBtn.innerHTML = '<span><u>R</u>estart</span>';
          playDone();
        }
        drawGrid();
      }
    }

    // Pace the entire run to ~60 seconds regardless of exact fragment count
    function getStepIntervalMs() {
      if (phase === 'scan') return 95;   // ~33 steps * 95ms ≈ 3.1s
      if (phase === 'verify') return 65; // ~41 steps * 65ms ≈ 2.6s
      // Defrag phase target: ~54 seconds across ~totalMovable * 1.09 steps
      var estimatedSteps = Math.max(250, totalMovable * 1.09);
      return Math.max(70, Math.min(145, 54000 / estimatedSteps));
    }

    function loop(now) {
      if (destroyed) return;
      if (!lastFrameTime) lastFrameTime = now;
      var dt = Math.min(250, now - lastFrameTime);
      lastFrameTime = now;

      if (!paused && !stopped && !complete) {
        elapsedMs += dt;
        updateElapsed(elapsedMs);
        stepAccumulator += dt;
        var interval = getStepIntervalMs();
        if (stepAccumulator >= interval) {
          stepAccumulator -= interval;
          stepSimulation();
        }
      }

      if (!complete && !stopped) {
        rafId = global.requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    function startLoop() {
      if (rafId) global.cancelAnimationFrame(rafId);
      lastFrameTime = 0;
      rafId = global.requestAnimationFrame(loop);
    }

    // Controls
    pauseBtn.addEventListener('click', function () {
      if (stopped || complete) return;
      paused = !paused;
      pauseBtn.innerHTML = paused ? '<span><u>R</u>esume</span>' : '<span><u>P</u>ause</span>';
      statusEl.textContent = paused
        ? 'Defragmenting Drive C: (Paused)'
        : 'Defragmenting file system...';
    });

    stopBtn.addEventListener('click', function () {
      if (complete || stopped) {
        initDisk();
        startLoop();
        return;
      }
      stopped = true;
      paused = false;
      activeReads = [];
      activeWrites = [];
      drawGrid();
      statusEl.textContent = 'Defragmentation stopped by user.';
      fileEl.textContent = 'Click Restart to begin defragmenting Drive C: again.';
      pauseBtn.disabled = true;
      stopBtn.innerHTML = '<span><u>R</u>estart</span>';
    });

    toggleBtn.addEventListener('click', function () {
      var hiding = !detailsEl.classList.contains('is-hidden');
      detailsEl.classList.toggle('is-hidden', hiding);
      toggleBtn.innerHTML = hiding ? '<span><u>S</u>how Details &gt;&gt;</span>' : '<span><u>H</u>ide Details &lt;&lt;</span>';
    });

    legendBtn.addEventListener('click', function () {
      onShowLegend();
    });

    restartBtn.addEventListener('click', function () {
      initDisk();
      startLoop();
    });

    quitBtn.addEventListener('click', function () {
      onClose();
    });

    initDisk();
    startLoop();

    return {
      destroy: function () {
        destroyed = true;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  }

  global.Win95Defrag = {
    create: createDefragSession
  };
})(window);
