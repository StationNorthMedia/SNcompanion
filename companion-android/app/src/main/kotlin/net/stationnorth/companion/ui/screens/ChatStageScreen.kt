package net.stationnorth.companion.ui.screens

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.Tv
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import coil.ImageLoader
import net.stationnorth.companion.data.ChatMessage
import net.stationnorth.companion.data.CompanionModel
import net.stationnorth.companion.data.SnApiClient
import net.stationnorth.companion.data.SnChannel
import net.stationnorth.companion.data.TaskItem
import net.stationnorth.companion.ui.StageLayoutMode
import net.stationnorth.companion.ui.components.CompanionStage
import net.stationnorth.companion.ui.theme.BgChat
import net.stationnorth.companion.ui.theme.Nord0
import net.stationnorth.companion.ui.theme.Nord1
import net.stationnorth.companion.ui.theme.Nord10
import net.stationnorth.companion.ui.theme.Nord11
import net.stationnorth.companion.ui.theme.Nord13
import net.stationnorth.companion.ui.theme.Nord14
import net.stationnorth.companion.ui.theme.Nord2
import net.stationnorth.companion.ui.theme.Nord3
import net.stationnorth.companion.ui.theme.Nord4
import net.stationnorth.companion.ui.theme.Nord6
import net.stationnorth.companion.ui.theme.Nord7
import net.stationnorth.companion.ui.theme.Nord8

