package net.stationnorth.companion.ui.components

import android.util.Log
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import coil.ImageLoader
import coil.compose.AsyncImage
import kotlinx.coroutines.delay
import net.stationnorth.companion.data.CompanionModel
import net.stationnorth.companion.data.SnApiClient
import net.stationnorth.companion.ui.theme.Nord0
import net.stationnorth.companion.ui.theme.Nord1
import net.stationnorth.companion.ui.theme.Nord11
import net.stationnorth.companion.ui.theme.Nord14
import net.stationnorth.companion.ui.theme.Nord3
import net.stationnorth.companion.ui.theme.Nord6
import net.stationnorth.companion.ui.theme.Nord8
import kotlin.math.PI
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.random.Random

@Composable
fun CompanionStage(
    serverUrl: String,
    apiClient: SnApiClient,
    imageLoader: ImageLoader,
    companion: CompanionModel?,
    activeSceneKey: String,
    isSpeaking: Boolean,
    isBufferingTts: Boolean = false,
    audioViseme: Int = 0,
    isThinking: Boolean,
    isFullscreen: Boolean = false,
    isLandscape: Boolean = false,
    onStopSpeaking: () -> Unit,
    onOpenScenePicker: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    // 1. Subtle Breathing + Ember Phase
    val infinite = rememberInfiniteTransition(label = "companion_idle")
    val breathPhase by infinite.animateFloat(
        initialValue = 0f,
        targetValue = (2f * PI).toFloat(),
        animationSpec = infiniteRepeatable(tween(4200, easing = LinearEasing), RepeatMode.Restart),
        label = "breath_phase"
    )
    val smokePhase by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2400, easing = LinearEasing), RepeatMode.Restart),
        label = "smoke_phase"
    )
    val pulseAlpha by infinite.animateFloat(
        initialValue = 0.4f,
        targetValue = 0.95f,
        animationSpec = infiniteRepeatable(tween(800), RepeatMode.Reverse),
        label = "speak_pulse"
    )

    // 2. Natural Eye Blinking (every 2.8 - 5.2s for 130ms)
    var isBlinking by remember(companion?.id) { mutableStateOf(false) }
    LaunchedEffect(companion?.id) {
        while (true) {
            delay(Random.nextLong(2800L, 5200L))
            isBlinking = true
            delay(130L)
            isBlinking = false
        }
    }

    // 3. Fallback Cadence only if native TTS is active without PCM envelope
    var fallbackViseme by remember { mutableIntStateOf(0) }
    LaunchedEffect(isSpeaking, audioViseme) {
        if (!isSpeaking || audioViseme > 0) {
            fallbackViseme = 0
        } else {
            val cadence = listOf(1, 3, 2, 4, 2, 1, 4, 3)
            var step = 0
            while (isSpeaking && audioViseme == 0) {
                fallbackViseme = cadence[step % cadence.size]
                step++
                delay(140L)
            }
            fallbackViseme = 0
        }
    }

    val activeViseme = if (isSpeaking) (if (audioViseme > 0) audioViseme else fallbackViseme) else 0

    val sceneObj = companion?.scenes?.get(activeSceneKey)
    val bgPath = sceneObj?.bg ?: companion?.backgroundPath
    val fgPath = sceneObj?.img ?: companion?.avatarPath
    val bgUrl = companion?.let { apiClient.buildCompanionAssetUrl(serverUrl, it.id, bgPath) }
    val fgUrl = companion?.let { apiClient.buildCompanionAssetUrl(serverUrl, it.id, fgPath) }

    LaunchedEffect(companion?.id, activeSceneKey, bgUrl, fgUrl) {
        Log.i("SN_APP", "Stage render companion=${companion?.id}, scene=$activeSceneKey, bgUrl=$bgUrl, fgUrl=$fgUrl")
    }

    // Subtle 0.8dp breathing matching web app
    val breathOffsetDp = (sin(breathPhase.toDouble()).toFloat() * 0.8f)

    val stageModifier = if (isFullscreen) {
        modifier
            .fillMaxSize()
            .clipToBounds()
            .background(Brush.verticalGradient(listOf(Nord1, Nord0)))
    } else if (isLandscape) {
        modifier
            .fillMaxSize()
            .padding(8.dp)
            .clip(RoundedCornerShape(16.dp))
            .clipToBounds()
            .background(Brush.verticalGradient(listOf(Nord1, Nord0)))
            .border(
                width = if (isSpeaking || isThinking) 2.dp else 1.dp,
                color = when {
                    isSpeaking -> Nord8.copy(alpha = pulseAlpha)
                    isThinking -> Nord14.copy(alpha = pulseAlpha)
                    else -> Nord3
                },
                shape = RoundedCornerShape(16.dp)
            )
    } else {
        modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 6.dp)
            .aspectRatio(16f / 9f)
            .clip(RoundedCornerShape(16.dp))
            .clipToBounds()
            .background(Brush.verticalGradient(listOf(Nord1, Nord0)))
            .border(
                width = if (isSpeaking || isThinking) 2.dp else 1.dp,
                color = when {
                    isSpeaking -> Nord8.copy(alpha = pulseAlpha)
                    isThinking -> Nord14.copy(alpha = pulseAlpha)
                    else -> Nord3
                },
                shape = RoundedCornerShape(16.dp)
            )
    }

    BoxWithConstraints(modifier = stageModifier) {
        val density = LocalDensity.current
        val containerW = constraints.maxWidth.toFloat().coerceAtLeast(1f)
        val containerH = constraints.maxHeight.toFloat().coerceAtLeast(1f)

        // 1. Background fills the ENTIRE container edge-to-edge (16:10, 16:9, 10:16) with zero borders
        if (bgUrl != null) {
            AsyncImage(
                model = bgUrl,
                imageLoader = imageLoader,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        }

        // 2. Avatar + Face Overlays keep exact 16:9 geometry and ALWAYS anchor to BottomCenter so legs never float:
        //    - In Landscape Fullscreen: fit height (never crop head or legs)
        //    - In Landscape Split: fit height so avatar fills the right card cleanly from top to bottom
        //    - In Portrait Fullscreen: 92% height bottom-anchored
        //    - In Portrait Split: exact 16:9 fit
        val targetAspect = 16f / 9f
        val containerAspect = containerW / containerH
        val stageW: Float
        val stageH: Float
        if (isLandscape) {
            stageH = containerH
            stageW = containerH * targetAspect
        } else if (isFullscreen) {
            stageH = containerH * 0.92f
            stageW = stageH * targetAspect
        } else {
            if (containerAspect > targetAspect) {
                stageW = containerW
                stageH = containerW / targetAspect
            } else {
                stageH = containerH
                stageW = containerH * targetAspect
            }
        }
        val stageWDp = with(density) { stageW.toDp() }
        val stageHDp = with(density) { stageH.toDp() }
        val breathPx = with(density) { breathOffsetDp.dp.toPx() }

        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .requiredSize(width = stageWDp, height = stageHDp)
        ) {

            // Foreground Avatar
            if (fgUrl != null) {
                AsyncImage(
                    model = fgUrl,
                    imageLoader = imageLoader,
                    contentDescription = companion?.name,
                    contentScale = ContentScale.FillBounds,
                    modifier = Modifier
                        .fillMaxSize()
                        .graphicsLayer { translationY = breathPx }
                )
            }

            // Pre-mounted Eye Blink Overlay (alpha toggle = 0ms instant, zero network lag)
            val eyes = companion?.features?.eyes
            if (eyes != null && companion != null) {
                val blinkUrl = apiClient.buildCompanionAssetUrl(serverUrl, companion.id, eyes.src)
                if (blinkUrl != null) {
                    AsyncImage(
                        model = blinkUrl,
                        imageLoader = imageLoader,
                        contentDescription = null,
                        contentScale = ContentScale.FillBounds,
                        modifier = Modifier
                            .offset {
                                IntOffset(
                                    (eyes.xPct * stageW).roundToInt(),
                                    (eyes.yPct * stageH + breathPx).roundToInt()
                                )
                            }
                            .size(
                                width = with(density) { (eyes.wPct * stageW).toDp() },
                                height = with(density) { (eyes.hPct * stageH).toDp() }
                            )
                            .alpha(if (isBlinking) 1f else 0f)
                    )
                }
            }

            // Pre-mounted Mouth Visemes 1..4 (alpha toggle = 0ms instant lip-sync!)
            val mouth = companion?.features?.mouth
            if (mouth != null && companion != null) {
                for (idx in 1..4) {
                    val visemeRel = mouth.visemes.getOrNull(idx) ?: continue
                    val visemeUrl = apiClient.buildCompanionAssetUrl(serverUrl, companion.id, visemeRel) ?: continue
                    AsyncImage(
                        model = visemeUrl,
                        imageLoader = imageLoader,
                        contentDescription = null,
                        contentScale = ContentScale.FillBounds,
                        modifier = Modifier
                            .offset {
                                IntOffset(
                                    (mouth.xPct * stageW).roundToInt(),
                                    (mouth.yPct * stageH + breathPx).roundToInt()
                                )
                            }
                            .size(
                                width = with(density) { (mouth.wPct * stageW).toDp() },
                                height = with(density) { (mouth.hPct * stageH).toDp() }
                            )
                            .alpha(if (activeViseme == idx) 1f else 0f)
                    )
                }
            }

            // Boss Cigarette Ember & Rising Smoke
            val cig = companion?.features?.cigarette
            if (companion?.id == "the_boss" && cig != null) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val tipX = cig.tipXPct * size.width
                    val tipY = cig.tipYPct * size.height + breathPx
                    val glow = 0.55f + 0.45f * sin(breathPhase * 2.0).toFloat()
                    drawCircle(
                        color = Color(0xFFFF5722).copy(alpha = 0.45f * glow),
                        radius = 12f,
                        center = Offset(tipX, tipY)
                    )
                    drawCircle(
                        color = Color(0xFFFFAB40).copy(alpha = 0.9f * glow),
                        radius = 5f,
                        center = Offset(tipX, tipY)
                    )
                    for (i in 0..3) {
                        val p = (smokePhase + i * 0.25f) % 1f
                        val sy = tipY - p * 95f
                        val sx = tipX + sin((p * 6f + i).toDouble()).toFloat() * 10f
                        drawCircle(
                            color = Color.White.copy(alpha = (1f - p) * 0.22f),
                            radius = 5f + p * 14f,
                            center = Offset(sx, sy)
                        )
                    }
                }
            }
        }

        // Voice Message Incoming / Thinking Signal Wave Overlay (1:1 like Web App)
        if (isThinking || isBufferingTts) {
            Row(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 12.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(Nord0.copy(alpha = 0.88f))
                    .border(1.5.dp, Nord8.copy(alpha = pulseAlpha), RoundedCornerShape(24.dp))
                    .padding(horizontal = 14.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(2.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.height(14.dp)
                ) {
                    listOf(0.5f, 1.0f, 0.7f, 0.9f, 0.6f).forEachIndexed { idx, mult ->
                        val hFrac = (0.3f + 0.7f * kotlin.math.abs(sin((breathPhase * 5 + idx).toDouble())).toFloat()) * mult
                        Box(
                            modifier = Modifier
                                .width(3.dp)
                                .height((14f * hFrac).dp)
                                .clip(RoundedCornerShape(2.dp))
                                .background(Nord8)
                        )
                    }
                }
                Text(
                    text = if (isBufferingTts) "VOICE MESSAGE INCOMING…" else "DENKT NACH…",
                    style = MaterialTheme.typography.labelSmall,
                    color = Nord8,
                    fontWeight = FontWeight.Bold
                )
            }
        }

        // Scene + Companion Pill with Live Equalizer Bars
        Row(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(10.dp)
                .clip(RoundedCornerShape(20.dp))
                .background(Nord0.copy(alpha = 0.84f))
                .border(1.dp, Nord3, RoundedCornerShape(20.dp))
                .clickable { onOpenScenePicker() }
                .padding(horizontal = 12.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (isSpeaking) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(2.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.height(14.dp)
                ) {
                    listOf(0.5f, 1.0f, 0.7f, 0.9f).forEachIndexed { idx, mult ->
                        val hFrac = (0.35f + 0.65f * kotlin.math.abs(sin((breathPhase * 4 + idx).toDouble())).toFloat()) * mult
                        Box(
                            modifier = Modifier
                                .width(3.dp)
                                .height((14f * hFrac).dp)
                                .clip(RoundedCornerShape(2.dp))
                                .background(Nord14)
                        )
                    }
                }
            } else {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(if (isThinking) Nord14 else Nord8)
                )
            }
            Text(
                text = "${companion?.name ?: "Lyra"} · ${sceneObj?.name ?: activeSceneKey}",
                style = MaterialTheme.typography.labelMedium,
                color = Nord6,
                fontWeight = FontWeight.SemiBold
            )
            Icon(
                imageVector = Icons.Default.KeyboardArrowDown,
                contentDescription = "Szene wechseln",
                tint = Nord8,
                modifier = Modifier.size(16.dp)
            )
        }

        if (isSpeaking) {
            IconButton(
                onClick = onStopSpeaking,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(8.dp)
                    .clip(CircleShape)
                    .background(Nord11.copy(alpha = 0.92f))
            ) {
                Icon(Icons.Default.Stop, contentDescription = "Stopp", tint = Nord6)
            }
        }
    }
}
