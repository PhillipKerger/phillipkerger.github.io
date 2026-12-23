/* ==========================================================================
   Windows 96 Media Player (MPLAYER.EXE) & Gapless Web Audio Music Engine
   Uses AudioBufferSourceNode on lossless FLAC for sample-accurate 0ms loops!
   Tracks: riverlands.wav (default loop) & zanarkand.wav by Phillip Kerger
   ========================================================================== */
(function (global) {
  'use strict';

  var TRACKS = [
    {
      id: 'riverlands',
      file: 'riverlands.wav',
      subtitle: 'The Riverlands - Octopath Traveler - Win96',
      path: 'C:\\Phillip\\Music\\riverlands.wav',
      flac: '/assets/audio/riverlands.flac?v=96.11',
      m4a: '/assets/audio/riverlands.m4a?v=96.11',
      duration: 128.0
    },
    {
      id: 'zanarkand',
      file: 'zanarkand.wav',
      subtitle: 'Zanarkand - Final Fantasy X - Win96',
      path: 'C:\\Phillip\\Music\\zanarkand.wav',
      flac: '/assets/audio/zanarkand.flac?v=96.11',
      m4a: '/assets/audio/zanarkand.m4a?v=96.11',
      duration: 72.0
    }
  ];

  var audioCtx = null;
  var gainNode = null;
  var analyserNode = null;
  var analyserBins = null;
  var activeSource = null;
  var bufferCache = {}; // trackId -> AudioBuffer
  var fetchPromises = {}; // trackId -> Promise<AudioBuffer>

  var startedAtCtxTime = 0; // ctx.currentTime when activeSource started
  var startOffsetSec = 0;   // buffer offset where activeSource started
  var playToken = 0;        // cancels stale async loads when user pauses/switches
  var tickTimer = null;

  var listeners = [];
  var state = {
    trackIndex: 0,
    status: 'stopped', // 'stopped' | 'loading' | 'playing' | 'paused'
    loop: true,
    volume: 0.30, // Gentle 30% default volume
    currentTime: 0,
    duration: TRACKS[0].duration,
    error: ''
  };

  function getTrack() {
    return TRACKS[state.trackIndex] || TRACKS[0];
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      var Ctor = global.AudioContext || global.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
      gainNode = audioCtx.createGain();
      gainNode.gain.value = state.volume;
      analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 64;
      analyserNode.smoothingTimeConstant = 0.78;
      analyserBins = new Uint8Array(analyserNode.frequencyBinCount);
      gainNode.connect(analyserNode);
      analyserNode.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function fetchAndDecode(track, ctx) {
    if (bufferCache[track.id]) return Promise.resolve(bufferCache[track.id]);
    if (fetchPromises[track.id]) return fetchPromises[track.id];

    function tryUrl(url) {
      return global.fetch(url, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.arrayBuffer();
        })
        .then(function (arrBuf) {
          return new Promise(function (resolve, reject) {
            var p = ctx.decodeAudioData(arrBuf, resolve, reject);
            if (p && typeof p.then === 'function') {
              p.then(resolve, reject);
            }
          });
        });
    }

    // Prefer lossless FLAC (0 priming samples -> sample-exact gapless loop!)
    var p = tryUrl(track.flac)
      .catch(function () { return tryUrl(track.m4a); })
      .then(function (decoded) {
        bufferCache[track.id] = decoded;
        delete fetchPromises[track.id];
        return decoded;
      })
      .catch(function (err) {
        delete fetchPromises[track.id];
        throw err;
      });

    fetchPromises[track.id] = p;
    return p;
  }

  function getLivePlaybackTime() {
    if (state.status !== 'playing' || !audioCtx || !activeSource) {
      return state.currentTime;
    }
    var dur = state.duration || getTrack().duration;
    var elapsed = Math.max(0, audioCtx.currentTime - startedAtCtxTime);
    var pos = startOffsetSec + elapsed;
    if (state.loop && dur > 0) {
      return pos % dur;
    }
    return Math.min(dur, pos);
  }

  function stopSourceNode() {
    if (activeSource) {
      try { activeSource.onended = null; } catch (e) {}
      try { activeSource.stop(); } catch (e) {}
      try { activeSource.disconnect(); } catch (e) {}
      activeSource = null;
    }
    if (tickTimer) {
      global.clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state, getTrack()); } catch (e) {}
    }
  }

  function startBufferAt(buffer, offsetSec, track) {
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    stopSourceNode();

    // Sample-accurate loop boundary (exact bar-locked duration, zero trailing pad)
    var loopEnd = Math.min(buffer.duration, track.duration || buffer.duration);
    state.duration = loopEnd;
    var safeOffset = Math.max(0, Math.min(loopEnd - 0.01, offsetSec || 0));

    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = state.loop;
    src.loopStart = 0;
    src.loopEnd = loopEnd;
    src.connect(gainNode);

    if (gainNode) {
      gainNode.gain.setValueAtTime(state.volume, ctx.currentTime);
    }

    activeSource = src;
    startedAtCtxTime = ctx.currentTime;
    startOffsetSec = safeOffset;
    state.currentTime = safeOffset;
    state.status = 'playing';
    state.error = '';

    src.onended = function () {
      if (activeSource !== src) return;
      if (!state.loop) {
        stopSourceNode();
        state.status = 'stopped';
        state.currentTime = 0;
        emit();
      }
    };

    if (state.loop) {
      src.start(0, safeOffset);
    } else {
      src.start(0, safeOffset, Math.max(0.01, loopEnd - safeOffset));
    }

    tickTimer = global.setInterval(function () {
      if (state.status !== 'playing') return;
      state.currentTime = getLivePlaybackTime();
      emit();
    }, 200);

    emit();
  }

  function play() {
    var ctx = ensureAudioCtx();
    if (!ctx) {
      state.error = 'Web Audio unsupported';
      emit();
      return;
    }
    var track = getTrack();
    var myToken = ++playToken;
    var offset = state.status === 'paused' ? state.currentTime : (state.currentTime || 0);

    if (bufferCache[track.id]) {
      startBufferAt(bufferCache[track.id], offset, track);
      return;
    }

    state.status = 'loading';
    state.error = '';
    emit();

    fetchAndDecode(track, ctx)
      .then(function (buf) {
        if (myToken !== playToken) return;
        startBufferAt(buf, offset, track);
      })
      .catch(function () {
        if (myToken !== playToken) return;
        state.status = 'stopped';
        state.error = 'Unable to load audio';
        emit();
      });
  }

  function pause() {
    playToken++;
    if (state.status === 'playing') {
      state.currentTime = getLivePlaybackTime();
    }
    stopSourceNode();
    state.status = 'paused';
    emit();
  }

  function stop() {
    playToken++;
    stopSourceNode();
    state.status = 'stopped';
    state.currentTime = 0;
    state.error = '';
    emit();
  }

  function rewind() {
    var wasPlaying = state.status === 'playing';
    state.currentTime = 0;
    if (wasPlaying) {
      var tr = getTrack();
      if (bufferCache[tr.id]) {
        startBufferAt(bufferCache[tr.id], 0, tr);
        return;
      }
    }
    emit();
  }

  function selectTrack(indexOrId) {
    var nextIdx = state.trackIndex;
    if (typeof indexOrId === 'number') {
      nextIdx = ((indexOrId % TRACKS.length) + TRACKS.length) % TRACKS.length;
    } else {
      for (var i = 0; i < TRACKS.length; i++) {
        if (TRACKS[i].id === indexOrId) { nextIdx = i; break; }
      }
    }
    if (nextIdx === state.trackIndex) return;

    var wasPlaying = state.status === 'playing' || state.status === 'loading';
    playToken++;
    stopSourceNode();

    state.trackIndex = nextIdx;
    var track = getTrack();
    state.currentTime = 0;
    state.duration = track.duration;
    state.error = '';

    if (wasPlaying) {
      play();
    } else {
      state.status = 'stopped';
      emit();
    }
  }

  function seek(sec) {
    var track = getTrack();
    var dur = state.duration || track.duration;
    var clamped = Math.max(0, Math.min(dur - 0.05, sec || 0));
    state.currentTime = clamped;
    if (state.status === 'playing' && bufferCache[track.id]) {
      startBufferAt(bufferCache[track.id], clamped, track);
    } else {
      emit();
    }
  }

  function setVolume(vol) {
    var clamped = Math.max(0, Math.min(1, vol));
    state.volume = clamped;
    if (gainNode && audioCtx) {
      gainNode.gain.setTargetAtTime(clamped, audioCtx.currentTime, 0.015);
    }
    emit();
  }

  function toggleLoop() {
    state.loop = !state.loop;
    if (activeSource) {
      activeSource.loop = state.loop;
    }
    emit();
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function unsubscribe() {
      listeners = listeners.filter(function (x) { return x !== fn; });
    };
  }

  function formatTime(sec) {
    var total = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function formatShortTick(sec) {
    var total = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- Classic Windows 96 Media Player Window UI ----------
  function createMediaPlayerSession(containerEl, options) {
    var onClickSound = (options && options.onClickSound) || function () {};
    var onTrackChange = (options && options.onTrackChange) || function () {};
    var onClose = (options && options.onClose) || function () {};

    var trackButtonsHtml = TRACKS.map(function (tr, idx) {
      return (
        '<button type="button" class="w95-btn w95-btn-sm w96-mp-track-btn" data-mp-track="' + tr.id + '">' +
          '<span>' + (idx + 1) + '. ' + tr.file + '</span>' +
        '</button>'
      );
    }).join('');

    containerEl.innerHTML =
      '<div class="w96-mp-wrap">' +
        '<div class="w96-mp-lcd">' +
          '<div class="w96-mp-lcd-top">' +
            '<div>' +
              '<div class="w96-mp-track" data-mp-title>riverlands.wav</div>' +
              '<div class="w96-mp-sub" data-mp-sub>The Riverlands - Octopath Traveler - Win96</div>' +
            '</div>' +
            '<div class="w96-mp-badges">' +
              '<span class="w96-mp-status" data-mp-status>STOPPED</span>' +
              '<span class="w96-mp-time" data-mp-time>00:00 / 02:08</span>' +
            '</div>' +
          '</div>' +
          '<canvas class="w96-mp-viz" width="320" height="44" data-mp-viz aria-hidden="true"></canvas>' +
        '</div>' +

        '<div class="w96-mp-trackbar">' +
          '<span class="w96-mp-trackbar-label">Track:</span>' +
          '<div class="w96-mp-trackbar-btns">' + trackButtonsHtml + '</div>' +
        '</div>' +

        '<div class="w96-mp-scrubber-box">' +
          '<input type="range" class="w96-mp-slider" min="0" max="128" step="0.1" value="0" data-mp-seek aria-label="Track position">' +
          '<div class="w96-mp-ticks" data-mp-ticks aria-hidden="true">' +
            '<span>0:00</span><span>0:32</span><span>1:04</span><span>1:36</span><span>2:08</span>' +
          '</div>' +
        '</div>' +

        '<div class="w96-mp-controls">' +
          '<div class="w96-mp-transport">' +
            '<button type="button" class="w95-btn w96-mp-btn" data-mp="play" title="Play" aria-label="Play">&#9654;</button>' +
            '<button type="button" class="w95-btn w96-mp-btn" data-mp="pause" title="Pause" aria-label="Pause">&#10074;&#10074;</button>' +
            '<button type="button" class="w95-btn w96-mp-btn" data-mp="stop" title="Stop" aria-label="Stop">&#9632;</button>' +
            '<button type="button" class="w95-btn w96-mp-btn" data-mp="rewind" title="Rewind to start" aria-label="Rewind">|&#9664;</button>' +
            '<button type="button" class="w95-btn w95-btn-sm" data-mp="loop" title="Toggle Loop">Loop: ON</button>' +
          '</div>' +
          '<div class="w96-mp-vol">' +
            '<span data-w95-icon="speaker" data-w95-size="14"></span>' +
            '<input type="range" class="w96-mp-vol-slider" min="0" max="100" value="30" data-mp-vol aria-label="Volume">' +
            '<span class="w96-mp-vol-pct" data-mp-vol-pct>30%</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (global.Win95Icons) {
      global.Win95Icons.hydrate(containerEl);
    }

    var titleEl = containerEl.querySelector('[data-mp-title]');
    var statusEl = containerEl.querySelector('[data-mp-status]');
    var subEl = containerEl.querySelector('[data-mp-sub]');
    var timeEl = containerEl.querySelector('[data-mp-time]');
    var seekEl = containerEl.querySelector('[data-mp-seek]');
    var ticksEl = containerEl.querySelector('[data-mp-ticks]');
    var volEl = containerEl.querySelector('[data-mp-vol]');
    var volPctEl = containerEl.querySelector('[data-mp-vol-pct]');
    var playBtn = containerEl.querySelector('[data-mp="play"]');
    var pauseBtn = containerEl.querySelector('[data-mp="pause"]');
    var loopBtn = containerEl.querySelector('[data-mp="loop"]');
    var trackBtns = containerEl.querySelectorAll('[data-mp-track]');
    var canvas = containerEl.querySelector('[data-mp-viz]');
    var ctx = canvas.getContext('2d');

    var isScrubbing = false;
    var destroyed = false;
    var rafId = null;

    function syncUi(st, track) {
      var tr = track || getTrack();
      var dur = st.duration || tr.duration;
      var cur = st.status === 'playing' ? getLivePlaybackTime() : st.currentTime;
      titleEl.textContent = tr.file;
      statusEl.textContent = st.status.toUpperCase();
      statusEl.className = 'w96-mp-status is-' + (st.status === 'loading' ? 'paused' : st.status);
      subEl.textContent = st.error || tr.subtitle;
      timeEl.textContent = formatTime(cur) + ' / ' + formatTime(dur);

      if (!isScrubbing) {
        seekEl.max = String(dur);
        seekEl.value = String(cur);
      }

      if (ticksEl) {
        ticksEl.innerHTML =
          '<span>0:00</span>' +
          '<span>' + formatShortTick(dur * 0.25) + '</span>' +
          '<span>' + formatShortTick(dur * 0.5) + '</span>' +
          '<span>' + formatShortTick(dur * 0.75) + '</span>' +
          '<span>' + formatShortTick(dur) + '</span>';
      }

      var volPct = Math.round(st.volume * 100);
      volEl.value = String(volPct);
      if (volPctEl) volPctEl.textContent = volPct + '%';

      playBtn.classList.toggle('is-active-tool', st.status === 'playing' || st.status === 'loading');
      pauseBtn.classList.toggle('is-active-tool', st.status === 'paused');
      loopBtn.textContent = st.loop ? 'Loop: ON' : 'Loop: Off';
      loopBtn.classList.toggle('is-active-tool', st.loop);

      for (var i = 0; i < trackBtns.length; i++) {
        trackBtns[i].classList.toggle(
          'is-active-tool',
          trackBtns[i].getAttribute('data-mp-track') === tr.id
        );
      }

      onTrackChange(tr);
    }

    function drawVisualizer(now) {
      if (destroyed) return;
      ctx.fillStyle = '#06110c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#0c2419';
      for (var y = 0; y < canvas.height; y += 4) {
        ctx.fillRect(0, y, canvas.width, 1);
      }

      var bars = 24;
      var barW = 10;
      var gap = 3;
      var startX = Math.floor((canvas.width - (bars * (barW + gap) - gap)) / 2);

      var hasFft = false;
      if (state.status === 'playing' && analyserNode && analyserBins) {
        analyserNode.getByteFrequencyData(analyserBins);
        for (var k = 0; k < analyserBins.length; k++) {
          if (analyserBins[k] > 0) { hasFft = true; break; }
        }
      }

      var t = (now || 0) * 0.0045;
      for (var i = 0; i < bars; i++) {
        var val = 0.04;
        if (state.status === 'playing') {
          if (hasFft) {
            var bin = Math.min(analyserBins.length - 1, Math.floor((i / bars) * (analyserBins.length * 0.8)));
            // Compensate slightly for gentle 30% default gain so bars stay lively
            var boost = state.volume > 0.05 ? Math.min(2.2, 0.75 / state.volume) : 0;
            val = Math.min(1, (analyserBins[bin] / 255) * boost);
          } else {
            val = 0.25 + 0.35 * Math.abs(Math.sin(t + i * 0.42));
          }
        } else if (state.status === 'paused' || state.status === 'loading') {
          val = 0.1;
        }

        var blocks = Math.max(1, Math.round(val * 10));
        for (var b = 0; b < blocks; b++) {
          var bx = startX + i * (barW + gap);
          var by = canvas.height - 4 - b * 4;
          if (b >= 8) ctx.fillStyle = '#ff5252';
          else if (b >= 6) ctx.fillStyle = '#ffd740';
          else ctx.fillStyle = '#00e676';
          ctx.fillRect(bx, by, barW, 3);
        }
      }

      rafId = global.requestAnimationFrame(drawVisualizer);
    }

    containerEl.addEventListener('click', function (e) {
      var trBtn = e.target.closest('[data-mp-track]');
      if (trBtn) {
        onClickSound();
        selectTrack(trBtn.getAttribute('data-mp-track'));
        return;
      }

      var btn = e.target.closest('[data-mp]');
      if (!btn) return;
      onClickSound();
      var act = btn.getAttribute('data-mp');
      if (act === 'play') play();
      else if (act === 'pause') pause();
      else if (act === 'stop') stop();
      else if (act === 'rewind') rewind();
      else if (act === 'loop') toggleLoop();
    });

    seekEl.addEventListener('pointerdown', function () { isScrubbing = true; });
    seekEl.addEventListener('pointerup', function () { isScrubbing = false; });
    seekEl.addEventListener('input', function () {
      var preview = parseFloat(seekEl.value) || 0;
      timeEl.textContent = formatTime(preview) + ' / ' + formatTime(state.duration || getTrack().duration);
    });
    seekEl.addEventListener('change', function () {
      isScrubbing = false;
      seek(parseFloat(seekEl.value));
    });

    volEl.addEventListener('input', function () {
      setVolume((parseFloat(volEl.value) || 0) / 100);
    });

    var unsub = subscribe(syncUi);
    syncUi(state, getTrack());
    rafId = global.requestAnimationFrame(drawVisualizer);

    return {
      close: onClose,
      destroy: function () {
        destroyed = true;
        unsub();
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  }

  global.Win95Media = {
    tracks: TRACKS,
    getTrack: getTrack,
    selectTrack: selectTrack,
    play: play,
    pause: pause,
    stop: stop,
    rewind: rewind,
    seek: seek,
    setVolume: setVolume,
    toggleLoop: toggleLoop,
    isPlaying: function () { return state.status === 'playing' || state.status === 'loading'; },
    getState: function () { return state; },
    subscribe: subscribe,
    createPlayer: createMediaPlayerSession
  };
})(window);