@Composable
fun ChatStageScreen(
    serverUrl: String,
    apiClient: SnApiClient,
    imageLoader: ImageLoader,
    companion: CompanionModel?,
    activeSceneKey: String,
    layoutMode: StageLayoutMode,
    messages: List<ChatMessage>,
    isSending: Boolean,
    isSpeaking: Boolean,
    isBufferingTts: Boolean = false,
    audioViseme: Int,
    chatError: String?,
    dueTaskAlert: TaskItem?,
    activeChannel: SnChannel?,
    isStreamPlaying: Boolean,
    exoPlayer: ExoPlayer,
    onSendPrompt: (String) -> Unit,
    onStopSpeaking: () -> Unit,
    onDismissDueAlert: (Boolean) -> Unit,
    onSnoozeDueAlert: () -> Unit,
    onOpenScenePicker: () -> Unit,
    onToggleStreamPlayPause: () -> Unit,
    onStopStream: () -> Unit,
    onVoiceStart: () -> Unit = {},
    onVoiceCancel: () -> Unit = {},
    onVoiceResult: (String) -> Unit = onSendPrompt
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    var inputText by remember { mutableStateOf("") }
    var showInlineTv by remember { mutableStateOf(true) }
    var isListening by remember { mutableStateOf(false) }
    var partialVoiceText by remember { mutableStateOf("") }
    var activeRecognizer by remember { mutableStateOf<SpeechRecognizer?>(null) }
    val listState = rememberLazyListState()
    val isLandscape = LocalConfiguration.current.orientation == Configuration.ORIENTATION_LANDSCAPE

    androidx.compose.runtime.DisposableEffect(Unit) {
        onDispose {
            runCatching { activeRecognizer?.destroy() }
            activeRecognizer = null
        }
    }

    val speechLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        isListening = false
        if (result.resultCode == Activity.RESULT_OK) {
            val spokenList = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            val recognized = spokenList?.firstOrNull()?.trim()
            if (!recognized.isNullOrBlank()) {
                onVoiceResult(recognized)
            } else {
                onVoiceCancel()
            }
        } else {
            onVoiceCancel()
        }
    }

    val launchPopupFallback: () -> Unit = {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Sprich mit ${companion?.name ?: "deinem Begleiter"}")
        }
        runCatching { speechLauncher.launch(intent) }.onFailure { onVoiceCancel() }
    }

    val startInAppListening: () -> Unit = {
        onVoiceStart()
        partialVoiceText = ""
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            launchPopupFallback()
        } else {
            runCatching {
                activeRecognizer?.destroy()
                val sr = SpeechRecognizer.createSpeechRecognizer(context)
                activeRecognizer = sr
                sr.setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) { isListening = true }
                    override fun onBeginningOfSpeech() {}
                    override fun onRmsChanged(rmsdB: Float) {}
                    override fun onBufferReceived(buffer: ByteArray?) {}
                    override fun onEndOfSpeech() { isListening = false }
                    override fun onError(error: Int) {
                        isListening = false
                        partialVoiceText = ""
                        onVoiceCancel()
                    }
                    override fun onResults(results: Bundle?) {
                        isListening = false
                        partialVoiceText = ""
                        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        val recognized = matches?.firstOrNull()?.trim()
                        if (!recognized.isNullOrBlank()) {
                            onVoiceResult(recognized)
                        } else {
                            onVoiceCancel()
                        }
                    }
                    override fun onPartialResults(partialResults: Bundle?) {
                        val partial = partialResults
                            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull()
                            ?.trim()
                        if (!partial.isNullOrBlank()) {
                            partialVoiceText = partial
                        }
                    }
                    override fun onEvent(eventType: Int, params: Bundle?) {}
                })
                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                }
                isListening = true
                sr.startListening(intent)
            }.onFailure {
                isListening = false
                launchPopupFallback()
            }
        }
    }

    val audioPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            startInAppListening()
        } else {
            launchPopupFallback()
        }
    }

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.size - 1)
        }
    }

    val launchVoice: () -> Unit = {
        if (isListening) {
            runCatching { activeRecognizer?.cancel() }
            isListening = false
            partialVoiceText = ""
            onVoiceCancel()
        } else {
            val hasPerm = ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
                PackageManager.PERMISSION_GRANTED
            if (hasPerm) {
                startInAppListening()
            } else {
                audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
            }
        }
    }

    @Composable
    fun ChatColumnContent(modifier: Modifier) {
        Column(modifier = modifier) {
            if (activeChannel != null) {
                val isTv = activeChannel.type.equals("tv", ignoreCase = true) ||
                    activeChannel.type.equals("video", ignoreCase = true)
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 4.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Nord1)
                        .border(1.dp, Nord8.copy(alpha = 0.65f), RoundedCornerShape(12.dp))
                        .padding(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = if (isTv) Icons.Default.Tv else Icons.Default.Radio,
                            contentDescription = null,
                            tint = Nord14,
                            modifier = Modifier.size(18.dp)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = activeChannel.name,
                                color = Nord6,
                                fontWeight = FontWeight.SemiBold,
                                style = MaterialTheme.typography.labelLarge
                            )
                            Text(
                                text = if (isStreamPlaying) "Live · Auto-Ducking aktiv" else "Pausiert",
                                color = Nord7,
                                style = MaterialTheme.typography.labelSmall
                            )
                        }
                        if (isTv) {
                            IconButton(onClick = { showInlineTv = !showInlineTv }, modifier = Modifier.size(32.dp)) {
                                Icon(
                                    imageVector = if (showInlineTv) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                                    contentDescription = "TV ein/ausklappen",
                                    tint = Nord8
                                )
                            }
                        }
                        IconButton(onClick = onToggleStreamPlayPause, modifier = Modifier.size(32.dp)) {
                            Icon(
                                imageVector = if (isStreamPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                contentDescription = "Play/Pause",
                                tint = Nord8
                            )
                        }
                        IconButton(onClick = onStopStream, modifier = Modifier.size(32.dp)) {
                            Icon(Icons.Default.Stop, contentDescription = "Stopp", tint = Nord11)
                        }
                    }
                    if (isTv && showInlineTv) {
                        Spacer(modifier = Modifier.height(6.dp))
                        AndroidView(
                            factory = { ctx ->
                                PlayerView(ctx).apply {
                                    player = exoPlayer
                                    useController = true
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .aspectRatio(16f / 9f)
                                .clip(RoundedCornerShape(8.dp))
                                .background(Nord0)
                        )
                    }
                }
            }

            if (dueTaskAlert != null) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 4.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Nord13.copy(alpha = 0.16f))
                        .border(1.dp, Nord13, RoundedCornerShape(12.dp))
                        .padding(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Default.NotificationsActive, contentDescription = null, tint = Nord13)
                    Column(modifier = Modifier.weight(1f)) {
                        Text(dueTaskAlert.title, color = Nord6, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
                        Text("Erinnerung fällig", color = Nord13, style = MaterialTheme.typography.labelSmall)
                    }
                    Button(
                        onClick = { onDismissDueAlert(true) },
                        colors = ButtonDefaults.buttonColors(containerColor = Nord14, contentColor = Nord0),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                        Text(" Erledigt", style = MaterialTheme.typography.labelMedium)
                    }
                    TextButton(
                        onClick = onSnoozeDueAlert,
                        contentPadding = PaddingValues(horizontal = 6.dp, vertical = 4.dp)
                    ) {
                        Text("+5m", color = Nord13, fontWeight = FontWeight.Bold)
                    }
                    IconButton(onClick = { onDismissDueAlert(false) }, modifier = Modifier.size(28.dp)) {
                        Icon(Icons.Default.Close, contentDescription = null, tint = Nord4)
                    }
                }
            }

            val quickPrompts = companion?.scenarioChats?.get(activeSceneKey)
                ?: companion?.scenarioChats?.values?.firstOrNull()
                ?: listOf("Mach Radio an", "Starte Station North TV", "Hallo! Wie läuft's?")

            LazyRow(
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(quickPrompts.take(5)) { prompt ->
                    AssistChip(
                        onClick = { onSendPrompt(prompt) },
                        label = { Text(prompt, maxLines = 1) },
                        colors = AssistChipDefaults.assistChipColors(
                            containerColor = Nord1,
                            labelColor = Nord8
                        )
                    )
                }
            }

            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (messages.isEmpty()) {
                    item {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(20.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "Schreib oder sprich mit ${companion?.name ?: "Lyra"} — z. B. „Mach Radio an“ oder „Starte Station North TV“.",
                                color = Nord4,
                                style = MaterialTheme.typography.bodyMedium
                            )
                        }
                    }
                }
                items(messages, key = { it.id }) { msg ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = if (msg.isUser) Arrangement.End else Arrangement.Start
                    ) {
                        Column(
                            modifier = Modifier
                                .widthIn(max = 300.dp)
                                .clip(
                                    RoundedCornerShape(
                                        topStart = 14.dp,
                                        topEnd = 14.dp,
                                        bottomStart = if (msg.isUser) 14.dp else 4.dp,
                                        bottomEnd = if (msg.isUser) 4.dp else 14.dp
                                    )
                                )
                                .background(if (msg.isUser) Nord10 else Nord1)
                                .border(1.dp, if (msg.isUser) Nord8.copy(alpha = 0.35f) else Nord3, RoundedCornerShape(14.dp))
                                .padding(12.dp)
                        ) {
                            Text(
                                text = msg.text,
                                color = Nord6,
                                style = MaterialTheme.typography.bodyMedium
                            )
                            if (!msg.isUser && !msg.sceneKey.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = "[${msg.sceneKey}]",
                                    color = Nord7,
                                    style = MaterialTheme.typography.labelSmall
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgChat)
    ) {
        when {
            layoutMode == StageLayoutMode.STAGE_FULLSCREEN -> {
                // Fullscreen Stage (no 16:9 box frame, no text overlay!)
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .background(Nord0)
                ) {
                    CompanionStage(
                        serverUrl = serverUrl,
                        apiClient = apiClient,
                        imageLoader = imageLoader,
                        companion = companion,
                        activeSceneKey = activeSceneKey,
                        isSpeaking = isSpeaking,
                        isBufferingTts = isBufferingTts,
                        audioViseme = audioViseme,
                        isThinking = isSending,
                        isFullscreen = true,
                        isLandscape = isLandscape,
                        onStopSpeaking = onStopSpeaking,
                        onOpenScenePicker = onOpenScenePicker,
                        modifier = Modifier.fillMaxSize()
                    )
                }
            }
            isLandscape && layoutMode == StageLayoutMode.SPLIT -> {
                // Landscape Split (1:1 like Web-App: Chat left, Stage right!)
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                ) {
                    ChatColumnContent(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                    )
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight(),
                        contentAlignment = Alignment.Center
                    ) {
                        CompanionStage(
                            serverUrl = serverUrl,
                            apiClient = apiClient,
                            imageLoader = imageLoader,
                            companion = companion,
                            activeSceneKey = activeSceneKey,
                            isSpeaking = isSpeaking,
                            audioViseme = audioViseme,
                            isThinking = isSending,
                            isFullscreen = false,
                            isLandscape = true,
                            onStopSpeaking = onStopSpeaking,
                            onOpenScenePicker = onOpenScenePicker
                        )
                    }
                }
            }
            else -> {
                // Portrait Split (Stage on top, Chat below) or Chat-Only
                if (layoutMode == StageLayoutMode.SPLIT) {
                    CompanionStage(
                        serverUrl = serverUrl,
                        apiClient = apiClient,
                        imageLoader = imageLoader,
                        companion = companion,
                        activeSceneKey = activeSceneKey,
                        isSpeaking = isSpeaking,
                        isBufferingTts = isBufferingTts,
                        audioViseme = audioViseme,
                        isThinking = isSending,
                        isFullscreen = false,
                        isLandscape = false,
                        onStopSpeaking = onStopSpeaking,
                        onOpenScenePicker = onOpenScenePicker
                    )
                }
                ChatColumnContent(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                )
            }
        }

        if (!chatError.isNullOrBlank()) {
            Text(
                text = chatError,
                color = Nord11,
                style = MaterialTheme.typography.labelMedium,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Nord11.copy(alpha = 0.14f))
                    .padding(horizontal = 14.dp, vertical = 6.dp)
            )
        }

        // Input Composer + Mic (compact in Fullscreen)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(if (layoutMode == StageLayoutMode.STAGE_FULLSCREEN) Nord0.copy(alpha = 0.92f) else Nord1)
                .border(1.dp, Nord3)
                .padding(
                    horizontal = 10.dp,
                    vertical = if (layoutMode == StageLayoutMode.STAGE_FULLSCREEN) 4.dp else 8.dp
                ),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            IconButton(
                onClick = launchVoice,
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(if (isListening) Nord11 else Nord2)
            ) {
                Icon(
                    Icons.Default.Mic,
                    contentDescription = if (isListening) "Aufnahme stoppen" else "Spracheingabe",
                    tint = if (isListening) Nord6 else Nord8
                )
            }

            OutlinedTextField(
                value = inputText,
                onValueChange = { inputText = it },
                placeholder = {
                    Text(
                        if (isListening) {
                            if (partialVoiceText.isNotBlank()) "🎤 $partialVoiceText" else "🎤 Ich höre zu…"
                        } else {
                            "Nachricht eingeben…"
                        },
                        color = if (isListening) Nord8 else Nord4.copy(alpha = 0.6f)
                    )
                },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Nord8,
                    unfocusedBorderColor = Nord3,
                    focusedTextColor = Nord6,
                    unfocusedTextColor = Nord6,
                    focusedContainerColor = BgChat,
                    unfocusedContainerColor = BgChat
                ),
                modifier = Modifier.weight(1f)
            )

            if (isSending) {
                CircularProgressIndicator(modifier = Modifier.size(28.dp), color = Nord8, strokeWidth = 2.5.dp)
            } else {
                IconButton(
                    onClick = {
                        val toSend = inputText
                        inputText = ""
                        onSendPrompt(toSend)
                    },
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Nord8)
                ) {
                    Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Senden", tint = Nord0)
                }
            }
        }
    }
}
