/* ==========================================================================
   Windows 96 Media Player (MPLAYER.EXE) & Shared Background Music Controller
   Tracks: zanarkand.wav (default loop) & riverlands.wav by Phillip Kerger
   ========================================================================== */
(function (global) {
  'use strict';

  var TRACKS = [
    {
      id: 'zanarkand',
      file: 'zanarkand.wav',
      subtitle: 'Zanarkand - Win96',
      path: 'C:\\Phillip\\Music\\zanarkand.wav',
      m4a: '/assets/audio/zanarkand.m4a?v=96.5',
      flac: '/assets/audio/zanarkand.flac?v=96.5',
      duration: 72
    },
    {
      id: 'riverlands',
      file: 'riverlands.wav',
      subtitle: 'Riverlands - Win96',
      path: 'C:\\Phillip\\Music\\riverlands.wav',
      m4a: '/assets/audio/riverlands.m4a?v=96.5',
      flac: '/assets/audio/riverlands.flac?v=96.5',
      duration: 128
    }
  ];

  var audioEl = null;
  var loadedTrackId = null;
  var listeners = [];
  var state = {
    trackIndex: 0,
    status: 'stopped', // 'stopped' | 'playing' | 'paused'
    loop: true,
    volume: 0.30, // Gentle 30% default volume
    currentTime: 0,
    duration: TRACKS[0].duration,
    error: ''
  };

  function getTrack() {
    return TRACKS[state.trackIndex] || TRACKS[0];
  }

  function loadTrackSources(a, track) {
    if (loadedTrackId === track.id) return;
    loadedTrackId = track.id;
    a.pause();
    while (a.firstChild) a.removeChild(a.firstChild);

    var srcM4a = document.createElement('source');
    srcM4a.src = track.m4a;
    srcM4a.type = 'audio/mp4';
    a.appendChild(srcM4a);

    var srcFlac = document.createElement('source');
    srcFlac.src = track.flac;
    srcFlac.type = 'audio/flac';
    a.appendChild(srcFlac);

    a.load();
  }

  function ensureAudio() {
    if (audioEl) return audioEl;
    audioEl = document.createElement('audio');
    audioEl.preload = 'metadata';
    audioEl.loop = state.loop;
    audioEl.volume = state.volume;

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

    audioEl.addEventListener('playing', function () {
      state.status = 'playing';
      state.error = '';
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

    audioEl.addEventListener('error', function () {
      state.status = 'stopped';
      state.error = 'Audio playback error';
      emit();
    });

    document.body.appendChild(audioEl);
    loadTrackSources(audioEl, getTrack());
    return audioEl;
  }

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state, getTrack()); } catch (e) {}
    }
  }

  function play() {
    var a = ensureAudio();
    var track = getTrack();
    loadTrackSources(a, track);
    a.loop = state.loop;
    a.volume = state.volume;
    state.error = '';
    state.status = 'playing';
    emit();
    var p = a.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function (err) {
        state.status = 'paused';
        state.error = err && err.name === 'NotAllowedError'
          ? 'Click Play again to allow audio'
          : 'Unable to play audio';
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
    state.error = '';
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

    var wasPlaying = state.status === 'playing';
    state.trackIndex = nextIdx;
    var track = getTrack();
    state.currentTime = 0;
    state.duration = track.duration;
    state.error = '';

    if (audioEl) {
      loadTrackSources(audioEl, track);
    }

    if (wasPlaying) {
      play();
    } else {
      state.status = 'stopped';
      emit();
    }
  }

  function seek(sec) {
    var a = ensureAudio();
    var dur = state.duration || getTrack().duration;
    var clamped = Math.max(0, Math.min(dur, sec));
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
              '<div class="w96-mp-track" data-mp-title>zanarkand.wav</div>' +
              '<div class="w96-mp-sub" data-mp-sub>Zanarkand - Win96</div>' +
            '</div>' +
            '<div class="w96-mp-badges">' +
              '<span class="w96-mp-status" data-mp-status>STOPPED</span>' +
              '<span class="w96-mp-time" data-mp-time>00:00 / 01:12</span>' +
            '</div>' +
          '</div>' +
          '<canvas class="w96-mp-viz" width="320" height="44" data-mp-viz aria-hidden="true"></canvas>' +
        '</div>' +

        '<div class="w96-mp-trackbar">' +
          '<span class="w96-mp-trackbar-label">Track:</span>' +
          '<div class="w96-mp-trackbar-btns">' + trackButtonsHtml + '</div>' +
        '</div>' +

        '<div class="w96-mp-scrubber-box">' +
          '<input type="range" class="w96-mp-slider" min="0" max="72" step="0.1" value="0" data-mp-seek aria-label="Track position">' +
          '<div class="w96-mp-ticks" data-mp-ticks aria-hidden="true">' +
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
      titleEl.textContent = tr.file;
      statusEl.textContent = st.status.toUpperCase();
      statusEl.className = 'w96-mp-status is-' + st.status;
      subEl.textContent = st.error || tr.subtitle;
      timeEl.textContent = formatTime(st.currentTime) + ' / ' + formatTime(dur);

      if (!isScrubbing) {
        seekEl.max = String(dur);
        seekEl.value = String(st.currentTime);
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

      playBtn.classList.toggle('is-active-tool', st.status === 'playing');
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
      var t = (now || 0) * 0.0045;
      var volScale = Math.max(0.28, Math.min(1, 0.35 + state.volume * 0.65));

      for (var i = 0; i < bars; i++) {
        var val = 0.04;
        if (state.status === 'playing') {
          var bassWeight = 1.0 - (i / bars) * 0.42;
          var wave =
            0.25 +
            0.35 * Math.abs(Math.sin(t * 1.3 + i * 0.42)) +
            0.28 * Math.abs(Math.cos(t * 0.85 - i * 0.27)) +
            0.12 * Math.abs(Math.sin(t * 2.4 + i * 0.9));
          val = Math.min(1, wave * bassWeight * volScale);
        } else if (state.status === 'paused') {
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
    isPlaying: function () { return state.status === 'playing'; },
    getState: function () { return state; },
    subscribe: subscribe,
    createPlayer: createMediaPlayerSession
  };
})(window);
