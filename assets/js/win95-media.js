/* ==========================================================================
   Windows 96 Media Player (MPLAYER.EXE) & Shared Background Music Controller
   Track: zanarkand.wav (Zanarkand - Moonlit 8-bit by Phillip Kerger)
   ========================================================================== */
(function (global) {
  'use strict';

  var TRACK_NAME = 'zanarkand.wav';
  var TRACK_SUBTITLE = 'Zanarkand - Moonlit 8-bit';
  var FALLBACK_DURATION = 72; // 01:12

  var audioEl = null;
  var listeners = [];
  var state = {
    status: 'stopped', // 'stopped' | 'playing' | 'paused'
    loop: true,
    volume: 0.75,
    currentTime: 0,
    duration: FALLBACK_DURATION
  };

  // Optional Web Audio analyser for live 8-bit visualizer bars
  var audioCtx = null;
  var analyser = null;
  var analyserData = null;
  var sourceConnected = false;

  function ensureAudio() {
    if (audioEl) return audioEl;
    audioEl = document.createElement('audio');
    audioEl.preload = 'none';
    audioEl.loop = state.loop;
    audioEl.volume = state.volume;

    var srcM4a = document.createElement('source');
    srcM4a.src = '/assets/audio/zanarkand.m4a';
    srcM4a.type = 'audio/mp4';
    audioEl.appendChild(srcM4a);

    var srcFlac = document.createElement('source');
    srcFlac.src = '/assets/audio/zanarkand.flac';
    srcFlac.type = 'audio/flac';
    audioEl.appendChild(srcFlac);

    audioEl.addEventListener('loadedmetadata', function () {
      if (isFinite(audioEl.duration) && audioEl.duration > 0) {
        state.duration = audioEl.duration;
        emit();
      }
    });

    audioEl.addEventListener('timeupdate', function () {
      state.currentTime = audioEl.currentTime || 0;
      if (isFinite(audioEl.duration) && audioEl.duration > 0) {
        state.duration = audioEl.duration;
      }
      emit();
    });

    audioEl.addEventListener('play', function () {
      state.status = 'playing';
      emit();
    });

    audioEl.addEventListener('pause', function () {
      if (state.status !== 'stopped') {
        state.status = 'paused';
      }
      emit();
    });

    audioEl.addEventListener('ended', function () {
      if (!state.loop) {
        state.status = 'stopped';
        state.currentTime = 0;
        emit();
      }
    });

    document.body.appendChild(audioEl);
    return audioEl;
  }

  function tryConnectAnalyser() {
    if (sourceConnected || !audioEl) return;
    var Ctor = global.AudioContext || global.webkitAudioContext;
    if (!Ctor) return;
    try {
      audioCtx = new Ctor();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      var src = audioCtx.createMediaElementSource(audioEl);
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      analyserData = new Uint8Array(analyser.frequencyBinCount);
      sourceConnected = true;
    } catch (e) {
      analyser = null;
    }
  }

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) {}
    }
  }

  function play() {
    var a = ensureAudio();
    tryConnectAnalyser();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    a.loop = state.loop;
    a.volume = state.volume;
    state.status = 'playing';
    emit();
    var p = a.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        // Autoplay policy or codec fallback error
        state.status = 'paused';
        emit();
      });
    }
  }

  function pause() {
    if (!audioEl) {
      state.status = 'paused';
      emit();
      return;
    }
    state.status = 'paused';
    audioEl.pause();
    emit();
  }

  function stop() {
    state.status = 'stopped';
    state.currentTime = 0;
    if (audioEl) {
      audioEl.pause();
      try { audioEl.currentTime = 0; } catch (e) {}
    }
    emit();
  }

  function rewind() {
    state.currentTime = 0;
    if (audioEl) {
      try { audioEl.currentTime = 0; } catch (e) {}
    }
    emit();
  }

  function seek(sec) {
    var a = ensureAudio();
    var clamped = Math.max(0, Math.min(state.duration || FALLBACK_DURATION, sec));
    state.currentTime = clamped;
    try { a.currentTime = clamped; } catch (e) {}
    emit();
  }

  function setVolume(vol) {
    var clamped = Math.max(0, Math.min(1, vol));
    state.volume = clamped;
    if (audioEl) audioEl.volume = clamped;
    emit();
  }

  function toggleLoop() {
    state.loop = !state.loop;
    if (audioEl) audioEl.loop = state.loop;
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

  // ---------- Classic Windows 96 Media Player Window UI ----------
  function createMediaPlayerSession(containerEl, options) {
    var onClickSound = (options && options.onClickSound) || function () {};
    var onClose = (options && options.onClose) || function () {};

    containerEl.innerHTML =
      '<div class="w96-mp-wrap">' +
        '<div class="w96-mp-lcd">' +
          '<div class="w96-mp-lcd-top">' +
            '<div>' +
              '<div class="w96-mp-track">' + TRACK_NAME + '</div>' +
              '<div class="w96-mp-sub">' + TRACK_SUBTITLE + '</div>' +
            '</div>' +
            '<div class="w96-mp-badges">' +
              '<span class="w96-mp-status" data-mp-status>STOPPED</span>' +
              '<span class="w96-mp-time" data-mp-time>00:00 / 01:12</span>' +
            '</div>' +
          '</div>' +
          '<canvas class="w96-mp-viz" width="320" height="46" data-mp-viz aria-hidden="true"></canvas>' +
        '</div>' +

        '<div class="w96-mp-scrubber-box">' +
          '<input type="range" class="w96-mp-slider" min="0" max="72" step="0.1" value="0" data-mp-seek aria-label="Track position">' +
          '<div class="w96-mp-ticks" aria-hidden="true">' +
            '<span>0:00</span><span>0:18</span><span>0:36</span><span>0:54</span><span>1:12</span>' +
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
            '<input type="range" class="w96-mp-vol-slider" min="0" max="100" value="75" data-mp-vol aria-label="Volume">' +
          '</div>' +
        '</div>' +
      '</div>';

    if (global.Win95Icons) {
      global.Win95Icons.hydrate(containerEl);
    }

    var statusEl = containerEl.querySelector('[data-mp-status]');
    var timeEl = containerEl.querySelector('[data-mp-time]');
    var seekEl = containerEl.querySelector('[data-mp-seek]');
    var volEl = containerEl.querySelector('[data-mp-vol]');
    var playBtn = containerEl.querySelector('[data-mp="play"]');
    var pauseBtn = containerEl.querySelector('[data-mp="pause"]');
    var loopBtn = containerEl.querySelector('[data-mp="loop"]');
    var canvas = containerEl.querySelector('[data-mp-viz]');
    var ctx = canvas.getContext('2d');

    var isScrubbing = false;
    var destroyed = false;
    var rafId = null;
    var phase = 0;

    function syncUi(st) {
      var dur = st.duration || FALLBACK_DURATION;
      statusEl.textContent = st.status.toUpperCase();
      statusEl.className = 'w96-mp-status is-' + st.status;
      timeEl.textContent = formatTime(st.currentTime) + ' / ' + formatTime(dur);

      if (!isScrubbing) {
        seekEl.max = String(dur);
        seekEl.value = String(st.currentTime);
      }

      volEl.value = String(Math.round(st.volume * 100));
      playBtn.classList.toggle('is-active-tool', st.status === 'playing');
      pauseBtn.classList.toggle('is-active-tool', st.status === 'paused');
      loopBtn.textContent = st.loop ? 'Loop: ON' : 'Loop: Off';
      loopBtn.classList.toggle('is-active-tool', st.loop);
    }

    function drawVisualizer() {
      if (destroyed) return;
      ctx.fillStyle = '#06110c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle CRT scanline grid
      ctx.fillStyle = '#0c2419';
      for (var y = 0; y < canvas.height; y += 4) {
        ctx.fillRect(0, y, canvas.width, 1);
      }

      var bars = 24;
      var barW = 10;
      var gap = 3;
      var startX = Math.floor((canvas.width - (bars * (barW + gap) - gap)) / 2);

      var hasLiveAudio = false;
      if (state.status === 'playing' && analyser && analyserData) {
        analyser.getByteFrequencyData(analyserData);
        for (var k = 0; k < analyserData.length; k++) {
          if (analyserData[k] > 0) { hasLiveAudio = true; break; }
        }
      }

      phase += state.status === 'playing' ? 0.11 : 0;

      for (var i = 0; i < bars; i++) {
        var val = 0;
        if (state.status === 'playing') {
          if (hasLiveAudio) {
            var bin = Math.min(analyserData.length - 1, Math.floor((i / bars) * (analyserData.length * 0.85)));
            val = analyserData[bin] / 255;
          } else {
            // Smooth chiptune wave fallback when audio analyser is unavailable
            val = 0.22 + 0.35 * Math.abs(Math.sin(phase + i * 0.45)) + 0.25 * Math.abs(Math.cos(phase * 0.7 - i * 0.28));
          }
        } else if (state.status === 'paused') {
          val = 0.1;
        } else {
          val = 0.04;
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
      seek(parseFloat(seekEl.value));
    });
    seekEl.addEventListener('change', function () {
      isScrubbing = false;
      seek(parseFloat(seekEl.value));
    });

    volEl.addEventListener('input', function () {
      setVolume((parseFloat(volEl.value) || 0) / 100);
    });

    var unsub = subscribe(syncUi);
    syncUi(state);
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
    play: play,
    pause: pause,
    stop: stop,
    rewind: rewind,
    seek: seek,
    toggleLoop: toggleLoop,
    isPlaying: function () { return state.status === 'playing'; },
    getState: function () { return state; },
    subscribe: subscribe,
    createPlayer: createMediaPlayerSession
  };
})(window);
