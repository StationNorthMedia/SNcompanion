package net.stationnorth.companion.data

import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.concurrent.TimeUnit

class DirectGeminiClient {
    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    suspend fun chat(
        apiKey: String,
        model: String = "gemini-3.5-flash-lite",
        prompt: String,
        companion: CompanionModel?,
        history: List<ChatMessage>,
        preferredName: String,
        userBio: String
    ): Result<ChatReply> = withContext(Dispatchers.IO) {
        runCatching {
            val cleanKey = apiKey.trim()
            if (cleanKey.isBlank()) {
                throw IllegalStateException("Kein Gemini API-Key hinterlegt. Bitte im Setup-Tab unter „Gemini API-Key (BYOK)“ eintragen.")
            }

            val compId = companion?.id ?: "lyra"
            val defaultScene = companion?.defaultScene ?: "persona_casual"
            val persona = StandaloneDefaults.personaPromptFor(compId)
            val userCtx = buildString {
                if (preferredName.isNotBlank()) append("\nDer Nutzer heißt $preferredName.")
                if (userBio.isNotBlank()) append("\nÜber den Nutzer: $userBio")
            }

            val sysInstruction = """
                $persona$userCtx
                Halte deine Antworten fundiert, aber für Sprachausgabe flüssig und gut hörbar.
                Am Ende deiner Antwort MUSS in einer neuen Zeile genau ein Szenen-Tag stehen, z. B.:
                [SCENE:$defaultScene]
                Weitere optionale Spezial-Tags: [SCENE:persona_dj], [SCENE:persona_developer], [SCENE:persona_chef], [SCENE:persona_mechanic].
                Falls der Nutzer eindeutig Radio/TV/Musik starten, pausieren, fortsetzen, skippen oder stoppen möchte (auch bei leicht fehlerhafter Spracherkennung wie "Fehler TV ab"), hänge zusätzlich genau ein Tag an:
                [SN_MEDIA:TV], [SN_MEDIA:RADIO], [SN_MEDIA:ON_AIR], [SN_MEDIA:PLAY], [SN_MEDIA:PAUSE], [SN_MEDIA:NEXT], [SN_MEDIA:PREV] oder [SN_MEDIA:STOP].
            """.trimIndent()

            val contents = JSONArray()
            history.takeLast(10).forEach { msg ->
                contents.put(JSONObject().apply {
                    put("role", if (msg.isUser) "user" else "model")
                    put("parts", JSONArray().put(JSONObject().put("text", msg.text)))
                })
            }
            contents.put(JSONObject().apply {
                put("role", "user")
                put("parts", JSONArray().put(JSONObject().put("text", prompt)))
            })

            val bodyJson = JSONObject().apply {
                put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put("text", sysInstruction))))
                put("contents", contents)
            }.toString().toRequestBody(jsonMedia)

            val safeModel = model.ifBlank { "gemini-3.5-flash-lite" }
            val url = "https://generativelanguage.googleapis.com/v1beta/models/$safeModel:generateContent?key=$cleanKey"
            val req = Request.Builder().url(url).post(bodyJson).build()

            client.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val json = runCatching { JSONObject(raw) }.getOrNull() ?: JSONObject()
                if (!res.isSuccessful) {
                    val errMsg = json.optJSONObject("error")?.optString("message")
                        ?: "Gemini API Fehler (${res.code})"
                    throw IllegalStateException(errMsg)
                }
                val text = json.optJSONArray("candidates")
                    ?.optJSONObject(0)
                    ?.optJSONObject("content")
                    ?.optJSONArray("parts")
                    ?.optJSONObject(0)
                    ?.optString("text")
                    .orEmpty()
                    .trim()

                val sceneRegex = Regex("\\[SCENE:([a-zA-Z0-9_]+)]")
                val mediaRegex = Regex("\\[SN_MEDIA:([A-Z_]+)]")
                val match = sceneRegex.find(text)
                val mediaMatch = mediaRegex.find(text)
                val parsedScene = match?.groupValues?.getOrNull(1) ?: defaultScene
                val parsedMedia = mediaMatch?.groupValues?.getOrNull(1).orEmpty()
                val cleanReply = text.replace(sceneRegex, "").replace(mediaRegex, "").trim()

                ChatReply(
                    reply = cleanReply.ifBlank { text },
                    spoken = cleanReply.ifBlank { text },
                    scene = parsedScene,
                    mediaAction = parsedMedia
                )
            }
        }
    }

    suspend fun synthesizeSpeech(
        apiKey: String,
        text: String,
        companionId: String,
        voiceOverride: String? = null
    ): Result<ByteArray> = withContext(Dispatchers.IO) {
        runCatching {
            val cleanKey = apiKey.trim()
            if (cleanKey.isBlank()) error("No API Key")

            val voiceName = when {
                !voiceOverride.isNullOrBlank() && voiceOverride != "default" -> voiceOverride
                companionId == "the_boss" -> "Charon"
                companionId == "the_queen" -> "Kore"
                else -> "Aoede"
            }

            val payload = JSONObject().apply {
                put("contents", JSONArray().put(JSONObject().put("parts", JSONArray().put(JSONObject().put("text", text.take(2000))))))
                put("generationConfig", JSONObject().apply {
                    put("responseModalities", JSONArray().put("AUDIO"))
                    put("speechConfig", JSONObject().put("voiceConfig", JSONObject().put("prebuiltVoiceConfig", JSONObject().put("voiceName", voiceName))))
                })
            }.toString().toRequestBody(jsonMedia)

            val url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=$cleanKey"
            val req = Request.Builder().url(url).post(payload).build()

            client.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                if (!res.isSuccessful) error("Gemini TTS HTTP ${res.code}")
                val data = JSONObject(raw)
                val b64 = data.optJSONArray("candidates")
                    ?.optJSONObject(0)
                    ?.optJSONObject("content")
                    ?.optJSONArray("parts")
                    ?.optJSONObject(0)
                    ?.optJSONObject("inlineData")
                    ?.optString("data")
                    .orEmpty()
                if (b64.isBlank()) error("Empty TTS inlineData")
                val rawBuf = Base64.decode(b64, Base64.DEFAULT)
                if (rawBuf.size >= 4 && rawBuf[0] == 'R'.code.toByte() && rawBuf[1] == 'I'.code.toByte()) {
                    rawBuf
                } else {
                    pcmToWav(rawBuf, sampleRate = 24000, channels = 1, bitsPerSample = 16)
                }
            }
        }
    }

    private fun pcmToWav(pcm: ByteArray, sampleRate: Int, channels: Int, bitsPerSample: Int): ByteArray {
        val byteRate = sampleRate * channels * bitsPerSample / 8
        val blockAlign = channels * bitsPerSample / 8
        val dataSize = pcm.size
        val out = ByteArrayOutputStream(44 + dataSize)
        fun writeAscii(s: String) = out.write(s.toByteArray(Charsets.US_ASCII))
        fun writeIntLE(v: Int) {
            out.write(v and 0xFF)
            out.write((v shr 8) and 0xFF)
            out.write((v shr 16) and 0xFF)
            out.write((v shr 24) and 0xFF)
        }
        fun writeShortLE(v: Int) {
            out.write(v and 0xFF)
            out.write((v shr 8) and 0xFF)
        }
        writeAscii("RIFF")
        writeIntLE(36 + dataSize)
        writeAscii("WAVE")
        writeAscii("fmt ")
        writeIntLE(16)
        writeShortLE(1)
        writeShortLE(channels)
        writeIntLE(sampleRate)
        writeIntLE(byteRate)
        writeShortLE(blockAlign)
        writeShortLE(bitsPerSample)
        writeAscii("data")
        writeIntLE(dataSize)
        out.write(pcm)
        return out.toByteArray()
    }
}
