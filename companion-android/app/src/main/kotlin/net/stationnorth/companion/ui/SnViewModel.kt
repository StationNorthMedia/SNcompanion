package net.stationnorth.companion.ui

import android.app.Application
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import coil.ImageLoader
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import net.stationnorth.companion.audio.SnAudioManager
import net.stationnorth.companion.data.AuthUser
import net.stationnorth.companion.data.ChatMessage
import net.stationnorth.companion.data.ChecklistItem
import net.stationnorth.companion.data.CompanionModel
import net.stationnorth.companion.data.DirectGeminiClient
import net.stationnorth.companion.data.SnApiClient
import net.stationnorth.companion.data.SnChannel
import net.stationnorth.companion.data.StandaloneDefaults
import net.stationnorth.companion.data.TaskItem
import net.stationnorth.companion.device.AndroidDeviceTools
import net.stationnorth.companion.media.CratePlaylist
import net.stationnorth.companion.media.SnCrateManager
import org.json.JSONArray
import org.json.JSONObject

enum class MainTab {
    CHAT,
    MEDIA,
    TASKS,
    SETTINGS
}

enum class StageLayoutMode {
    SPLIT,
    CHAT_ONLY,
    STAGE_FULLSCREEN
}

data class SnUiState(
    val serverUrl: String = "https://ai.station-north.net",
    val authUser: AuthUser? = null,
    val isLoggingIn: Boolean = false,
    val loginError: String? = null,
    val activeTab: MainTab = MainTab.CHAT,
    val layoutMode: StageLayoutMode = StageLayoutMode.SPLIT,
    val showCompanionSheet: Boolean = false,
    val showSceneSheet: Boolean = false,
    val companions: List<CompanionModel> = StandaloneDefaults.defaultCompanions,
    val activeCompanionId: String = "lyra",
    val activeSceneKey: String = "persona_casual",
    val messages: List<ChatMessage> = emptyList(),
    val isSendingChat: Boolean = false,
    val chatError: String? = null,
    val tasks: List<TaskItem> = emptyList(),
    val dueTaskAlert: TaskItem? = null,
    val channels: List<SnChannel> = StandaloneDefaults.defaultChannels,
    val cratePlaylists: List<CratePlaylist> = emptyList(),
    val activeCratePlaylistId: String = "main_top100",
    val apiKey: String = "",
    val selectedModel: String = "gemini-3.5-flash-lite",
    val preferredName: String = "",
    val userBio: String = "",
    val useCloudTts: Boolean = true,
    val autoSpeak: Boolean = true,
    val isMuted: Boolean = false,
    val lastSpokenText: String = ""
) {
    val isServerConnected: Boolean get() = authUser != null
}

class SnViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = application.getSharedPreferences("sn_companion_prefs", Context.MODE_PRIVATE)
    val apiClient = SnApiClient(application.applicationContext)
    private val directGemini = DirectGeminiClient()
    val deviceTools = AndroidDeviceTools(application)
    val audioManager = SnAudioManager(application, apiClient, directGemini, viewModelScope)

    private val _uiState = MutableStateFlow(
        SnUiState(
            serverUrl = prefs.getString("serverUrl", "https://ai.station-north.net") ?: "https://ai.station-north.net",
            apiKey = prefs.getString("apiKey", "") ?: "",
            selectedModel = prefs.getString("selectedModel", "gemini-3.5-flash-lite") ?: "gemini-3.5-flash-lite",
            preferredName = prefs.getString("preferredName", "") ?: "",
            userBio = prefs.getString("userBio", "") ?: "",
            useCloudTts = prefs.getBoolean("useCloudTts", true),
            autoSpeak = prefs.getBoolean("autoSpeak", true),
            isMuted = prefs.getBoolean("isMuted", false),
            tasks = loadLocalTasks(prefs),
            messages = loadChatHistoryStatic(prefs, "standalone", "lyra"),
            cratePlaylists = SnCrateManager.loadPlaylists(application)
        )
    )
    val uiState: StateFlow<SnUiState> = _uiState

    fun createImageLoader(baseUrl: String): ImageLoader {
        return ImageLoader.Builder(getApplication())
            .okHttpClient(apiClient.clientFor(baseUrl))
            .build()
    }

    init {
        viewModelScope.launch {
            while (true) {
                delay(5_000)
                val state = _uiState.value
                if (state.dueTaskAlert == null) {
                    val now = System.currentTimeMillis()
                    val due = state.tasks.firstOrNull { !it.done && it.targetTime != null && it.targetTime <= now }
                    if (due != null) {
                        _uiState.update { it.copy(dueTaskAlert = due, activeSceneKey = due.sceneKey) }
                        if (state.autoSpeak) {
                            speakText("Erinnerung: ${due.title}")
                        }
                    }
                }
            }
        }
    }

    private fun speakText(text: String) {
        val state = _uiState.value
        _uiState.update { it.copy(lastSpokenText = text) }
        if (state.isMuted) return
        val comp = activeCompanion()
        audioManager.speak(
            baseUrl = state.serverUrl,
            isServerConnected = state.isServerConnected,
            text = text,
            companionId = comp?.id ?: state.activeCompanionId,
            apiKey = state.apiKey,
            useCloudTts = state.useCloudTts,
            pitch = comp?.voicePitch ?: 1.0f,
            rate = comp?.voiceRate ?: 1.0f
        )
    }

    fun toggleMute() {
        val next = !_uiState.value.isMuted
        prefs.edit().putBoolean("isMuted", next).apply()
        if (next) audioManager.stopSpeaking()
        _uiState.update { it.copy(isMuted = next) }
    }

    fun replayOrStopSpeech() {
        if (audioManager.isSpeaking.value) {
            audioManager.stopSpeaking()
        } else {
            val txt = _uiState.value.lastSpokenText.ifBlank {
                _uiState.value.messages.lastOrNull { !it.isUser }?.text.orEmpty()
            }
            if (txt.isNotBlank()) {
                val state = _uiState.value
                val comp = activeCompanion()
                audioManager.speak(
                    baseUrl = state.serverUrl,
                    isServerConnected = state.isServerConnected,
                    text = txt,
                    companionId = comp?.id ?: state.activeCompanionId,
                    apiKey = state.apiKey,
                    useCloudTts = state.useCloudTts,
                    pitch = comp?.voicePitch ?: 1.0f,
                    rate = comp?.voiceRate ?: 1.0f
                )
            }
        }
    }

    fun setLayoutMode(mode: StageLayoutMode) {
        _uiState.update {
            it.copy(
                layoutMode = if (it.layoutMode == mode && mode != StageLayoutMode.SPLIT) StageLayoutMode.SPLIT else mode,
                activeTab = MainTab.CHAT
            )
        }
    }

    fun activeCompanion(): CompanionModel? {
        val state = _uiState.value
        return state.companions.find { it.id == state.activeCompanionId }
            ?: state.companions.firstOrNull()
    }

    fun updateServerUrl(url: String) {
        prefs.edit().putString("serverUrl", url).apply()
        _uiState.update { it.copy(serverUrl = url, loginError = null) }
    }

    fun selectCratePlaylist(playlistId: String) {
        _uiState.update { it.copy(activeCratePlaylistId = playlistId) }
    }

    fun selectTab(tab: MainTab) {
        _uiState.update { it.copy(activeTab = tab) }
    }

    fun setCompanionSheetVisible(visible: Boolean) {
        _uiState.update { it.copy(showCompanionSheet = visible) }
    }

    fun setSceneSheetVisible(visible: Boolean) {
        _uiState.update { it.copy(showSceneSheet = visible) }
    }

    fun login(username: String, password: String) {
        val url = _uiState.value.serverUrl.trim()
        if (url.isBlank() || username.isBlank() || password.isBlank()) {
            _uiState.update { it.copy(loginError = "Server-URL, Benutzername und Passwort ausfüllen.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoggingIn = true, loginError = null) }
            apiClient.login(url, username, password)
                .onSuccess { user ->
                    _uiState.update { it.copy(authUser = user, isLoggingIn = false, loginError = null) }
                    loadServerData()
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isLoggingIn = false, loginError = err.message ?: "Login fehlgeschlagen") }
                }
        }
    }

    fun disconnectServer() {
        val url = _uiState.value.serverUrl
        viewModelScope.launch {
            apiClient.logout(url)
            val localHist = loadChatHistoryStatic(prefs, "standalone", _uiState.value.activeCompanionId)
            _uiState.update {
                it.copy(
                    authUser = null,
                    companions = StandaloneDefaults.defaultCompanions,
                    channels = StandaloneDefaults.defaultChannels,
                    tasks = loadLocalTasks(prefs),
                    messages = localHist,
                    dueTaskAlert = null
                )
            }
        }
    }

    private fun loadServerData() {
        val url = _uiState.value.serverUrl
        val uid = _uiState.value.authUser?.id ?: "standalone"
        viewModelScope.launch {
            apiClient.fetchCompanions(url).onSuccess { list ->
                if (list.isNotEmpty()) {
                    val chosen = list.find { it.id == _uiState.value.activeCompanionId } ?: list.first()
                    val loadedHist = loadChatHistoryStatic(prefs, uid, chosen.id)
                    _uiState.update {
                        it.copy(
                            companions = list,
                            activeCompanionId = chosen.id,
                            activeSceneKey = chosen.defaultScene,
                            messages = if (loadedHist.isNotEmpty()) loadedHist else it.messages
                        )
                    }
                }
            }
            apiClient.fetchTasks(url).onSuccess { tasks ->
                _uiState.update { it.copy(tasks = tasks) }
            }
            apiClient.fetchSnChannels(url).onSuccess { channels ->
                if (channels.isNotEmpty()) {
                    _uiState.update { it.copy(channels = channels) }
                }
            }
        }
    }

    fun selectCompanion(companion: CompanionModel) {
        val uid = _uiState.value.authUser?.id ?: "standalone"
        saveChatHistory(uid, _uiState.value.activeCompanionId, _uiState.value.messages)
        val loaded = loadChatHistoryStatic(prefs, uid, companion.id)
        _uiState.update {
            it.copy(
                activeCompanionId = companion.id,
                activeSceneKey = companion.defaultScene,
                messages = loaded,
                showCompanionSheet = false,
                activeTab = MainTab.CHAT
            )
        }
    }

    fun selectScene(sceneKey: String) {
        _uiState.update { it.copy(activeSceneKey = sceneKey, showSceneSheet = false) }
    }

    private fun saveChatHistory(userId: String, companionId: String, msgs: List<ChatMessage>) {
        val arr = JSONArray()
        msgs.takeLast(40).forEach { m ->
            arr.put(JSONObject().apply {
                put("id", m.id)
                put("isUser", m.isUser)
                put("text", m.text)
                if (m.sceneKey != null) put("sceneKey", m.sceneKey)
                put("timestamp", m.timestamp)
            })
        }
        prefs.edit().putString("chat_hist_${userId}_$companionId", arr.toString()).apply()
    }

    private var resumeFetchPlayerAfterVoice = false
    private var resumeLiveStreamAfterVoice = false

    fun onVoiceInputStarted() {
        audioManager.stopSpeaking()
        resumeFetchPlayerAfterVoice = net.sn.fetchplayer.service.RadioService.pauseIfPlaying()
        resumeLiveStreamAfterVoice = audioManager.pauseStreamForVoice()
        Log.i("SN_APP", "Voice input started -> pausedFetch=$resumeFetchPlayerAfterVoice, pausedLive=$resumeLiveStreamAfterVoice")
    }

    fun onVoiceInputCancelled() {
        if (resumeFetchPlayerAfterVoice) net.sn.fetchplayer.service.RadioService.resumeIfAlive()
        if (resumeLiveStreamAfterVoice) audioManager.resumeStreamFromVoice()
        resumeFetchPlayerAfterVoice = false
        resumeLiveStreamAfterVoice = false
    }

    fun onVoiceInputResult(text: String) {
        val shouldResumeFetch = resumeFetchPlayerAfterVoice
        val shouldResumeLive = resumeLiveStreamAfterVoice
        resumeFetchPlayerAfterVoice = false
        resumeLiveStreamAfterVoice = false

        val t = text.lowercase()
        val isPauseOrStop = Regex("\\b(pause|pausieren|anhalten|halt\\s*an|ausmachen|ausschalten|abstellen|abschalten|stoppen|beenden|stopp|stop|mach\\s*aus|schalt\\s*aus)\\b").containsMatchIn(t)
        if (!isPauseOrStop) {
            if (shouldResumeFetch) net.sn.fetchplayer.service.RadioService.resumeIfAlive()
            if (shouldResumeLive) audioManager.resumeStreamFromVoice()
        }
        sendChat(text)
    }

    private fun executeMediaTag(tag: String) {
        val ctx = getApplication<Application>()
        fun launchFetch(mode: String? = null, autoPlay: Boolean = true) {
            val i = Intent(ctx, net.sn.fetchplayer.ui.MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
                .putExtra("EXTRA_COMPANION_ID", _uiState.value.activeCompanionId)
                .putExtra("EXTRA_SCENE_KEY", _uiState.value.activeSceneKey)
            if (mode != null) i.putExtra("EXTRA_TARGET_MODE", mode)
            i.putExtra("EXTRA_AUTO_PLAY", autoPlay)
            ctx.startActivity(i)
        }
        fun sendService(action: String) {
            val s = Intent(ctx, net.sn.fetchplayer.service.RadioService::class.java).setAction(action)
            runCatching { ctx.startService(s) }
        }
        when (tag.uppercase()) {
            "TV" -> {
                audioManager.stopStream()
                launchFetch("SN_TV", true)
            }
            "RADIO" -> {
                audioManager.stopStream()
                launchFetch("SN_RADIO", true)
            }
            "ON_AIR" -> {
                audioManager.stopStream()
                launchFetch("SN_SETTINGS", false)
            }
            "PLAY" -> sendService(net.sn.fetchplayer.service.RadioService.ACTION_PLAY)
            "PAUSE" -> {
                sendService(net.sn.fetchplayer.service.RadioService.ACTION_PAUSE)
                if (audioManager.isStreamPlaying.value) audioManager.toggleStreamPlayPause()
            }
            "NEXT" -> {
                sendService(net.sn.fetchplayer.service.RadioService.ACTION_NEXT)
                audioManager.playNextTrack()
            }
            "PREV" -> {
                sendService(net.sn.fetchplayer.service.RadioService.ACTION_PREVIOUS)
                audioManager.playPrevTrack()
            }
            "STOP" -> {
                sendService(net.sn.fetchplayer.service.RadioService.ACTION_STOP)
                audioManager.stopStream()
            }
        }
    }

    private suspend fun tryDirectMediaIntent(prompt: String): Boolean {
        val t = prompt.lowercase()
        val state = _uiState.value
        val comp = activeCompanion()
        val ctx = getApplication<Application>()

        fun launchFetchPlayer(mode: String? = null, autoPlay: Boolean = true, fullscreen: Boolean? = null) {
            val i = Intent(ctx, net.sn.fetchplayer.ui.MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
                .putExtra("EXTRA_COMPANION_ID", state.activeCompanionId)
                .putExtra("EXTRA_SCENE_KEY", state.activeSceneKey)
            if (mode != null) i.putExtra("EXTRA_TARGET_MODE", mode)
            i.putExtra("EXTRA_AUTO_PLAY", autoPlay)
            if (fullscreen != null) i.putExtra("EXTRA_FULLSCREEN", fullscreen)
            ctx.startActivity(i)
        }

        fun sendRadioServiceAction(action: String) {
            val s = Intent(ctx, net.sn.fetchplayer.service.RadioService::class.java).setAction(action)
            runCatching { ctx.startService(s) }
        }

        if (Regex("(nächster\\s*(track|song|titel)|nächstes\\s*(lied|video|musikvideo)|skip|weiter\\s*schalten|weiterschalten|ein\\s*weiter|\\bnächster\\b|\\bnächstes\\b)").containsMatchIn(t)) {
            sendRadioServiceAction(net.sn.fetchplayer.service.RadioService.ACTION_NEXT)
            audioManager.playNextTrack()
            appendMediaReply("Alles klar, nächster Track läuft!", state.activeSceneKey)
            return true
        }
        if (Regex("(vorheriger\\s*(track|song|titel)|vorheriges\\s*(lied|video)|letztes\\s*(lied|video)|letzter\\s*track|zurück\\s*schalten|zurückschalten)").containsMatchIn(t)) {
            sendRadioServiceAction(net.sn.fetchplayer.service.RadioService.ACTION_PREVIOUS)
            audioManager.playPrevTrack()
            appendMediaReply("Alles klar, ich spiele den vorherigen Track!", state.activeSceneKey)
            return true
        }
        if (Regex("\\b(pause|pausieren|anhalten|halt\\s*an)\\b").containsMatchIn(t) && !t.contains("kaffee")) {
            sendRadioServiceAction(net.sn.fetchplayer.service.RadioService.ACTION_PAUSE)
            if (audioManager.isStreamPlaying.value) audioManager.toggleStreamPlayPause()
            appendMediaReply("Alles klar, Wiedergabe pausiert.", state.activeSceneKey)
            return true
        }
        if (Regex("\\b(vollbild|fullscreen|großbild)\\b").containsMatchIn(t)) {
            launchFetchPlayer(mode = null, autoPlay = true, fullscreen = true)
            appendMediaReply("Alles klar, Vollbild im FetchPlayer!", state.activeSceneKey)
            return true
        }
        if (Regex("\\b(on\\s*air|kurator|fetchplayer\\s*einstellungen)\\b").containsMatchIn(t)) {
            audioManager.stopStream()
            launchFetchPlayer(mode = "SN_SETTINGS", autoPlay = false)
            appendMediaReply("Alles klar, ich öffne ON AIR im FetchPlayer!", state.activeSceneKey)
            return true
        }

        val mentionsTv = Regex("(fernseh(?:e[rn])?|television|\\btv\\b|glotze|station\\s*north\\s*tv|sn[-\\s]?tv)").containsMatchIn(t)
        val mentionsRadio = Regex("(musik|music|radio|manjaro|mucke|sender|main\\s*mix|hip\\s*hop|r&b|rnb|crate|sn[-\\s]?radio)").containsMatchIn(t)
        val isResume = Regex("\\b(weiter\\s*abspielen|weiterspielen|weiter\\s*spielen|fortsetzen|wieder\\s*abspielen|mach\\s*weiter|wiedergabe\\s*(starten|fortsetzen)|play)\\b").containsMatchIn(t)

        if (isResume && !mentionsTv && !mentionsRadio) {
            sendRadioServiceAction(net.sn.fetchplayer.service.RadioService.ACTION_PLAY)
            appendMediaReply("Alles klar, Wiedergabe läuft weiter!", state.activeSceneKey)
            return true
        }

        val isOff = Regex("(ausmachen|ausschalten|abstellen|abschalten|stoppen|beenden|turn\\s*off|switch\\s*off|\\baus\\b|\\bstopp\\b|\\bstop\\b|mach\\s*aus|schalt\\s*aus)").containsMatchIn(t) &&
            !Regex("(anmachen|anschalten|einschalten|turn\\s*on|\\ban\\b|\\bein\\b|\\bstart)").containsMatchIn(t)
        val isNonMediaHardware = Regex("(taschenlampe|licht|wlan|wifi|bluetooth|wecker|timer)").containsMatchIn(t)
        if (isOff && !isNonMediaHardware && (mentionsTv || mentionsRadio || Regex("\\b(stopp|stop|mach\\s*aus|schalt\\s*aus|wiedergabe)\\b").containsMatchIn(t))) {
            sendRadioServiceAction(net.sn.fetchplayer.service.RadioService.ACTION_STOP)
            audioManager.stopStream()
            appendMediaReply(
                if (mentionsTv) "Alles klar, ich habe TV ausgeschaltet." else "Alles klar, Wiedergabe gestoppt.",
                state.activeSceneKey
            )
            return true
        }

        val isOn = isResume || Regex("(anmachen|anschalten|einschalten|anstellen|starten|hören|schauen|gucken|sehen|abspielen|turn\\s*on|switch\\s*on|play|\\ban\\b|\\bein\\b|\\bstart|\\bmach|\\bschalt|\\bspiel|\\bzeig|\\böffne)").containsMatchIn(t)
        val isQuestion = Regex("(\\?|welche|was\\s+gibts|was\\s+gibt)").containsMatchIn(t)

        if (!mentionsTv && !mentionsRadio) return false
        if (isQuestion && !isOff) return false
        if (!isOff && !isOn) return false

        if (mentionsTv) {
            audioManager.stopStream()
            launchFetchPlayer("SN_TV", autoPlay = true)
            appendMediaReply("Alles klar, ich starte SN-TV im FetchPlayer!", state.activeSceneKey)
            return true
        } else {
            audioManager.stopStream()
            launchFetchPlayer("SN_RADIO", autoPlay = true)
            val nextScene = if (comp?.scenes?.containsKey("persona_dj") == true) "persona_dj" else state.activeSceneKey
            appendMediaReply("Alles klar, ich starte SN-RADIO im FetchPlayer!", nextScene)
            return true
        }
    }

    private fun appendMediaReply(replyText: String, nextScene: String) {
        val state = _uiState.value
        val uid = state.authUser?.id ?: "standalone"
        val botMsg = ChatMessage(
            id = "b_${System.currentTimeMillis()}",
            isUser = false,
            text = replyText,
            sceneKey = nextScene
        )
        _uiState.update {
            val updated = it.messages + botMsg
            saveChatHistory(uid, it.activeCompanionId, updated)
            it.copy(messages = updated, activeSceneKey = nextScene, isSendingChat = false)
        }
        if (state.autoSpeak) speakText(replyText)
    }

    fun sendChat(prompt: String) {
        val trimmed = prompt.trim()
        if (trimmed.isBlank()) return
        val state = _uiState.value
        val uid = state.authUser?.id ?: "standalone"
        val userMsg = ChatMessage(id = "u_${System.currentTimeMillis()}", isUser = true, text = trimmed)
        _uiState.update {
            val updated = it.messages + userMsg
            saveChatHistory(uid, it.activeCompanionId, updated)
            it.copy(messages = updated, isSendingChat = true, chatError = null)
        }

        viewModelScope.launch {
            Log.i("SN_APP", "sendChat companion=${state.activeCompanionId}, scene=${state.activeSceneKey}, server=${state.isServerConnected}, prompt='$trimmed'")
            if (tryDirectMediaIntent(trimmed)) {
                Log.i("SN_APP", "Handled by tryDirectMediaIntent")
                return@launch
            }

            val devResult = deviceTools.tryHandleDeviceCommand(trimmed)
            if (devResult.handled) {
                Log.i("SN_APP", "Handled by AndroidDeviceTools: reply='${devResult.reply}', scene=${devResult.sceneKey}")
                val nextScene = devResult.sceneKey?.takeIf { activeCompanion()?.scenes?.containsKey(it) == true }
                    ?: state.activeSceneKey
                val botMsg = ChatMessage(
                    id = "b_${System.currentTimeMillis()}",
                    isUser = false,
                    text = devResult.reply,
                    sceneKey = nextScene
                )
                _uiState.update {
                    val updated = it.messages + botMsg
                    saveChatHistory(uid, it.activeCompanionId, updated)
                    it.copy(messages = updated, activeSceneKey = nextScene, isSendingChat = false)
                }
                if (state.autoSpeak) speakText(devResult.reply)
                return@launch
            }

            val fetchNowPlaying = net.sn.fetchplayer.service.RadioService.getNowPlayingSummary()
            val liveTrack = audioManager.activeCrateTrack.value
            val liveChannel = audioManager.activeChannel.value
            val mediaContext = when {
                fetchNowPlaying != null -> "Aktuelle Medienwiedergabe im FetchPlayer: $fetchNowPlaying"
                liveTrack != null -> "Aktueller Live-Track: ${liveTrack.artist} – ${liveTrack.title}"
                liveChannel != null -> "Aktiver Live-Sender: ${liveChannel.name} (${liveChannel.type})"
                else -> ""
            }

            val enrichedBio = listOf(state.userBio, deviceTools.getDeviceSummary(), mediaContext)
                .filter { it.isNotBlank() }
                .joinToString("\n")

            val result = if (state.isServerConnected) {
                apiClient.sendChat(
                    baseUrl = state.serverUrl,
                    prompt = trimmed,
                    companionId = state.activeCompanionId,
                    history = state.messages,
                    apiKey = state.apiKey,
                    preferredName = state.preferredName,
                    userBio = enrichedBio
                )
            } else {
                directGemini.chat(
                    apiKey = state.apiKey,
                    model = state.selectedModel,
                    prompt = trimmed,
                    companion = activeCompanion(),
                    history = state.messages,
                    preferredName = state.preferredName,
                    userBio = enrichedBio
                )
            }

            result.onSuccess { reply ->
                if (reply.playAction.isNotEmpty()) {
                    val first = reply.playAction.first()
                    audioManager.playChannel(SnChannel(first.id, first.name, first.type, first.url))
                }
                if (reply.mediaAction.isNotBlank()) {
                    executeMediaTag(reply.mediaAction)
                }
                val botMsg = ChatMessage(
                    id = "b_${System.currentTimeMillis()}",
                    isUser = false,
                    text = reply.reply,
                    sceneKey = reply.scene
                )
                _uiState.update {
                    val updated = it.messages + botMsg
                    saveChatHistory(uid, it.activeCompanionId, updated)
                    Log.i("SN_APP", "AI reply received -> scene=${reply.scene}, playAction=${reply.playAction.size}")
                    it.copy(
                        messages = updated,
                        activeSceneKey = reply.scene.ifBlank { it.activeSceneKey },
                        isSendingChat = false
                    )
                }
                if (_uiState.value.autoSpeak) {
                    speakText(reply.spoken.ifBlank { reply.reply })
                }
            }.onFailure { err ->
                Log.e("SN_APP", "sendChat error: ${err.message}", err)
                _uiState.update {
                    it.copy(isSendingChat = false, chatError = err.message ?: "Fehler beim Senden")
                }
            }
        }
    }

    fun createTask(
        title: String,
        minutes: Int = 10,
        scheduleMode: String = "timer",
        dueDate: String = "",
        timeOfDay: String = "",
        repeat: String = "once",
        checklist: List<String> = emptyList(),
        prompt: String = ""
    ) {
        if (title.isBlank()) return
        val state = _uiState.value
        if (state.isServerConnected) {
            viewModelScope.launch {
                apiClient.createTask(
                    baseUrl = state.serverUrl,
                    title = title.trim(),
                    minutes = minutes.coerceIn(1, 1440),
                    scheduleMode = scheduleMode,
                    dueDate = dueDate,
                    timeOfDay = timeOfDay,
                    repeat = repeat,
                    checklist = checklist,
                    prompt = prompt.trim(),
                    sceneKey = state.activeSceneKey
                ).onSuccess { tasks ->
                    _uiState.update { it.copy(tasks = tasks) }
                }
            }
        } else {
            val targetTime = if (scheduleMode == "none") null else System.currentTimeMillis() + minutes.coerceIn(1, 1440) * 60_000L
            val newTask = TaskItem(
                id = "local_${System.currentTimeMillis()}",
                title = title.trim(),
                type = if (scheduleMode == "none") "checklist" else "reminder",
                scheduleMode = scheduleMode,
                repeat = repeat,
                dueDate = dueDate,
                timeOfDay = timeOfDay,
                prompt = prompt.trim(),
                checklist = checklist.map { ChecklistItem(it, false) },
                sceneKey = state.activeSceneKey,
                targetTime = targetTime,
                done = false
            )
            val updated = state.tasks + newTask
            saveLocalTasks(prefs, updated)
            _uiState.update { it.copy(tasks = updated) }
        }
    }

    fun toggleTask(taskId: String) {
        val state = _uiState.value
        if (state.isServerConnected) {
            viewModelScope.launch {
                apiClient.toggleTask(state.serverUrl, taskId).onSuccess { tasks ->
                    _uiState.update {
                        it.copy(tasks = tasks, dueTaskAlert = if (it.dueTaskAlert?.id == taskId) null else it.dueTaskAlert)
                    }
                }
            }
        } else {
            val updated = state.tasks.map { if (it.id == taskId) it.copy(done = !it.done) else it }
            saveLocalTasks(prefs, updated)
            _uiState.update {
                it.copy(tasks = updated, dueTaskAlert = if (it.dueTaskAlert?.id == taskId) null else it.dueTaskAlert)
            }
        }
    }

    fun toggleChecklistItem(taskId: String, itemIndex: Int) {
        val state = _uiState.value
        if (state.isServerConnected) {
            viewModelScope.launch {
                apiClient.toggleChecklistItem(state.serverUrl, taskId, itemIndex).onSuccess { tasks ->
                    _uiState.update { it.copy(tasks = tasks) }
                }
            }
        } else {
            val updated = state.tasks.map { t ->
                if (t.id == taskId) {
                    t.copy(checklist = t.checklist.mapIndexed { idx, item ->
                        if (idx == itemIndex) item.copy(done = !item.done) else item
                    })
                } else t
            }
            saveLocalTasks(prefs, updated)
            _uiState.update { it.copy(tasks = updated) }
        }
    }

    fun deleteTask(taskId: String) {
        val state = _uiState.value
        if (state.isServerConnected) {
            viewModelScope.launch {
                apiClient.deleteTask(state.serverUrl, taskId).onSuccess { tasks ->
                    _uiState.update {
                        it.copy(tasks = tasks, dueTaskAlert = if (it.dueTaskAlert?.id == taskId) null else it.dueTaskAlert)
                    }
                }
            }
        } else {
            val updated = state.tasks.filterNot { it.id == taskId }
            saveLocalTasks(prefs, updated)
            _uiState.update {
                it.copy(tasks = updated, dueTaskAlert = if (it.dueTaskAlert?.id == taskId) null else it.dueTaskAlert)
            }
        }
    }

    fun snoozeDueAlert(minutes: Int = 5) {
        val alert = _uiState.value.dueTaskAlert ?: return
        _uiState.update { st ->
            val updated = st.tasks.map {
                if (it.id == alert.id) it.copy(targetTime = System.currentTimeMillis() + minutes * 60_000L) else it
            }
            if (!st.isServerConnected) saveLocalTasks(prefs, updated)
            st.copy(dueTaskAlert = null, tasks = updated)
        }
    }

    fun dismissDueAlert(done: Boolean) {
        val alert = _uiState.value.dueTaskAlert ?: return
        if (done && !alert.done) {
            toggleTask(alert.id)
        }
        _uiState.update { it.copy(dueTaskAlert = null) }
    }

    fun saveSettings(
        apiKey: String,
        selectedModel: String,
        preferredName: String,
        userBio: String,
        useCloudTts: Boolean,
        autoSpeak: Boolean
    ) {
        prefs.edit()
            .putString("apiKey", apiKey.trim())
            .putString("selectedModel", selectedModel)
            .putString("preferredName", preferredName.trim())
            .putString("userBio", userBio.trim())
            .putBoolean("useCloudTts", useCloudTts)
            .putBoolean("autoSpeak", autoSpeak)
            .apply()
        _uiState.update {
            it.copy(
                apiKey = apiKey.trim(),
                selectedModel = selectedModel,
                preferredName = preferredName.trim(),
                userBio = userBio.trim(),
                useCloudTts = useCloudTts,
                autoSpeak = autoSpeak
            )
        }
    }

    override fun onCleared() {
        super.onCleared()
        audioManager.release()
    }

    companion object {
        private fun loadChatHistoryStatic(prefs: android.content.SharedPreferences, userId: String, companionId: String): List<ChatMessage> {
            val raw = prefs.getString("chat_hist_${userId}_$companionId", null) ?: return emptyList()
            return runCatching {
                val arr = JSONArray(raw)
                (0 until arr.length()).mapNotNull { i ->
                    val o = arr.optJSONObject(i) ?: return@mapNotNull null
                    ChatMessage(
                        id = o.optString("id"),
                        isUser = o.optBoolean("isUser"),
                        text = o.optString("text"),
                        sceneKey = o.optString("sceneKey").takeIf { it.isNotBlank() },
                        timestamp = o.optLong("timestamp")
                    )
                }
            }.getOrDefault(emptyList())
        }

        private fun saveLocalTasks(prefs: android.content.SharedPreferences, tasks: List<TaskItem>) {
            val arr = JSONArray()
            tasks.forEach { t ->
                arr.put(JSONObject().apply {
                    put("id", t.id)
                    put("title", t.title)
                    put("type", t.type)
                    put("scheduleMode", t.scheduleMode)
                    put("repeat", t.repeat)
                    put("dueDate", t.dueDate)
                    put("timeOfDay", t.timeOfDay)
                    put("prompt", t.prompt)
                    put("sceneKey", t.sceneKey)
                    if (t.targetTime != null) put("targetTime", t.targetTime)
                    put("done", t.done)
                    val cl = JSONArray()
                    t.checklist.forEach { c -> cl.put(JSONObject().put("text", c.text).put("done", c.done)) }
                    put("checklist", cl)
                })
            }
            prefs.edit().putString("local_tasks", arr.toString()).apply()
        }

        private fun loadLocalTasks(prefs: android.content.SharedPreferences): List<TaskItem> {
            val raw = prefs.getString("local_tasks", null) ?: return emptyList()
            return runCatching {
                val arr = JSONArray(raw)
                (0 until arr.length()).mapNotNull { i ->
                    val o = arr.optJSONObject(i) ?: return@mapNotNull null
                    val clArr = o.optJSONArray("checklist")
                    val cl = if (clArr != null) {
                        (0 until clArr.length()).mapNotNull { j ->
                            val c = clArr.optJSONObject(j) ?: return@mapNotNull null
                            ChecklistItem(c.optString("text"), c.optBoolean("done", false))
                        }
                    } else emptyList()
                    TaskItem(
                        id = o.optString("id"),
                        title = o.optString("title"),
                        type = o.optString("type", "reminder"),
                        scheduleMode = o.optString("scheduleMode", "timer"),
                        repeat = o.optString("repeat", "once"),
                        dueDate = o.optString("dueDate", ""),
                        timeOfDay = o.optString("timeOfDay", ""),
                        prompt = o.optString("prompt", ""),
                        checklist = cl,
                        sceneKey = o.optString("sceneKey", "persona_casual"),
                        targetTime = if (o.isNull("targetTime")) null else o.optLong("targetTime"),
                        done = o.optBoolean("done", false)
                    )
                }
            }.getOrDefault(emptyList())
        }
    }
}
