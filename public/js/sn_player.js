// Station North Radio & TV Pop-up Player mit automatischem Audio-Ducking
(function () {
  class StationNorthPlayer {
    constructor() {
      this.channels = [];
      this.playlist = [];
      this.playlistIndex = 0;
      this.currentChannel = null;
      this.isPlaying = false;
      this.isMinimized = false;
      this.userPaused = false;
      this.targetVolume = 0.85;
      this.duckSources = { mic: false, tts: false };
      this.hls = null;
      this.popupEl = null;
      this.audioEl = null;
      this.videoEl = null;
      this._fadeTimer = null;
      this._watchdogTimer = null;
    }

    async ensureChannels() {
      if (this.channels.length) return this.channels;
      try {
        const res = await fetch('/api/plugins/station_north/channels');
        if (res.ok) {
          const data = await res.json();
          this.channels = data.channels || [];
        }
      } catch (e) {}
      if (!this.channels.length) {
        this.channels = [
          { id: 'manjaro-lounge', name: 'STATION NORTH RADIO - Manjaro Lounge (Live)', type: 'radio', url: 'https://radio.station-north.net/live.mp3' },
          { id: 'devran', name: 'SN - DEVRAN Restaurant (Radio)', type: 'radio', url: 'https://radio.station-north.net/devran.mp3' },
          { id: 'sn-tv', name: 'STATION NORTH TV (Live)', type: 'tv', url: 'https://tv.station-north.net/iptv/session/1/hls.m3u8' }
        ];
      }
      return this.channels;
    }

    ensurePopup() {
      if (this.popupEl) return this.popupEl;
      const el = document.createElement('div');
      el.id = 'snPlayerPopup';
      el.className = 'sn-player-popup';
      el.style.display = 'none';
      el.innerHTML = `
        <div class="sn-player-header">
          <div class="sn-player-title-wrap">
            <span class="sn-live-dot"></span>
            <span id="snPlayerTitle">Station North</span>
            <span id="snDuckBadge" class="sn-duck-badge" style="display:none;">🔉 Ducking</span>
          </div>
          <div class="sn-player-win-btns">
            <button type="button" id="snPlayerMinBtn" title="Minimieren / Wiederherstellen">➖</button>
            <button type="button" id="snPlayerCloseBtn" title="Schließen & Aus">✕</button>
          </div>
        </div>
        <div class="sn-player-stage" id="snPlayerStage" style="position:relative;">
          <video id="snTvVideo" playsinline controls style="display:none;"></video>
          <div id="snTvOverlay" class="sn-tv-overlay" style="display:none;">
            <div class="sn-tv-layer sn-tv-layer-1"></div>
            <div class="sn-tv-layer sn-tv-layer-2"></div>
            <div class="sn-tv-layer sn-tv-layer-3"></div>
            <span id="snTvOverlayText" class="sn-tv-overlay-text">CRATE DIGGING.. FLIPPING RECORDS..</span>
          </div>
          <div id="snRadioVisual" class="sn-radio-visual" style="display:none;">
            <span class="sn-radio-eq">📻 ON AIR</span>
            <span id="snRadioStationName" class="sn-radio-name">Manjaro Lounge</span>
          </div>
        </div>
        <div class="sn-player-controls">
          <button type="button" id="snPrevBtn" class="sn-stop-btn" title="Vorheriger Titel" style="display:none;">⏮</button>
          <select id="snChannelSelect" class="sn-channel-select"></select>
          <button type="button" id="snNextBtn" class="sn-stop-btn" title="Nächster Titel" style="display:none;">⏭</button>
          <input type="range" id="snVolumeSlider" min="0" max="100" value="85" title="Lautstärke">
          <button type="button" id="snStopBtn" class="sn-stop-btn" title="Stop">⏹</button>
        </div>
      `;
      document.body.appendChild(el);
      this.popupEl = el;
      this.videoEl = el.querySelector('#snTvVideo');
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';

      el.querySelector('#snPlayerMinBtn').addEventListener('click', () => this.toggleMinimize());
      el.querySelector('#snPlayerCloseBtn').addEventListener('click', () => this.stop());
      el.querySelector('#snStopBtn').addEventListener('click', () => this.stop());
      el.querySelector('#snPrevBtn').addEventListener('click', () => this.prevTrack());
      el.querySelector('#snNextBtn').addEventListener('click', () => this.nextTrack());
      el.querySelector('#snVolumeSlider').addEventListener('input', (e) => {
        this.targetVolume = Number(e.target.value) / 100;
        this.applyVolume(true);
      });
      el.querySelector('#snChannelSelect').addEventListener('change', (e) => {
        const val = e.target.value;
        const plIdx = this.playlist.findIndex(t => t.id === val);
        if (plIdx !== -1) {
          this.playlistIndex = plIdx;
          this.playChannel(this.playlist[plIdx], { keepPlaylist: true });
        } else {
          this.playById(val);
        }
      });

      this.audioEl.addEventListener('ended', () => {
        if (this.playlist.length > 1) this.nextTrack();
      });
      this.videoEl.addEventListener('ended', () => {
        if (this.playlist.length > 1) this.nextTrack();
      });

      const tvOverlay = el.querySelector('#snTvOverlay');
      const tvOverlayText = el.querySelector('#snTvOverlayText');
      if (tvOverlay) {
        tvOverlay.addEventListener('click', () => {
          tvOverlay.style.pointerEvents = 'none';
          tvOverlay.style.display = 'none';
          this.videoEl.muted = false;
          this.videoEl.play().catch(() => {});
        });
      }

      this.videoEl.addEventListener('playing', () => {
        this.userPaused = false;
        if (tvOverlay) {
          tvOverlay.style.display = 'none';
          tvOverlay.style.pointerEvents = 'none';
        }
      });
      this.videoEl.addEventListener('waiting', () => {
        if (this.currentChannel?.type === 'tv' && tvOverlay && tvOverlayText) {
          tvOverlayText.textContent = 'CRATE DIGGING...';
          tvOverlay.style.pointerEvents = 'none';
          tvOverlay.style.display = 'flex';
        }
      });

      this.enableDrag(el, el.querySelector('.sn-player-header'));
      return el;
    }

    toggleMinimize(forceState = null) {
      if (!this.popupEl) return;
      this.isMinimized = forceState !== null ? Boolean(forceState) : !this.isMinimized;
      this.popupEl.classList.toggle('minimized', this.isMinimized);
      const minBtn = this.popupEl.querySelector('#snPlayerMinBtn');
      if (minBtn) minBtn.textContent = this.isMinimized ? '🔼' : '➖';
    }

    enableDrag(popup, handle) {
      if (!popup || !handle) return;
      let dragging = false;
      let startX = 0, startY = 0, origLeft = 0, origTop = 0;

      handle.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        dragging = true;
        const rect = popup.getBoundingClientRect();
        popup.style.right = 'auto';
        popup.style.bottom = 'auto';
        popup.style.left = `${rect.left}px`;
        popup.style.top = `${rect.top}px`;
        startX = e.clientX;
        startY = e.clientY;
        origLeft = rect.left;
        origTop = rect.top;
        handle.setPointerCapture(e.pointerId);
      });

      handle.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const maxLeft = Math.max(0, window.innerWidth - popup.offsetWidth);
        const maxTop = Math.max(0, window.innerHeight - popup.offsetHeight);
        const nextLeft = Math.max(0, Math.min(maxLeft, origLeft + (e.clientX - startX)));
        const nextTop = Math.max(0, Math.min(maxTop, origTop + (e.clientY - startY)));
        popup.style.left = `${nextLeft}px`;
        popup.style.top = `${nextTop}px`;
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      };
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    }

    logTv(event, data = {}) {
      try {
        fetch('/api/log_event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: 'tv_player', event, ...data })
        }).catch(() => {});
      } catch (e) {}
    }

    async loadHlsLibrary() {
      if (window.Hls) return true;
      return new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';
        s.onload = () => resolve(Boolean(window.Hls));
        s.onerror = () => resolve(false);
        document.head.appendChild(s);
      });
    }

    async playById(channelId) {
      await this.ensureChannels();
      const ch = this.channels.find(c => c.id === channelId) || this.channels[0];
      if (!ch) return null;
      return this.playChannel(ch);
    }

    async playType(type, preferredId = null) {
      await this.ensureChannels();
      let ch = null;
      if (preferredId) ch = this.channels.find(c => c.id === preferredId);
      if (!ch) ch = this.channels.find(c => c.type === type) || this.channels[0];
      if (!ch) return null;
      return this.playChannel(ch);
    }

    async playPlaylist(tracks = []) {
      if (!Array.isArray(tracks) || tracks.length === 0) return;
      this.playlist = tracks;
      this.playlistIndex = 0;
      await this.playChannel(tracks[0], { keepPlaylist: true });
    }

    async nextTrack() {
      if (this.playlist.length <= 1) return;
      this.playlistIndex = (this.playlistIndex + 1) % this.playlist.length;
      await this.playChannel(this.playlist[this.playlistIndex], { keepPlaylist: true });
    }

    async prevTrack() {
      if (this.playlist.length <= 1) return;
      this.playlistIndex = (this.playlistIndex - 1 + this.playlist.length) % this.playlist.length;
      await this.playChannel(this.playlist[this.playlistIndex], { keepPlaylist: true });
    }

    async playChannel(ch, opts = {}) {
      if (!opts.keepPlaylist) {
        this.playlist = [];
        this.playlistIndex = 0;
      }
      this.ensurePopup();
      this.stopMediaElements();
      this.currentChannel = ch;
      this.isPlaying = true;
      if (window.companionApp && window.companionApp.updateDocumentTitle) {
        window.companionApp.updateDocumentTitle();
      }

      const select = this.popupEl.querySelector('#snChannelSelect');
      const prevBtn = this.popupEl.querySelector('#snPrevBtn');
      const nextBtn = this.popupEl.querySelector('#snNextBtn');
      const hasPlaylist = this.playlist.length > 1;
      if (prevBtn) prevBtn.style.display = hasPlaylist ? 'inline-flex' : 'none';
      if (nextBtn) nextBtn.style.display = hasPlaylist ? 'inline-flex' : 'none';

      const listItems = this.playlist.length ? [...this.playlist, ...this.channels] : this.channels;
      select.innerHTML = listItems
        .map(c => `<option value="${c.id}">${c.type === 'tv' || c.type === 'video' ? '📺' : '🎵'} ${c.name}</option>`)
        .join('');
      select.value = ch.id;
      this.popupEl.querySelector('#snPlayerTitle').textContent = ch.type === 'tv' ? 'Station North TV' : 'Station North Radio';
      this.popupEl.style.display = 'flex';

      const radioVis = this.popupEl.querySelector('#snRadioVisual');
      if (ch.type === 'video') {
        radioVis.style.display = 'none';
        this.videoEl.style.display = 'block';
        this.popupEl.querySelector('#snPlayerTitle').textContent = ch.name || 'Jellyfin';
        this.applyVolume(true);
        this.videoEl.src = ch.url;
        this.videoEl.play().catch(() => {});
      } else if (ch.type === 'tv') {
        radioVis.style.display = 'none';
        this.videoEl.style.display = 'block';
        const tvOverlay = this.popupEl.querySelector('#snTvOverlay');
        const tvOverlayText = this.popupEl.querySelector('#snTvOverlayText');
        if (tvOverlay && tvOverlayText) {
          tvOverlayText.textContent = 'CRATE DIGGING.. FLIPPING RECORDS..';
          tvOverlay.style.pointerEvents = 'none';
          tvOverlay.style.display = 'flex';
        }
        this.applyVolume(true);
        const streamUrl = ch.url;
        const tryPlay = () => {
          this.videoEl.muted = false;
          return this.videoEl.play().catch(() => {
            // Tablet/Mobile Autoplay-Fallback: stumm starten, damit das Bild sofort läuft
            this.videoEl.muted = true;
            return this.videoEl.play().then(() => {
              if (tvOverlay && tvOverlayText) {
                tvOverlayText.textContent = '🔇 TAP FOR SOUND';
                tvOverlay.style.pointerEvents = 'auto';
                tvOverlay.style.display = 'flex';
              }
            }).catch(() => {
              if (tvOverlay && tvOverlayText) {
                tvOverlayText.textContent = 'TAP TO ACTIVATE FEED ▶';
                tvOverlay.style.pointerEvents = 'auto';
                tvOverlay.style.display = 'flex';
              }
            });
          });
        };
        this.logTv('tv_start', { url: streamUrl, id: ch.id });
        if (typeof window.Hls !== 'undefined' && window.Hls.isSupported()) {
          this.hls = new window.Hls();
          this.hls.loadSource(streamUrl);
          this.hls.attachMedia(this.videoEl);
          this.hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
            this.logTv('tv_manifest_parsed', { id: ch.id });
            tryPlay();
          });
          this.hls.on(window.Hls.Events.ERROR, (event, data) => {
            if (!data) return;
            this.logTv('tv_hls_error', { fatal: Boolean(data.fatal), type: data.type, details: data.details });
            if (!data.fatal) {
              if (data.details === window.Hls.ErrorDetails.BUFFER_STALLED_ERROR && this.hls.liveSyncPosition) {
                try {
                  if (this.videoEl.currentTime < this.hls.liveSyncPosition - 2) {
                    this.videoEl.currentTime = this.hls.liveSyncPosition;
                  }
                } catch (e) {}
              }
              return;
            }
            if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
              this.hls.startLoad();
            } else if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
              this.hls.recoverMediaError();
            } else {
              setTimeout(() => {
                if (this.isPlaying && this.currentChannel?.id === ch.id) {
                  this.playChannel(ch);
                }
              }, 800);
            }
          });
        } else if (this.videoEl.canPlayType('application/vnd.apple.mpegurl')) {
          this.videoEl.src = streamUrl;
          tryPlay();
        } else {
          const ok = await this.loadHlsLibrary();
          if (ok && window.Hls.isSupported()) {
            this.hls = new window.Hls();
            this.hls.loadSource(streamUrl);
            this.hls.attachMedia(this.videoEl);
            this.hls.on(window.Hls.Events.MANIFEST_PARSED, () => tryPlay());
          } else {
            this.videoEl.src = streamUrl;
            this.videoEl.play().catch(() => {});
          }
        }
      } else {
        this.videoEl.style.display = 'none';
        radioVis.style.display = 'flex';
        this.popupEl.querySelector('#snRadioStationName').textContent = ch.name;
        this.audioEl.src = ch.url;
        this.applyVolume(true);
        this.audioEl.play().catch(() => {});
      }
      return ch;
    }

    stopMediaElements() {
      if (this._watchdogTimer) {
        clearInterval(this._watchdogTimer);
        this._watchdogTimer = null;
      }
      if (this.hls) {
        try { this.hls.destroy(); } catch (e) {}
        this.hls = null;
      }
      if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.removeAttribute('src');
      }
      if (this.videoEl) {
        this.videoEl.pause();
        this.videoEl.removeAttribute('src');
      }
    }

    stop(typeFilter = null) {
      if (typeFilter && this.currentChannel && this.currentChannel.type !== typeFilter) {
        return false;
      }
      this.stopMediaElements();
      this.isPlaying = false;
      this.currentChannel = null;
      if (window.companionApp && window.companionApp.updateDocumentTitle) {
        window.companionApp.updateDocumentTitle();
      }
      if (this.popupEl) this.popupEl.style.display = 'none';
      return true;
    }

    setDucking(active, source = 'tts') {
      this.duckSources[source] = Boolean(active);
      this.applyVolume(false);
      // Auf Tablets/Smartphones pausiert das OS oft <video>/<audio>, sobald TTS spricht -> danach automatisch fortsetzen
      if (!active && !this.isDucked() && this.isPlaying && !this.userPaused) {
        const type = this.currentChannel?.type;
        if ((type === 'tv' || type === 'video') && this.videoEl && this.videoEl.paused) {
          this.videoEl.play().catch(() => {});
        } else if (type === 'radio' && this.audioEl && this.audioEl.paused) {
          this.audioEl.play().catch(() => {});
        }
      }
    }

    isDucked() {
      return Boolean(this.duckSources.mic || this.duckSources.tts);
    }

    applyVolume(immediate = false) {
      const ducked = this.isDucked();
      const target = ducked ? Math.min(0.12, this.targetVolume * 0.15) : this.targetVolume;
      const badge = this.popupEl ? this.popupEl.querySelector('#snDuckBadge') : null;
      if (badge) badge.style.display = (ducked && this.isPlaying) ? 'inline-block' : 'none';

      const apply = (v) => {
        const clamped = Math.max(0, Math.min(1, v));
        if (this.audioEl) this.audioEl.volume = clamped;
        if (this.videoEl) this.videoEl.volume = clamped;
      };

      if (immediate) {
        if (this._fadeTimer) clearInterval(this._fadeTimer);
        apply(target);
        return;
      }

      if (this._fadeTimer) clearInterval(this._fadeTimer);
      const startVol = this.currentChannel?.type === 'tv'
        ? (this.videoEl ? this.videoEl.volume : target)
        : (this.audioEl ? this.audioEl.volume : target);
      let step = 0;
      const steps = 6;
      this._fadeTimer = setInterval(() => {
        step++;
        const v = startVol + (target - startVol) * (step / steps);
        apply(v);
        if (step >= steps) {
          clearInterval(this._fadeTimer);
          this._fadeTimer = null;
        }
      }, 30);
    }
  }

  window.snPlayer = new StationNorthPlayer();
})();
