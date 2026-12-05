package net.stationnorth.companion.ui.screens

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.SkipPrevious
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import net.stationnorth.companion.audio.SnPlaybackMode
import net.stationnorth.companion.data.SnChannel
import net.stationnorth.companion.media.CratePlaylist
import net.stationnorth.companion.media.CrateTrack
import net.stationnorth.companion.ui.theme.BgChat
import net.stationnorth.companion.ui.theme.Nord0
import net.stationnorth.companion.ui.theme.Nord1
import net.stationnorth.companion.ui.theme.Nord11
import net.stationnorth.companion.ui.theme.Nord14
import net.stationnorth.companion.ui.theme.Nord2
import net.stationnorth.companion.ui.theme.Nord3
import net.stationnorth.companion.ui.theme.Nord4
import net.stationnorth.companion.ui.theme.Nord6
import net.stationnorth.companion.ui.theme.Nord7
import net.stationnorth.companion.ui.theme.Nord8

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MediaScreen(
    channels: List<SnChannel>,
    cratePlaylists: List<CratePlaylist>,
    activeCratePlaylistId: String,
    activeChannel: SnChannel?,
    activeCrateTrack: CrateTrack?,
    playbackMode: SnPlaybackMode,
    isPlaying: Boolean,
    isResolvingTrack: Boolean,
    isShuffle: Boolean,
    exoPlayer: ExoPlayer,
    onPlayChannel: (SnChannel) -> Unit,
    onSelectCratePlaylist: (String) -> Unit,
    onPlayCrateTrack: (List<CrateTrack>, Int) -> Unit,
    onSetPlaybackMode: (SnPlaybackMode) -> Unit,
    onNextTrack: () -> Unit,
    onPrevTrack: () -> Unit,
    onToggleShuffle: () -> Unit,
    onTogglePlayPause: () -> Unit,
    onStop: () -> Unit
) {
    val context = LocalContext.current
    val activePlaylist = cratePlaylists.find { it.id == activeCratePlaylistId } ?: cratePlaylists.firstOrNull()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgChat)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Button(
            onClick = {
                onStop()
                runCatching {
                    context.startActivity(Intent(context, net.sn.fetchplayer.ui.MainActivity::class.java))
                }
            },
            colors = ButtonDefaults.buttonColors(containerColor = Nord8, contentColor = Nord0),
            modifier = Modifier.fillMaxWidth()
        ) {
            Icon(Icons.Default.OpenInNew, contentDescription = null, modifier = Modifier.size(18.dp))
            Text(" SN FetchPlayer (Vollbild-App) öffnen", fontWeight = FontWeight.Bold)
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Station North Player",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = Nord6
            )
            // Mode Switcher (1:1 like SnFetchPlayer: SN RADIO vs SN TV)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                AssistChip(
                    onClick = { onSetPlaybackMode(SnPlaybackMode.SN_RADIO) },
                    label = { Text("📻 RADIO") },
                    colors = AssistChipDefaults.assistChipColors(
                        containerColor = if (playbackMode == SnPlaybackMode.SN_RADIO) Nord8.copy(alpha = 0.22f) else Nord1,
                        labelColor = if (playbackMode == SnPlaybackMode.SN_RADIO) Nord8 else Nord4
                    )
                )
                AssistChip(
                    onClick = { onSetPlaybackMode(SnPlaybackMode.SN_TV) },
                    label = { Text("📺 TV") },
                    colors = AssistChipDefaults.assistChipColors(
                        containerColor = if (playbackMode == SnPlaybackMode.SN_TV) Nord8.copy(alpha = 0.22f) else Nord1,
                        labelColor = if (playbackMode == SnPlaybackMode.SN_TV) Nord8 else Nord4
                    )
                )
            }
        }

        // Now Playing Deck
        if (activeChannel != null) {
            val isTvVideo = activeChannel.type.equals("tv", ignoreCase = true) ||
                activeChannel.type.equals("video", ignoreCase = true)

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Nord1)
                    .border(1.dp, Nord8, RoundedCornerShape(16.dp))
                    .padding(10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (isTvVideo) {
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
                            .clip(RoundedCornerShape(10.dp))
                            .background(Nord0)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    if (isResolvingTrack) {
                        CircularProgressIndicator(modifier = Modifier.size(20.dp), color = Nord8, strokeWidth = 2.dp)
                    } else {
                        Icon(
                            imageVector = if (isTvVideo) Icons.Default.Tv else Icons.Default.Radio,
                            contentDescription = null,
                            tint = Nord14
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = activeChannel.name,
                            color = Nord6,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = when {
                                isResolvingTrack -> "SnFetch löst Stream auf…"
                                isPlaying -> "Läuft · Auto-Ducking aktiv"
                                else -> "Pausiert"
                            },
                            color = Nord7,
                            style = MaterialTheme.typography.labelSmall
                        )
                    }
                    if (activeCrateTrack != null) {
                        IconButton(onClick = onToggleShuffle, modifier = Modifier.size(34.dp)) {
                            Icon(Icons.Default.Shuffle, contentDescription = "Shuffle", tint = if (isShuffle) Nord8 else Nord4)
                        }
                        IconButton(onClick = onPrevTrack, modifier = Modifier.size(34.dp)) {
                            Icon(Icons.Default.SkipPrevious, contentDescription = "Zurück", tint = Nord6)
                        }
                    }
                    IconButton(onClick = onTogglePlayPause, modifier = Modifier.size(34.dp)) {
                        Icon(
                            imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                            contentDescription = "Play/Pause",
                            tint = Nord8
                        )
                    }
                    if (activeCrateTrack != null) {
                        IconButton(onClick = onNextTrack, modifier = Modifier.size(34.dp)) {
                            Icon(Icons.Default.SkipNext, contentDescription = "Weiter", tint = Nord6)
                        }
                    }
                    IconButton(onClick = onStop, modifier = Modifier.size(34.dp)) {
                        Icon(Icons.Default.Stop, contentDescription = "Stopp", tint = Nord11)
                    }
                }
            }
        }

        LazyColumn(
            contentPadding = PaddingValues(bottom = 16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.weight(1f)
        ) {
            // 1. Live Streams
            item {
                Text("Live Streams", color = Nord7, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            }
            itemsIndexed(channels, key = { _, ch -> "live_${ch.id}" }) { _, ch ->
                val isActive = activeChannel?.id == ch.id
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(Nord1)
                        .border(1.dp, if (isActive) Nord8 else Nord3, RoundedCornerShape(12.dp))
                        .clickable { onPlayChannel(ch) }
                        .padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(
                        imageVector = if (ch.type == "tv") Icons.Default.Tv else Icons.Default.Radio,
                        contentDescription = null,
                        tint = if (isActive) Nord8 else Nord7
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(ch.name, color = Nord6, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        if (ch.description.isNotBlank()) {
                            Text(ch.description, color = Nord4, style = MaterialTheme.typography.bodySmall, maxLines = 1)
                        }
                    }
                    Text(ch.type.uppercase(), color = Nord8, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                }
            }

            // 2. SnFetch Curated Crate Playlists
            if (cratePlaylists.isNotEmpty()) {
                item {
                    Text(
                        text = "SN Crate Mixes (Autark via InnerTube)",
                        color = Nord7,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(top = 6.dp)
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.padding(top = 4.dp)
                    ) {
                        cratePlaylists.forEach { pl ->
                            val selected = pl.id == activePlaylist?.id
                            AssistChip(
                                onClick = { onSelectCratePlaylist(pl.id) },
                                label = { Text(pl.name) },
                                colors = AssistChipDefaults.assistChipColors(
                                    containerColor = if (selected) Nord8.copy(alpha = 0.22f) else Nord2,
                                    labelColor = if (selected) Nord8 else Nord4
                                )
                            )
                        }
                    }
                }

                if (activePlaylist != null) {
                    itemsIndexed(activePlaylist.tracks, key = { idx, tr -> "${activePlaylist.id}_${tr.youtubeId}_$idx" }) { idx, tr ->
                        val isPlayingThis = activeCrateTrack?.youtubeId == tr.youtubeId
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (isPlayingThis) Nord2 else Nord1)
                                .border(1.dp, if (isPlayingThis) Nord8 else Nord3, RoundedCornerShape(10.dp))
                                .clickable { onPlayCrateTrack(activePlaylist.tracks, idx) }
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = "${idx + 1}",
                                color = if (isPlayingThis) Nord8 else Nord4,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = tr.title,
                                    color = if (isPlayingThis) Nord8 else Nord6,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = tr.artist,
                                    color = Nord4,
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Icon(
                                imageVector = if (isPlayingThis && isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                contentDescription = null,
                                tint = Nord8
                            )
                        }
                    }
                }
            }
        }
    }
}
