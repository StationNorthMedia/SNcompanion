package net.stationnorth.companion.data

data class AuthUser(
    val id: String,
    val username: String,
    val role: String,
    val requireByok: Boolean = false
)

data class CompanionScene(
    val key: String,
    val name: String,
    val img: String?,
    val bg: String?
)

data class EyeFeature(
    val src: String,
    val xPct: Float,
    val yPct: Float,
    val wPct: Float,
    val hPct: Float
)

data class MouthFeature(
    val xPct: Float,
    val yPct: Float,
    val wPct: Float,
    val hPct: Float,
    val visemes: List<String?>
)

data class CigaretteFeature(
    val tipXPct: Float,
    val tipYPct: Float
)

data class CompanionFeatures(
    val eyes: EyeFeature? = null,
    val mouth: MouthFeature? = null,
    val cigarette: CigaretteFeature? = null
)

data class CompanionModel(
    val id: String,
    val name: String,
    val description: String,
    val defaultScene: String,
    val avatarPath: String?,
    val backgroundPath: String?,
    val previewPath: String?,
    val voiceGender: String = "female",
    val voicePitch: Float = 1.0f,
    val voiceRate: Float = 1.0f,
    val features: CompanionFeatures = CompanionFeatures(),
    val scenes: Map<String, CompanionScene> = emptyMap(),
    val scenarioChats: Map<String, List<String>> = emptyMap()
)

data class ChatMessage(
    val id: String,
    val isUser: Boolean,
    val text: String,
    val sceneKey: String? = null,
    val timestamp: Long = System.currentTimeMillis()
)

data class PlayActionItem(
    val id: String,
    val name: String,
    val type: String,
    val url: String
)

data class ChatReply(
    val reply: String,
    val spoken: String,
    val scene: String,
    val playAction: List<PlayActionItem> = emptyList(),
    val mediaAction: String = ""
)

data class ChecklistItem(
    val text: String,
    val done: Boolean
)

data class TaskItem(
    val id: String,
    val title: String,
    val type: String,
    val scheduleMode: String,
    val repeat: String,
    val dueDate: String,
    val timeOfDay: String,
    val prompt: String,
    val checklist: List<ChecklistItem> = emptyList(),
    val sceneKey: String,
    val targetTime: Long?,
    val done: Boolean
)

data class SnChannel(
    val id: String,
    val name: String,
    val type: String,
    val url: String,
    val logo: String? = null,
    val description: String = ""
)
