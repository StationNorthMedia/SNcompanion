package net.stationnorth.companion.media

import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

object SnInnerTubeExtractor {
    private const val VISITOR_ID_ENDPOINT = "https://www.youtube.com/youtubei/v1/visitor_id"
    private const val PLAYER_ENDPOINT = "https://www.youtube.com/youtubei/v1/player"
    private const val UA_ANDROID = "com.google.android.youtube/21.02.35 (Linux; U; Android 11) gzip"
    private const val UA_VR = "com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip"
    private const val UA_TV = "Mozilla/5.0 (SmartTV; Cobalt/24.lts.4-G) gzip"
    private const val UA_ANDROID_TV = "com.google.android.youtube.tv/21.02.35 (Linux; U; Android 11) gzip"

    private val JSON_MEDIA = "application/json; charset=utf-8".toMediaType()

    @Volatile
    private var cachedVisitorData: String? = null

    private val client: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(12, TimeUnit.SECONDS)
            .readTimeout(12, TimeUnit.SECONDS)
            .build()
    }

    private data class ClientConfig(
        val clientName: String,
        val clientVersion: String,
        val userAgent: String
    )

    private val cascade = listOf(
        ClientConfig("ANDROID", "21.02.35", UA_ANDROID),
        ClientConfig("ANDROID_VR", "1.65.10", UA_VR),
        ClientConfig("TVHTML5", "7.20260920.00.00", UA_TV),
        ClientConfig("TVHTML5_SIMPLY", "7.20260920.00.00", UA_TV),
        ClientConfig("ANDROID_TV", "21.02.35", UA_ANDROID_TV)
    )

    private suspend fun getVisitorData(): String? = withContext(Dispatchers.IO) {
        cachedVisitorData?.let { return@withContext it }
        runCatching {
            val payload = JSONObject().put(
                "context",
                JSONObject().put(
                    "client",
                    JSONObject()
                        .put("clientName", "ANDROID")
                        .put("clientVersion", "21.02.35")
                )
            ).toString().toRequestBody(JSON_MEDIA)

            val req = Request.Builder()
                .url(VISITOR_ID_ENDPOINT)
                .post(payload)
                .header("User-Agent", UA_ANDROID)
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use null
                val raw = res.body?.string().orEmpty()
                val root = JSONObject(raw)
                val vd = root.optJSONObject("responseContext")?.opt("visitorData")
                val str = when (vd) {
                    is JSONObject -> vd.optString("visitorData")
                    is String -> vd
                    else -> ""
                }
                if (str.isNotBlank()) {
                    cachedVisitorData = str
                    str
                } else null
            }
        }.getOrNull()
    }

    suspend fun extractStreamUrl(youtubeId: String, isAudioOnly: Boolean): String? =
        withContext(Dispatchers.IO) {
            val visitorData = getVisitorData()
            Log.i("SN_APP", "SnInnerTube extracting [$youtubeId] (audioOnly=$isAudioOnly)")
            for (cfg in cascade) {
                val url = queryPlayer(youtubeId, cfg, visitorData, isAudioOnly)
                if (!url.isNullOrBlank()) {
                    Log.i("SN_APP", "SnInnerTube resolved [$youtubeId] via ${cfg.clientName}")
                    return@withContext url
                }
            }
            Log.w("SN_APP", "SnInnerTube failed all clients for [$youtubeId]")
            null
        }

    private fun queryPlayer(
        youtubeId: String,
        cfg: ClientConfig,
        visitorData: String?,
        isAudioOnly: Boolean
    ): String? {
        return runCatching {
            val clientObj = JSONObject()
                .put("clientName", cfg.clientName)
                .put("clientVersion", cfg.clientVersion)
                .put("hl", "en")
                .put("gl", "US")

            when (cfg.clientName) {
                "ANDROID" -> clientObj.put("androidSdkVersion", 30).put("osName", "Android").put("osVersion", "11")
                "ANDROID_VR" -> clientObj.put("deviceMake", "Oculus").put("deviceModel", "Quest 3").put("androidSdkVersion", 32)
                "TVHTML5", "TVHTML5_SIMPLY" -> clientObj.put("deviceMake", "Cobalt").put("deviceModel", "SmartTV")
                "ANDROID_TV" -> clientObj.put("androidSdkVersion", 30).put("osName", "Android")
            }
            if (!visitorData.isNullOrBlank()) clientObj.put("visitorData", visitorData)

            val payload = JSONObject()
                .put("videoId", youtubeId)
                .put("context", JSONObject().put("client", clientObj))
                .toString()
                .toRequestBody(JSON_MEDIA)

            val builder = Request.Builder()
                .url(PLAYER_ENDPOINT)
                .post(payload)
                .header("User-Agent", cfg.userAgent)
                .header("Origin", "https://www.youtube.com")
            if (!visitorData.isNullOrBlank()) builder.header("X-Goog-Visitor-Id", visitorData)

            client.newCall(builder.build()).execute().use { res ->
                if (!res.isSuccessful) return@use null
                val root = JSONObject(res.body?.string().orEmpty())
                val status = root.optJSONObject("playabilityStatus")?.optString("status")
                if (status != "OK") return@use null

                val streaming = root.optJSONObject("streamingData") ?: return@use null
                val formats = streaming.optJSONArray("formats")
                val adaptive = streaming.optJSONArray("adaptiveFormats")

                if (isAudioOnly && adaptive != null) {
                    for (i in 0 until adaptive.length()) {
                        val fmt = adaptive.optJSONObject(i) ?: continue
                        val mime = fmt.optString("mimeType")
                        val u = fmt.optString("url")
                        if (u.isNotBlank() && mime.startsWith("audio/")) return@use u
                    }
                }

                if (formats != null) {
                    for (i in 0 until formats.length()) {
                        val fmt = formats.optJSONObject(i) ?: continue
                        val u = fmt.optString("url")
                        val q = fmt.optString("qualityLabel")
                        if (u.isNotBlank() && (fmt.optInt("itag") == 22 || q.contains("720"))) return@use u
                    }
                    for (i in 0 until formats.length()) {
                        val fmt = formats.optJSONObject(i) ?: continue
                        val u = fmt.optString("url")
                        if (u.isNotBlank()) return@use u
                    }
                }

                streaming.optString("hlsManifestUrl").takeIf { it.isNotBlank() }
            }
        }.getOrNull()
    }
}
