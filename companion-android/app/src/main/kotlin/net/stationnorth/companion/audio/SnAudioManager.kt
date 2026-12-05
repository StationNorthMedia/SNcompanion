package net.stationnorth.companion.audio

import android.content.Context
import android.media.MediaPlayer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import net.stationnorth.companion.data.DirectGeminiClient
import net.stationnorth.companion.data.SnApiClient
import net.stationnorth.companion.data.SnChannel
import net.stationnorth.companion.media.CrateTrack
import net.stationnorth.companion.media.SnInnerTubeExtractor
import okhttp3.Request
import java.io.File
import java.security.MessageDigest
import java.util.Locale
import kotlin.math.abs

enum class SnPlaybackMode {
    SN_RADIO,
    SN_TV
}

class SnAudioManager(
    private val context: Context,
    private val apiClient: SnApiClient,
    private val directGemini: DirectGeminiClient,
    private val scope: CoroutineScope
) {
    private val _isSpeaking = MutableStateFlow(false)
    val isSpeaking: StateFlow<Boolean> = _isSpeaking

    private val _isBufferingTts = MutableStateFlow(false)
    val isBufferingTts: StateFlow<Boolean> = _isBufferingTts

    private val _currentViseme = MutableStateFlow(0)
    val currentViseme: StateFlow<Int> = _currentViseme

    private var visemeJob: Job? = null

    private val _activeChannel = MutableStateFlow<SnChannel?>(null)
    val activeChannel: StateFlow<SnChannel?> = _activeChannel

    private val _isStreamPlaying = MutableStateFlow(false)
    val isStreamPlaying: StateFlow<Boolean> = _isStreamPlaying

    private val _playbackMode = MutableStateFlow(SnPlaybackMode.SN_RADIO)
    val playbackMode: StateFlow<SnPlaybackMode> = _playbackMode

    private val _activeCrateTrack = MutableStateFlow<CrateTrack?>(null)
    val activeCrateTrack: StateFlow<CrateTrack?> = _activeCrateTrack

    private val _isResolvingTrack = MutableStateFlow(false)
    val isResolvingTrack: StateFlow<Boolean> = _isResolvingTrack

    private val _isShuffle = MutableStateFlow(true)
    val isShuffle: StateFlow<Boolean> = _isShuffle

    private var currentQueue: List<CrateTrack> = emptyList()
    private var currentQueueIndex: Int = -1
    private var trackResolveJob: Job? = null

    val exoPlayer: ExoPlayer = ExoPlayer.Builder(context).build()

    private var ttsPlayer: MediaPlayer? = null
    private var nativeTts: TextToSpeech? = null
    private var nativeTtsReady = false

    init {
        exoPlayer.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) {
                if (playbackState == Player.STATE_ENDED && currentQueue.isNotEmpty()) {
                    playNextTrack()
                }
            }
        })
        nativeTts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                nativeTts?.language = Locale.GERMAN
                nativeTtsReady = true
            }
        }
        nativeTts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {
                setDucking(true)
                _isSpeaking.value = true
            }

            override fun onDone(utteranceId: String?) {
                _isSpeaking.value = false
                setDucking(false)
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                _isSpeaking.value = false
                setDucking(false)
            }
        })
    }

    fun playChannel(channel: SnChannel) {
        trackResolveJob?.cancel()
        currentQueue = emptyList()
        currentQueueIndex = -1
        _activeCrateTrack.value = null
        _isResolvingTrack.value = false
        _activeChannel.value = channel
        exoPlayer.setMediaItem(MediaItem.fromUri(channel.url))
        exoPlayer.prepare()
        exoPlayer.playWhenReady = true
        _isStreamPlaying.value = true
    }

    fun setPlaybackMode(mode: SnPlaybackMode) {
        if (_playbackMode.value == mode) return
        _playbackMode.value = mode
        val track = _activeCrateTrack.value
        if (track != null && currentQueueIndex >= 0) {
            playCrateTrack(currentQueue, currentQueueIndex)
        }
    }

    fun toggleShuffle() {
        _isShuffle.value = !_isShuffle.value
    }

    fun playCrateTrack(tracks: List<CrateTrack>, index: Int) {
        if (tracks.isEmpty()) return
        val safeIdx = index.coerceIn(0, tracks.lastIndex)
        currentQueue = tracks
        currentQueueIndex = safeIdx
        val track = tracks[safeIdx]
        val mode = _playbackMode.value

        _activeCrateTrack.value = track
        _activeChannel.value = SnChannel(
            id = "crate_${track.youtubeId}",
            name = "${track.artist} – ${track.title}",
            type = if (mode == SnPlaybackMode.SN_TV) "tv" else "radio",
            url = ""
        )

        trackResolveJob?.cancel()
        trackResolveJob = scope.launch {
            _isResolvingTrack.value = true
            val streamUrl = SnInnerTubeExtractor.extractStreamUrl(
                youtubeId = track.youtubeId,
                isAudioOnly = (mode == SnPlaybackMode.SN_RADIO)
            )
            _isResolvingTrack.value = false
            if (!streamUrl.isNullOrBlank()) {
                exoPlayer.setMediaItem(MediaItem.fromUri(streamUrl))
                exoPlayer.prepare()
                exoPlayer.playWhenReady = true
                _isStreamPlaying.value = true
            } else {
                Log.w("SN_APP", "Skipping unresolvable track: ${track.title}")
                if (currentQueue.size > 1) {
                    delay(400)
                    playNextTrack()
                }
            }
        }
    }

    fun playNextTrack() {
        if (currentQueue.isEmpty()) return
        val nextIdx = if (_isShuffle.value && currentQueue.size > 1) {
            (0..currentQueue.lastIndex).filter { it != currentQueueIndex }.random()
        } else {
            (currentQueueIndex + 1) % currentQueue.size
        }
        playCrateTrack(currentQueue, nextIdx)
    }

    fun playPrevTrack() {
        if (currentQueue.isEmpty()) return
        val prevIdx = if (currentQueueIndex - 1 < 0) currentQueue.lastIndex else currentQueueIndex - 1
        playCrateTrack(currentQueue, prevIdx)
    }

    fun toggleStreamPlayPause() {
        if (exoPlayer.isPlaying) {
            exoPlayer.pause()
            _isStreamPlaying.value = false
        } else {
            exoPlayer.play()
            _isStreamPlaying.value = true
        }
    }

    fun stopStream() {
        trackResolveJob?.cancel()
        _isResolvingTrack.value = false
        exoPlayer.stop()
        _activeChannel.value = null
        _activeCrateTrack.value = null
        currentQueue = emptyList()
        currentQueueIndex = -1
        _isStreamPlaying.value = false
    }

    fun pauseStreamForVoice(): Boolean {
        if (!exoPlayer.isPlaying) return false
        exoPlayer.pause()
        _isStreamPlaying.value = false
        return true
    }

    fun resumeStreamFromVoice() {
        if (!exoPlayer.isPlaying && _activeChannel.value != null) {
            exoPlayer.play()
            _isStreamPlaying.value = true
        }
    }

    fun setDucking(active: Boolean) {
        exoPlayer.volume = if (active) 0.22f else 1.0f
        net.sn.fetchplayer.service.RadioService.setDucking(active)
    }

    fun speak(
        baseUrl: String,
        isServerConnected: Boolean,
        text: String,
        companionId: String,
        apiKey: String,
        useCloudTts: Boolean,
        pitch: Float = 1.0f,
        rate: Float = 1.0f
    ) {
        val clean = text.trim()
        if (clean.isBlank()) return
        stopSpeaking()

        if (!useCloudTts) {
            speakNative(clean, pitch, rate)
            return
        }

        scope.launch {
            // Show "Voice Message Incoming" buffering state while fetching/synthesizing audio;
            // keep mouth still until mp.start() begins!
            _isBufferingTts.value = true
            setDucking(true)
            val audioFile = withContext(Dispatchers.IO) {
                runCatching {
                    val ttsDir = File(context.cacheDir, "tts_wav").apply { mkdirs() }
                    val key = sha256("$companionId|de|$clean")
                    val cachedFile = File(ttsDir, "$key.wav")
                    if (cachedFile.exists() && cachedFile.length() > 44) {
                        Log.i("SN_APP", "TTS cache HIT: ${cachedFile.name}")
                        return@runCatching cachedFile
                    }
                    Log.i("SN_APP", "TTS cache MISS -> fetching (serverConnected=$isServerConnected, companion=$companionId)")

                    val bytes: ByteArray = if (isServerConnected) {
                        val url = apiClient.buildTtsUrl(baseUrl, clean, companionId, "de", apiKey)
                        val req = Request.Builder().url(url).get().build()
                        apiClient.clientFor(baseUrl).newCall(req).execute().use { res ->
                            if (!res.isSuccessful) error("TTS HTTP ${res.code}")
                            res.body?.bytes() ?: error("Empty TTS audio")
                        }
                    } else if (apiKey.isNotBlank()) {
                        directGemini.synthesizeSpeech(apiKey, clean, companionId).getOrThrow()
                    } else {
                        error("No server and no API key for Cloud TTS")
                    }

                    cachedFile.writeBytes(bytes)
                    cachedFile
                }.getOrNull()
            }

            if (audioFile != null && audioFile.exists()) {
                val wavBytes = withContext(Dispatchers.IO) { runCatching { audioFile.readBytes() }.getOrNull() }
                runCatching {
                    val mp = MediaPlayer().apply {
                        setDataSource(audioFile.absolutePath)
                        setOnCompletionListener {
                            stopVisemeTracking()
                            _isSpeaking.value = false
                            setDucking(false)
                            it.release()
                            if (ttsPlayer === it) ttsPlayer = null
                        }
                        setOnErrorListener { it, _, _ ->
                            stopVisemeTracking()
                            _isSpeaking.value = false
                            setDucking(false)
                            it.release()
                            if (ttsPlayer === it) ttsPlayer = null
                            true
                        }
                        prepare()
                        _isBufferingTts.value = false
                        _isSpeaking.value = true
                        start()
                    }
                    ttsPlayer = mp
                    startVisemeTracking(mp, wavBytes)
                }.onFailure {
                    _isBufferingTts.value = false
                    speakNative(clean, pitch, rate)
                }
            } else {
                _isBufferingTts.value = false
                speakNative(clean, pitch, rate)
            }
        }
    }

    private fun sha256(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun speakNative(text: String, pitch: Float, rate: Float) {
        if (!nativeTtsReady) {
            _isSpeaking.value = false
            setDucking(false)
            return
        }
        nativeTts?.setPitch(pitch.coerceIn(0.6f, 1.4f))
        nativeTts?.setSpeechRate(rate.coerceIn(0.7f, 1.3f))
        nativeTts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "sn_utt_${System.currentTimeMillis()}")
    }

    private fun startVisemeTracking(mp: MediaPlayer, wavBytes: ByteArray?) {
        visemeJob?.cancel()
        if (wavBytes == null || wavBytes.size <= 44) return
        // 24kHz mono 16-bit PCM = 48000 bytes/sec (48 bytes/ms)
        val sampleRate = readIntLE(wavBytes, 24).takeIf { it in 8000..48000 } ?: 24000
        val channels = readShortLE(wavBytes, 22).takeIf { it in 1..2 } ?: 1
        val bytesPerMs = (sampleRate * channels * 2) / 1000

        visemeJob = scope.launch {
            // Brief wait until MediaPlayer reports isPlaying = true
            var waitCount = 0
            while (isActive && !runCatching { mp.isPlaying }.getOrDefault(false) && waitCount < 10) {
                delay(20L)
                waitCount++
            }
            var lastChange = 0L
            while (isActive && runCatching { mp.isPlaying }.getOrDefault(false)) {
                val posMs = runCatching { mp.currentPosition }.getOrDefault(0)
                val byteStart = (44 + posMs * bytesPerMs).coerceIn(44, wavBytes.size - 2)
                val windowBytes = (45 * bytesPerMs).coerceAtLeast(512)
                val byteEnd = (byteStart + windowBytes).coerceAtMost(wavBytes.size - 1)

                var sum = 0L
                var count = 0
                var i = byteStart
                while (i + 1 < byteEnd) {
                    val sample = (wavBytes[i].toInt() and 0xFF) or (wavBytes[i + 1].toInt() shl 8)
                    val signed = sample.toShort().toInt()
                    sum += abs(signed)
                    count++
                    i += 4
                }
                val avg = if (count > 0) (sum / count).toInt() else 0
                val target = when {
                    avg < 350 -> 0
                    avg < 1200 -> 1
                    avg < 2600 -> 2
                    avg < 4500 -> 3
                    else -> 4
                }
                val now = System.currentTimeMillis()
                if (target != _currentViseme.value && now - lastChange >= 95L) {
                    _currentViseme.value = target
                    lastChange = now
                }
                delay(40L)
            }
            _currentViseme.value = 0
        }
    }

    private fun stopVisemeTracking() {
        visemeJob?.cancel()
        visemeJob = null
        _currentViseme.value = 0
    }

    private fun readIntLE(b: ByteArray, offset: Int): Int =
        (b[offset].toInt() and 0xFF) or
            ((b[offset + 1].toInt() and 0xFF) shl 8) or
            ((b[offset + 2].toInt() and 0xFF) shl 16) or
            ((b[offset + 3].toInt() and 0xFF) shl 24)

    private fun readShortLE(b: ByteArray, offset: Int): Int =
        (b[offset].toInt() and 0xFF) or ((b[offset + 1].toInt() and 0xFF) shl 8)

    fun stopSpeaking() {
        stopVisemeTracking()
        _isBufferingTts.value = false
        runCatching {
            ttsPlayer?.stop()
            ttsPlayer?.release()
        }
        ttsPlayer = null
        nativeTts?.stop()
        _isSpeaking.value = false
        setDucking(false)
    }

    fun release() {
        stopSpeaking()
        exoPlayer.release()
        nativeTts?.shutdown()
    }
}
