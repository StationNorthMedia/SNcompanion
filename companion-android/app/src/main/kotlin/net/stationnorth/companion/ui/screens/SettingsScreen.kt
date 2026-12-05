package net.stationnorth.companion.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.TextButton
import androidx.compose.ui.platform.LocalContext
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import net.stationnorth.companion.data.AuthUser
import net.stationnorth.companion.data.SnChannel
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
fun SettingsScreen(
    serverUrl: String,
    user: AuthUser?,
    isLoggingIn: Boolean,
    loginError: String?,
    initialApiKey: String,
    initialSelectedModel: String,
    initialPreferredName: String,
    initialUserBio: String,
    initialUseCloudTts: Boolean,
    initialAutoSpeak: Boolean,
    liveChannels: List<SnChannel> = emptyList(),
    activeLiveChannel: SnChannel? = null,
    isLivePlaying: Boolean = false,
    onPlayLiveChannel: (SnChannel) -> Unit = {},
    onStopLiveChannel: () -> Unit = {},
    onServerUrlChange: (String) -> Unit,
    onConnectServer: (String, String) -> Unit,
    onDisconnectServer: () -> Unit,
    onSave: (apiKey: String, selectedModel: String, preferredName: String, userBio: String, useCloudTts: Boolean, autoSpeak: Boolean) -> Unit
) {
    val context = LocalContext.current
    var apiKey by remember(initialApiKey) { mutableStateOf(initialApiKey) }
    var selectedModel by remember(initialSelectedModel) { mutableStateOf(initialSelectedModel) }
    var preferredName by remember(initialPreferredName) { mutableStateOf(initialPreferredName) }
    var userBio by remember(initialUserBio) { mutableStateOf(initialUserBio) }
    var useCloudTts by remember(initialUseCloudTts) { mutableStateOf(initialUseCloudTts) }
    var autoSpeak by remember(initialAutoSpeak) { mutableStateOf(initialAutoSpeak) }
    var savedFeedback by remember { mutableStateOf(false) }
    var showKeyHelpDialog by remember { mutableStateOf(false) }

    var username by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = Nord8,
        unfocusedBorderColor = Nord3,
        focusedTextColor = Nord6,
        unfocusedTextColor = Nord6,
        focusedContainerColor = BgChat,
        unfocusedContainerColor = BgChat
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgChat)
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "Setup & Server-Verbindung",
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
            color = Nord6
        )

        // Optional Self-Hosted Server Connect Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(Nord1)
                .border(1.dp, if (user != null) Nord8 else Nord3, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = if (user != null) "🔵 Verbunden mit Server" else "🟢 Standalone-Modus (Lokal)",
                color = if (user != null) Nord8 else Nord14,
                fontWeight = FontWeight.Bold
            )

            if (user != null) {
                Text(
                    text = "${user.username} (${user.role}) · $serverUrl",
                    color = Nord4,
                    style = MaterialTheme.typography.bodySmall
                )
                OutlinedButton(
                    onClick = onDisconnectServer,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Nord11),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Verbindung trennen (Zurück zu Standalone)", fontWeight = FontWeight.Bold)
                }
            } else {
                Text(
                    text = "Optional: Verbinde deine selbst gehostete Instanz (z. B. ai.station-north.net) für Cloud-TTS-Cache, Server-Tasks & Medien.",
                    color = Nord4,
                    style = MaterialTheme.typography.bodySmall
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    listOf(
                        "SN AI" to "https://ai.station-north.net",
                        "Emulator" to "http://10.0.2.2:3000",
                        "LAN" to "http://192.168.1.107:3000"
                    ).forEach { (label, url) ->
                        AssistChip(
                            onClick = { onServerUrlChange(url) },
                            label = { Text(label) },
                            colors = AssistChipDefaults.assistChipColors(
                                containerColor = if (serverUrl == url) Nord8.copy(alpha = 0.22f) else Nord2,
                                labelColor = if (serverUrl == url) Nord8 else Nord4
                            )
                        )
                    }
                }
                OutlinedTextField(
                    value = serverUrl,
                    onValueChange = onServerUrlChange,
                    label = { Text("Server-URL", color = Nord4) },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("Benutzername", color = Nord4) },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text("Passwort", color = Nord4) },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                if (!loginError.isNullOrBlank()) {
                    Text(loginError, color = Nord11, style = MaterialTheme.typography.bodySmall)
                }
                Button(
                    onClick = { onConnectServer(username, password) },
                    enabled = !isLoggingIn,
                    colors = ButtonDefaults.buttonColors(containerColor = Nord8, contentColor = Nord0),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (isLoggingIn) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), color = Nord0, strokeWidth = 2.dp)
                    } else {
                        Text("Mit Server verbinden", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // KI & Profil Settings Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(Nord1)
                .border(1.dp, Nord3, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("KI-Profil & Sprache (BYOK)", color = Nord8, fontWeight = FontWeight.Bold)
                TextButton(onClick = { showKeyHelpDialog = true }) {
                    Text("🔑 Woher bekomme ich einen Key?", color = Nord7, style = MaterialTheme.typography.labelSmall)
                }
            }
            OutlinedTextField(
                value = apiKey,
                onValueChange = { apiKey = it; savedFeedback = false },
                label = { Text("Gemini API-Key (aistudio.google.com)", color = Nord4) },
                visualTransformation = PasswordVisualTransformation(),
                singleLine = true,
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            Text("KI-Modell:", color = Nord7, style = MaterialTheme.typography.labelMedium)
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                listOf(
                    "gemini-3.5-flash-lite" to "3.5 Flash Lite",
                    "gemini-3.5-flash" to "3.5 Flash",
                    "gemini-flash-latest" to "Flash Latest"
                ).forEach { (modelId, label) ->
                    AssistChip(
                        onClick = { selectedModel = modelId; savedFeedback = false },
                        label = { Text(label) },
                        colors = AssistChipDefaults.assistChipColors(
                            containerColor = if (selectedModel == modelId) Nord8.copy(alpha = 0.22f) else Nord2,
                            labelColor = if (selectedModel == modelId) Nord8 else Nord4
                        )
                    )
                }
            }
            OutlinedTextField(
                value = preferredName,
                onValueChange = { preferredName = it; savedFeedback = false },
                label = { Text("Bevorzugter Name", color = Nord4) },
                singleLine = true,
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = userBio,
                onValueChange = { userBio = it; savedFeedback = false },
                label = { Text("Über dich (Kontext)", color = Nord4) },
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Cloud TTS (/api/tts bei Server-Connect)", color = Nord6, fontWeight = FontWeight.SemiBold)
                    Text("Im Standalone-Modus automatisch natives Android TTS", color = Nord7, style = MaterialTheme.typography.labelSmall)
                }
                Switch(
                    checked = useCloudTts,
                    onCheckedChange = { useCloudTts = it; savedFeedback = false },
                    colors = SwitchDefaults.colors(checkedThumbColor = Nord0, checkedTrackColor = Nord8)
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Antworten automatisch vorlesen", color = Nord6, fontWeight = FontWeight.SemiBold)
                    Text("Inkl. Radio/TV Ducking", color = Nord7, style = MaterialTheme.typography.labelSmall)
                }
                Switch(
                    checked = autoSpeak,
                    onCheckedChange = { autoSpeak = it; savedFeedback = false },
                    colors = SwitchDefaults.colors(checkedThumbColor = Nord0, checkedTrackColor = Nord8)
                )
            }

            Button(
                onClick = {
                    onSave(apiKey, selectedModel, preferredName, userBio, useCloudTts, autoSpeak)
                    savedFeedback = true
                },
                colors = ButtonDefaults.buttonColors(containerColor = Nord8, contentColor = Nord0),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Speichern", fontWeight = FontWeight.Bold)
            }

            if (savedFeedback) {
                Text("✓ Gespeichert", color = Nord14, style = MaterialTheme.typography.labelMedium)
            }
        }

        // Optional Live-Streams Card (Moved out of main FetchPlayer flow into Settings)
        if (liveChannels.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Nord1)
                    .border(1.dp, Nord3, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("🔴 Station North Live-Streams (Optional)", color = Nord8, fontWeight = FontWeight.Bold)
                Text(
                    text = "Standard für Radio & TV ist der integrierte SN FetchPlayer. Hier kannst du optional auf die reinen Live-Feeds umschalten:",
                    color = Nord4,
                    style = MaterialTheme.typography.bodySmall
                )
                liveChannels.forEach { ch ->
                    val isActive = activeLiveChannel?.id == ch.id && isLivePlaying
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (isActive) Nord2 else BgChat)
                            .border(1.dp, if (isActive) Nord8 else Nord3, RoundedCornerShape(10.dp))
                            .clickable { if (isActive) onStopLiveChannel() else onPlayLiveChannel(ch) }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(ch.name, color = if (isActive) Nord8 else Nord6, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                        Text(
                            text = if (isActive) "⏹ Stopp" else "▶ Start",
                            color = if (isActive) Nord11 else Nord14,
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }

    if (showKeyHelpDialog) {
        AlertDialog(
            onDismissRequest = { showKeyHelpDialog = false },
            containerColor = Nord1,
            titleContentColor = Nord8,
            textContentColor = Nord6,
            title = { Text("🔑 Gemini API-Key kostenlos holen") },
            text = {
                Text(
                    "1. Öffne aistudio.google.com/apikey und melde dich mit deinem Google-Konto an.\n\n" +
                    "2. Tippe auf „Create API key“ (Kostenloses Free-Tier-Kontingent reicht für Alltag & Tests).\n\n" +
                    "3. Kopiere den Key (beginnt mit AIza...) und füge ihn hier im Feld „Gemini API-Key“ ein — fertig!"
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showKeyHelpDialog = false
                        runCatching {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://aistudio.google.com/apikey")))
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Nord8, contentColor = Nord0)
                ) {
                    Text("AI Studio öffnen", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showKeyHelpDialog = false }) {
                    Text("Schließen", color = Nord4)
                }
            }
        )
    }
}
