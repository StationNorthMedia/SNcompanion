package net.stationnorth.companion

import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.foundation.layout.height
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material.icons.filled.FullscreenExit
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import net.stationnorth.companion.ui.MainTab
import net.stationnorth.companion.ui.SnViewModel
import net.stationnorth.companion.ui.StageLayoutMode
import net.stationnorth.companion.ui.screens.ChatStageScreen
import net.stationnorth.companion.ui.screens.CompanionsScreen
import net.stationnorth.companion.ui.screens.MediaScreen
import net.stationnorth.companion.ui.screens.SettingsScreen
import net.stationnorth.companion.ui.screens.TasksScreen
import net.stationnorth.companion.ui.theme.BgChat
import net.stationnorth.companion.ui.theme.Nord0
import net.stationnorth.companion.ui.theme.Nord1
import net.stationnorth.companion.ui.theme.Nord11
import net.stationnorth.companion.ui.theme.Nord2
import net.stationnorth.companion.ui.theme.Nord3
import net.stationnorth.companion.ui.theme.Nord4
import net.stationnorth.companion.ui.theme.Nord6
import net.stationnorth.companion.ui.theme.Nord7
import net.stationnorth.companion.ui.theme.Nord8
import net.stationnorth.companion.ui.theme.SNCompanionTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            SNCompanionTheme {
                SnCompanionApp()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SnCompanionApp(vm: SnViewModel = viewModel()) {
    val context = LocalContext.current
    val state by vm.uiState.collectAsState()
    val isSpeaking by vm.audioManager.isSpeaking.collectAsState()
    val isBufferingTts by vm.audioManager.isBufferingTts.collectAsState()
    val audioViseme by vm.audioManager.currentViseme.collectAsState()
    val isLandscape = LocalConfiguration.current.orientation == Configuration.ORIENTATION_LANDSCAPE
    val activeChannel by vm.audioManager.activeChannel.collectAsState()
    val activeCrateTrack by vm.audioManager.activeCrateTrack.collectAsState()
    val playbackMode by vm.audioManager.playbackMode.collectAsState()
    val isStreamPlaying by vm.audioManager.isStreamPlaying.collectAsState()
    val isResolvingTrack by vm.audioManager.isResolvingTrack.collectAsState()
    val isShuffle by vm.audioManager.isShuffle.collectAsState()

    val imageLoader = remember(state.serverUrl) {
        vm.createImageLoader(state.serverUrl)
    }

    val openFetchPlayer: () -> Unit = {
        runCatching {
            val i = Intent(context, net.sn.fetchplayer.ui.MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
                .putExtra("EXTRA_COMPANION_ID", state.activeCompanionId)
                .putExtra("EXTRA_SCENE_KEY", state.activeSceneKey)
            context.startActivity(i)
        }
    }

    val activeComp = state.companions.find { it.id == state.activeCompanionId } ?: state.companions.firstOrNull()
    val avatarUrl = activeComp?.let {
        vm.apiClient.buildCompanionAssetUrl(state.serverUrl, it.id, it.previewPath ?: it.avatarPath)
    }

    Scaffold(
        containerColor = BgChat,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Nord1,
                    titleContentColor = Nord6
                ),
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier
                            .clip(RoundedCornerShape(24.dp))
                            .clickable { vm.setCompanionSheetVisible(true) }
                            .padding(vertical = 4.dp, horizontal = 4.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(Nord0)
                                .border(1.dp, Nord8, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            if (avatarUrl != null) {
                                AsyncImage(
                                    model = avatarUrl,
                                    imageLoader = imageLoader,
                                    contentDescription = activeComp.name,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                        }
                        Column {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = activeComp?.name ?: "Lyra",
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.titleMedium
                                )
                                Icon(
                                    imageVector = Icons.Default.KeyboardArrowDown,
                                    contentDescription = "Begleiter wechseln",
                                    tint = Nord8,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                            Text(
                                text = if (state.isServerConnected) "${state.authUser?.username} · Server Sync" else "Standalone · Lokal",
                                style = MaterialTheme.typography.labelSmall,
                                color = Nord7
                            )
                        }
                    }
                },
                actions = {
                    // 1:1 Header Quick Controls (Vorlesen, Mute, Nur Chat, Vollbild)
                    IconButton(onClick = vm::replayOrStopSpeech) {
                        Icon(
                            imageVector = if (isSpeaking) Icons.Default.Stop else Icons.Default.PlayArrow,
                            contentDescription = "Vorlesen / Stopp",
                            tint = if (isSpeaking) Nord11 else Nord8
                        )
                    }
                    IconButton(onClick = vm::toggleMute) {
                        Icon(
                            imageVector = if (state.isMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                            contentDescription = "Ton an/aus",
                            tint = if (state.isMuted) Nord11 else Nord4
                        )
                    }
                    IconButton(onClick = { vm.setLayoutMode(StageLayoutMode.CHAT_ONLY) }) {
                        Icon(
                            imageVector = Icons.Default.MenuBook,
                            contentDescription = "Nur Chat",
                            tint = if (state.layoutMode == StageLayoutMode.CHAT_ONLY) Nord8 else Nord4
                        )
                    }
                    IconButton(onClick = { vm.setLayoutMode(StageLayoutMode.STAGE_FULLSCREEN) }) {
                        Icon(
                            imageVector = if (state.layoutMode == StageLayoutMode.STAGE_FULLSCREEN) Icons.Default.FullscreenExit else Icons.Default.Fullscreen,
                            contentDescription = "Vollbild Stage",
                            tint = if (state.layoutMode == StageLayoutMode.STAGE_FULLSCREEN) Nord8 else Nord4
                        )
                    }
                }
            )
        },
        bottomBar = {
            if (isLandscape) {
                Surface(color = Nord1, modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .navigationBarsPadding()
                            .height(46.dp)
                            .padding(horizontal = 12.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val tabs = listOf(
                            Triple(MainTab.CHAT, Icons.Default.ChatBubbleOutline, "Chat"),
                            Triple(MainTab.MEDIA, Icons.Default.Radio, "Radio & TV"),
                            Triple(MainTab.TASKS, Icons.Default.Checklist, "Tasks"),
                            Triple(MainTab.SETTINGS, Icons.Default.Settings, "Setup")
                        )
                        tabs.forEach { (tab, icon, label) ->
                            val selected = state.activeTab == tab
                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(if (selected) Nord2 else androidx.compose.ui.graphics.Color.Transparent)
                                    .clickable {
                                        if (tab == MainTab.MEDIA) openFetchPlayer() else vm.selectTab(tab)
                                    }
                                    .padding(horizontal = 14.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = label,
                                    tint = if (selected) Nord8 else Nord4,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = label,
                                    color = if (selected) Nord8 else Nord4,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal
                                )
                            }
                        }
                    }
                }
            } else {
                NavigationBar(containerColor = Nord1) {
                    val navColors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Nord8,
                        selectedTextColor = Nord8,
                        unselectedIconColor = Nord4,
                        unselectedTextColor = Nord4,
                        indicatorColor = Nord2
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainTab.CHAT,
                        onClick = { vm.selectTab(MainTab.CHAT) },
                        icon = { Icon(Icons.Default.ChatBubbleOutline, contentDescription = null) },
                        label = { Text("Chat") },
                        colors = navColors
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainTab.MEDIA,
                        onClick = openFetchPlayer,
                        icon = { Icon(Icons.Default.Radio, contentDescription = null) },
                        label = { Text("Radio & TV") },
                        colors = navColors
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainTab.TASKS,
                        onClick = { vm.selectTab(MainTab.TASKS) },
                        icon = { Icon(Icons.Default.Checklist, contentDescription = null) },
                        label = { Text("Tasks") },
                        colors = navColors
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainTab.SETTINGS,
                        onClick = { vm.selectTab(MainTab.SETTINGS) },
                        icon = { Icon(Icons.Default.Settings, contentDescription = null) },
                        label = { Text("Setup") },
                        colors = navColors
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Nord0)
                .padding(innerPadding)
        ) {
            when (state.activeTab) {
                MainTab.CHAT -> ChatStageScreen(
                    serverUrl = state.serverUrl,
                    apiClient = vm.apiClient,
                    imageLoader = imageLoader,
                    companion = activeComp,
                    activeSceneKey = state.activeSceneKey,
                    layoutMode = state.layoutMode,
                    messages = state.messages,
                    isSending = state.isSendingChat,
                    isSpeaking = isSpeaking,
                    isBufferingTts = isBufferingTts,
                    audioViseme = audioViseme,
                    chatError = state.chatError,
                    dueTaskAlert = state.dueTaskAlert,
                    activeChannel = activeChannel,
                    isStreamPlaying = isStreamPlaying,
                    exoPlayer = vm.audioManager.exoPlayer,
                    onSendPrompt = vm::sendChat,
                    onStopSpeaking = vm.audioManager::stopSpeaking,
                    onDismissDueAlert = vm::dismissDueAlert,
                    onSnoozeDueAlert = { vm.snoozeDueAlert(5) },
                    onOpenScenePicker = { vm.setSceneSheetVisible(true) },
                    onToggleStreamPlayPause = vm.audioManager::toggleStreamPlayPause,
                    onStopStream = vm.audioManager::stopStream,
                    onVoiceStart = vm::onVoiceInputStarted,
                    onVoiceCancel = vm::onVoiceInputCancelled,
                    onVoiceResult = vm::onVoiceInputResult
                )
                MainTab.MEDIA -> MediaScreen(
                    channels = state.channels,
                    cratePlaylists = state.cratePlaylists,
                    activeCratePlaylistId = state.activeCratePlaylistId,
                    activeChannel = activeChannel,
                    activeCrateTrack = activeCrateTrack,
                    playbackMode = playbackMode,
                    isPlaying = isStreamPlaying,
                    isResolvingTrack = isResolvingTrack,
                    isShuffle = isShuffle,
                    exoPlayer = vm.audioManager.exoPlayer,
                    onPlayChannel = vm.audioManager::playChannel,
                    onSelectCratePlaylist = vm::selectCratePlaylist,
                    onPlayCrateTrack = vm.audioManager::playCrateTrack,
                    onSetPlaybackMode = vm.audioManager::setPlaybackMode,
                    onNextTrack = vm.audioManager::playNextTrack,
                    onPrevTrack = vm.audioManager::playPrevTrack,
                    onToggleShuffle = vm.audioManager::toggleShuffle,
                    onTogglePlayPause = vm.audioManager::toggleStreamPlayPause,
                    onStop = vm.audioManager::stopStream
                )
                MainTab.TASKS -> TasksScreen(
                    tasks = state.tasks,
                    onCreateTask = vm::createTask,
                    onToggleTask = vm::toggleTask,
                    onToggleChecklistItem = vm::toggleChecklistItem,
                    onDeleteTask = vm::deleteTask
                )
                MainTab.SETTINGS -> SettingsScreen(
                    serverUrl = state.serverUrl,
                    user = state.authUser,
                    isLoggingIn = state.isLoggingIn,
                    loginError = state.loginError,
                    initialApiKey = state.apiKey,
                    initialSelectedModel = state.selectedModel,
                    initialPreferredName = state.preferredName,
                    initialUserBio = state.userBio,
                    initialUseCloudTts = state.useCloudTts,
                    initialAutoSpeak = state.autoSpeak,
                    liveChannels = state.channels,
                    activeLiveChannel = activeChannel,
                    isLivePlaying = isStreamPlaying,
                    onPlayLiveChannel = vm.audioManager::playChannel,
                    onStopLiveChannel = vm.audioManager::stopStream,
                    onServerUrlChange = vm::updateServerUrl,
                    onConnectServer = vm::login,
                    onDisconnectServer = vm::disconnectServer,
                    onSave = vm::saveSettings
                )
            }
        }
    }

    if (state.showCompanionSheet) {
        ModalBottomSheet(
            onDismissRequest = { vm.setCompanionSheetVisible(false) },
            containerColor = Nord1,
            contentColor = Nord6
        ) {
            Box(modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp)) {
                CompanionsScreen(
                    serverUrl = state.serverUrl,
                    apiClient = vm.apiClient,
                    imageLoader = imageLoader,
                    companions = state.companions,
                    activeCompanionId = state.activeCompanionId,
                    onSelectCompanion = vm::selectCompanion
                )
            }
        }
    }

    if (state.showSceneSheet && activeComp != null) {
        ModalBottomSheet(
            onDismissRequest = { vm.setSceneSheetVisible(false) },
            containerColor = Nord1,
            contentColor = Nord6
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(start = 16.dp, end = 16.dp, bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = "Garderobe & Szenen (${activeComp.name})",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = Nord6
                )
                activeComp.scenes.values.forEach { scene ->
                    val isSelected = scene.key == state.activeSceneKey
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (isSelected) Nord2 else Nord0)
                            .border(1.dp, if (isSelected) Nord8 else Nord3, RoundedCornerShape(12.dp))
                            .clickable { vm.selectScene(scene.key) }
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = scene.name,
                            color = if (isSelected) Nord8 else Nord6,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = scene.key,
                            color = Nord7,
                            style = MaterialTheme.typography.labelSmall
                        )
                    }
                }
            }
        }
    }
}
