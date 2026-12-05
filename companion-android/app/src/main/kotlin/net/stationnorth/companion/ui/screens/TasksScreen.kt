package net.stationnorth.companion.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import net.stationnorth.companion.data.TaskItem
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
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private data class TaskQuickTemplate(
    val label: String,
    val title: String,
    val mode: String,
    val minutes: Int,
    val repeat: String,
    val sceneKey: String,
    val prompt: String,
    val checklist: List<String> = emptyList()
)

private val quickTemplates = listOf(
    TaskQuickTemplate("☕ Kaffeepause", "Kaffeepause", "timer", 15, "once", "persona_barista", "Erinnere mich an eine kurze Kaffeepause."),
    TaskQuickTemplate("🌤 Morgen-Briefing", "Morgen-Briefing", "datetime", 10, "daily", "persona_casual", "Gib mir ein kurzes Morgen-Briefing mit einem guten Spruch."),
    TaskQuickTemplate("🛒 Einkaufsliste", "Einkaufsliste", "none", 10, "once", "persona_shopping", "", listOf("Kaffee", "Milch", "Obst")),
    TaskQuickTemplate("🔧 Auto-Check", "Auto-Check", "timer", 30, "once", "persona_mechanic", "Kurzer Check für Ölstand und Reifendruck.", listOf("Ölstand prüfen", "Reifendruck"))
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TasksScreen(
    tasks: List<TaskItem>,
    onCreateTask: (
        title: String,
        minutes: Int,
        scheduleMode: String,
        dueDate: String,
        timeOfDay: String,
        repeat: String,
        checklist: List<String>,
        prompt: String
    ) -> Unit,
    onToggleTask: (String) -> Unit,
    onToggleChecklistItem: (String, Int) -> Unit,
    onDeleteTask: (String) -> Unit
) {
    var showTaskDialog by remember { mutableStateOf(false) }

    var title by remember { mutableStateOf("") }
    var scheduleMode by remember { mutableStateOf("timer") }
    var minutesText by remember { mutableStateOf("10") }
    var dueDate by remember {
        mutableStateOf(SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()))
    }
    var timeOfDay by remember { mutableStateOf("08:00") }
    var repeat by remember { mutableStateOf("once") }
    var newChecklistItem by remember { mutableStateOf("") }
    val draftChecklist = remember { mutableStateListOf<String>() }
    var prompt by remember { mutableStateOf("") }
    var selectedOutfit by remember { mutableStateOf("persona_casual") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgChat)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Aufgaben & KI-Jobs",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = Nord6
            )
            Button(
                onClick = { showTaskDialog = true },
                colors = ButtonDefaults.buttonColors(containerColor = Nord8, contentColor = Nord0),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp)
            ) {
                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Text(" Neu", fontWeight = FontWeight.Bold)
            }
        }

        // Klickbare Schnell-Vorlagen (1-Tap um den Multi-Builder vorzufüllen!)
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(quickTemplates) { tpl ->
                AssistChip(
                    onClick = {
                        title = tpl.title
                        scheduleMode = tpl.mode
                        minutesText = tpl.minutes.toString()
                        repeat = tpl.repeat
                        selectedOutfit = tpl.sceneKey
                        prompt = tpl.prompt
                        draftChecklist.clear()
                        draftChecklist.addAll(tpl.checklist)
                        showTaskDialog = true
                    },
                    label = { Text(tpl.label) },
                    colors = AssistChipDefaults.assistChipColors(containerColor = Nord1, labelColor = Nord8)
                )
            }
        }

        LazyColumn(
            contentPadding = PaddingValues(bottom = 16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.weight(1f)
        ) {
            if (tasks.isEmpty()) {
                item {
                    Text(
                        text = "Noch keine Aufgaben — tippe oben auf „+ Neu“ oder eine Schnell-Vorlage.",
                        color = Nord4,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(16.dp)
                    )
                }
            }
            items(tasks, key = { it.id }) { task ->
                val timeStr = task.targetTime?.let {
                    SimpleDateFormat("dd.MM · HH:mm", Locale.GERMANY).format(Date(it))
                } ?: "Checkliste"

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(Nord1)
                        .border(1.dp, if (task.done) Nord3 else Nord8.copy(alpha = 0.4f), RoundedCornerShape(14.dp))
                        .padding(horizontal = 8.dp, vertical = 10.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(
                            checked = task.done,
                            onCheckedChange = { onToggleTask(task.id) },
                            colors = CheckboxDefaults.colors(checkedColor = Nord14, uncheckedColor = Nord4)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = task.title,
                                color = if (task.done) Nord4 else Nord6,
                                fontWeight = FontWeight.SemiBold,
                                textDecoration = if (task.done) TextDecoration.LineThrough else TextDecoration.None
                            )
                            Text(
                                text = "${task.type} · $timeStr" + if (task.repeat != "once" && task.repeat.isNotBlank()) " (${task.repeat})" else "",
                                color = Nord7,
                                style = MaterialTheme.typography.labelSmall
                            )
                        }
                        IconButton(onClick = { onDeleteTask(task.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Löschen", tint = Nord11)
                        }
                    }

                    if (task.checklist.isNotEmpty()) {
                        task.checklist.forEachIndexed { idx, item ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onToggleChecklistItem(task.id, idx) }
                                    .padding(start = 28.dp, top = 2.dp, bottom = 2.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Checkbox(
                                    checked = item.done,
                                    onCheckedChange = { onToggleChecklistItem(task.id, idx) },
                                    colors = CheckboxDefaults.colors(checkedColor = Nord8, uncheckedColor = Nord4)
                                )
                                Text(
                                    text = item.text,
                                    color = if (item.done) Nord4 else Nord6,
                                    style = MaterialTheme.typography.bodySmall,
                                    textDecoration = if (item.done) TextDecoration.LineThrough else TextDecoration.None
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // 1:1 Multi-Fenster Task Builder Dialog (wie taskModal in index.html)
    if (showTaskDialog) {
        val fieldColors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = Nord8,
            unfocusedBorderColor = Nord3,
            focusedTextColor = Nord6,
            unfocusedTextColor = Nord6,
            focusedContainerColor = BgChat,
            unfocusedContainerColor = BgChat
        )

        Dialog(
            onDismissRequest = { showTaskDialog = false },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                shape = RoundedCornerShape(20.dp),
                color = Nord1
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "⚡ Neue Aufgabe / Liste / KI-Job",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Nord8
                        )
                        IconButton(onClick = { showTaskDialog = false }) {
                            Icon(Icons.Default.Close, contentDescription = "Schließen", tint = Nord4)
                        }
                    }

                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it },
                        label = { Text("Titel der Aufgabe oder Liste", color = Nord4) },
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text("⏰ Wann soll ausgelöst werden?", color = Nord7, style = MaterialTheme.typography.labelLarge)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("timer" to "⏱️ In X Minuten", "datetime" to "📅 Datum & Uhrzeit", "none" to "📝 Ohne Timer (Liste)").forEach { (mode, label) ->
                            AssistChip(
                                onClick = { scheduleMode = mode },
                                label = { Text(label) },
                                colors = AssistChipDefaults.assistChipColors(
                                    containerColor = if (scheduleMode == mode) Nord8.copy(alpha = 0.22f) else Nord2,
                                    labelColor = if (scheduleMode == mode) Nord8 else Nord4
                                )
                            )
                        }
                    }

                    when (scheduleMode) {
                        "timer" -> {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf(5 to "5 Min", 10 to "10 Min", 15 to "15 Min", 30 to "30 Min", 60 to "1 Std").forEach { (mins, lbl) ->
                                    AssistChip(
                                        onClick = { minutesText = mins.toString() },
                                        label = { Text(lbl) },
                                        colors = AssistChipDefaults.assistChipColors(
                                            containerColor = if (minutesText == mins.toString()) Nord8.copy(alpha = 0.22f) else Nord2,
                                            labelColor = if (minutesText == mins.toString()) Nord8 else Nord4
                                        )
                                    )
                                }
                            }
                            OutlinedTextField(
                                value = minutesText,
                                onValueChange = { minutesText = it.filter { ch -> ch.isDigit() } },
                                label = { Text("Minuten (benutzerdefiniert)", color = Nord4) },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                        "datetime" -> {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = dueDate,
                                    onValueChange = { dueDate = it },
                                    label = { Text("Datum (YYYY-MM-DD)", color = Nord4) },
                                    singleLine = true,
                                    colors = fieldColors,
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = timeOfDay,
                                    onValueChange = { timeOfDay = it },
                                    label = { Text("Uhrzeit (HH:MM)", color = Nord4) },
                                    singleLine = true,
                                    colors = fieldColors,
                                    modifier = Modifier.weight(0.75f)
                                )
                            }
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf("once" to "Einmalig", "daily" to "Täglich", "weekdays" to "Mo–Fr", "weekly" to "Wöchentlich").forEach { (r, lbl) ->
                                    AssistChip(
                                        onClick = { repeat = r },
                                        label = { Text(lbl) },
                                        colors = AssistChipDefaults.assistChipColors(
                                            containerColor = if (repeat == r) Nord8.copy(alpha = 0.22f) else Nord2,
                                            labelColor = if (repeat == r) Nord8 else Nord4
                                        )
                                    )
                                }
                            }
                        }
                    }

                    Text("☑️ Checkliste / Unterpunkte (Optional):", color = Nord7, style = MaterialTheme.typography.labelLarge)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = newChecklistItem,
                            onValueChange = { newChecklistItem = it },
                            label = { Text("Punkt eingeben & + tippen", color = Nord4) },
                            singleLine = true,
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(
                            onClick = {
                                val clean = newChecklistItem.trim()
                                if (clean.isNotEmpty()) {
                                    draftChecklist.add(clean)
                                    newChecklistItem = ""
                                }
                            }
                        ) {
                            Icon(Icons.Default.Add, contentDescription = "Hinzufügen", tint = Nord8)
                        }
                    }
                    if (draftChecklist.isNotEmpty()) {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            draftChecklist.forEachIndexed { idx, item ->
                                AssistChip(
                                    onClick = { draftChecklist.removeAt(idx) },
                                    label = { Text("$item ✕") },
                                    colors = AssistChipDefaults.assistChipColors(containerColor = Nord2, labelColor = Nord6)
                                )
                            }
                        }
                    }

                    Text("🧠 KI-Auftrag bei Fälligkeit (Optional):", color = Nord7, style = MaterialTheme.typography.labelLarge)
                    OutlinedTextField(
                        value = prompt,
                        onValueChange = { prompt = it },
                        label = { Text("z. B. Gib mir ein kurzes Morgen-Briefing…", color = Nord4) },
                        minLines = 2,
                        maxLines = 4,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text("🎭 Passendes Outfit für Companion:", color = Nord7, style = MaterialTheme.typography.labelLarge)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(
                            "persona_casual" to "🌅 Alltag",
                            "persona_chef" to "🍳 Küche",
                            "persona_mechanic" to "🔧 Werkstatt",
                            "persona_developer" to "💻 Coding",
                            "persona_dj" to "🎧 Musik",
                            "persona_shopping" to "🛍️ Einkauf"
                        ).forEach { (sceneKey, label) ->
                            AssistChip(
                                onClick = { selectedOutfit = sceneKey },
                                label = { Text(label) },
                                colors = AssistChipDefaults.assistChipColors(
                                    containerColor = if (selectedOutfit == sceneKey) Nord8.copy(alpha = 0.22f) else Nord2,
                                    labelColor = if (selectedOutfit == sceneKey) Nord8 else Nord4
                                )
                            )
                        }
                    }

                    Button(
                        onClick = {
                            if (title.isNotBlank()) {
                                val mins = minutesText.toIntOrNull() ?: 10
                                onCreateTask(
                                    title,
                                    mins,
                                    scheduleMode,
                                    dueDate,
                                    timeOfDay,
                                    repeat,
                                    draftChecklist.toList(),
                                    prompt
                                )
                                title = ""
                                prompt = ""
                                draftChecklist.clear()
                                showTaskDialog = false
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Nord8, contentColor = Nord0),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Aufgabe speichern ✓", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
