package net.stationnorth.companion.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder
import java.security.SecureRandom
import java.security.cert.X509Certificate
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager

class SnApiClient(private val appContext: Context? = null) {
    private val cookieStore = ConcurrentHashMap<String, MutableList<Cookie>>()

    private val cookieJar = object : CookieJar {
        override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
            val host = url.host
            val list = cookieStore.getOrPut(host) { mutableListOf() }
            synchronized(list) {
                for (cookie in cookies) {
                    list.removeAll { it.name == cookie.name }
                    list.add(cookie)
                }
            }
        }

        override fun loadForRequest(url: HttpUrl): List<Cookie> {
            val list = cookieStore[url.host] ?: return emptyList()
            val now = System.currentTimeMillis()
            synchronized(list) {
                list.removeAll { it.expiresAt < now }
                return list.toList()
            }
        }
    }

    private val standardClient: OkHttpClient = OkHttpClient.Builder()
        .cookieJar(cookieJar)
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .build()

    private val lanInsecureClient: OkHttpClient by lazy {
        val trustAll = object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
        }
        val sslContext = SSLContext.getInstance("TLS").apply {
            init(null, arrayOf<TrustManager>(trustAll), SecureRandom())
        }
        OkHttpClient.Builder()
            .cookieJar(cookieJar)
            .sslSocketFactory(sslContext.socketFactory, trustAll)
            .hostnameVerifier { _, _ -> true }
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(45, TimeUnit.SECONDS)
            .build()
    }

    fun clientFor(baseUrl: String): OkHttpClient {
        val lower = baseUrl.lowercase()
        val isLocal = lower.contains("localhost") ||
            lower.contains("10.0.2.2") ||
            lower.contains("192.168.") ||
            lower.contains("100.") ||
            lower.contains("127.0.0.1")
        return if (isLocal) lanInsecureClient else standardClient
    }

    private fun cleanBase(baseUrl: String): String = baseUrl.trim().trimEnd('/')

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    suspend fun login(baseUrl: String, username: String, password: String): Result<AuthUser> =
        withContext(Dispatchers.IO) {
            runCatching {
                val base = cleanBase(baseUrl)
                val body = JSONObject().apply {
                    put("username", username.trim())
                    put("password", password)
                }.toString().toRequestBody(jsonMedia)

                val req = Request.Builder()
                    .url("$base/api/auth/login")
                    .post(body)
                    .build()

                clientFor(base).newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    val json = runCatching { JSONObject(raw) }.getOrNull() ?: JSONObject()
                    if (!res.isSuccessful) {
                        throw IllegalStateException(json.optString("error", "Login fehlgeschlagen (${res.code})"))
                    }
                    val u = json.optJSONObject("user")
                        ?: throw IllegalStateException("Ungültige Server-Antwort")
                    AuthUser(
                        id = u.optString("id"),
                        username = u.optString("username", username),
                        role = u.optString("role", "guest"),
                        requireByok = u.optBoolean("require_byok", false)
                    )
                }
            }
        }

    suspend fun logout(baseUrl: String) = withContext(Dispatchers.IO) {
        runCatching {
            val base = cleanBase(baseUrl)
            val req = Request.Builder()
                .url("$base/api/auth/logout")
                .post("{}".toRequestBody(jsonMedia))
                .build()
            clientFor(base).newCall(req).execute().close()
            cookieStore.clear()
        }
    }

    suspend fun fetchCompanions(baseUrl: String): Result<List<CompanionModel>> =
        withContext(Dispatchers.IO) {
            runCatching {
                val base = cleanBase(baseUrl)
                val req = Request.Builder().url("$base/api/companions").get().build()
                clientFor(base).newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    if (!res.isSuccessful) throw IllegalStateException("HTTP ${res.code}")
                    val root = JSONObject(raw)
                    val list = mutableListOf<CompanionModel>()
                    val keys = root.keys()
                    while (keys.hasNext()) {
                        val key = keys.next()
                        val obj = root.optJSONObject(key) ?: continue
                        val files = obj.optJSONObject("files")
                        val voice = obj.optJSONObject("voice")
                        val scenesObj = obj.optJSONObject("scenes")
                        val scenesMap = mutableMapOf<String, CompanionScene>()
                        if (scenesObj != null) {
                            val sKeys = scenesObj.keys()
                            while (sKeys.hasNext()) {
                                val sk = sKeys.next()
                                val so = scenesObj.optJSONObject(sk) ?: continue
                                val title = so.optString("title").ifBlank { so.optString("name", sk) }
                                val bgSrc = so.optString("bgSrc").ifBlank { so.optString("bg") }.takeIf { it.isNotBlank() }
                                val imgSrc = so.optString("img").ifBlank { "wardrobe/$sk.png" }
                                scenesMap[sk] = CompanionScene(
                                    key = sk,
                                    name = title,
                                    img = imgSrc,
                                    bg = bgSrc
                                )
                            }
                        }
                        val scenChatsObj = obj.optJSONObject("scenarioChats")
                        val scenChats = mutableMapOf<String, List<String>>()
                        if (scenChatsObj != null) {
                            val cKeys = scenChatsObj.keys()
                            while (cKeys.hasNext()) {
                                val ck = cKeys.next()
                                val arr = scenChatsObj.optJSONArray(ck) ?: continue
                                val prompts = mutableListOf<String>()
                                for (i in 0 until arr.length()) {
                                    val p = arr.optString(i)
                                    if (p.isNotBlank()) prompts.add(p)
                                }
                                scenChats[ck] = prompts
                            }
                        }
                        val featuresObj = obj.optJSONObject("features")
                        val eyesObj = featuresObj?.optJSONObject("eyes")
                        val eyeFeature = if (eyesObj != null) {
                            EyeFeature(
                                src = eyesObj.optString("src", "face/blink.png"),
                                xPct = eyesObj.optDouble("xPct", 0.447).toFloat(),
                                yPct = eyesObj.optDouble("yPct", 0.17).toFloat(),
                                wPct = eyesObj.optDouble("wPct", 0.109).toFloat(),
                                hPct = eyesObj.optDouble("hPct", 0.058).toFloat()
                            )
                        } else null

                        val mouthObj = featuresObj?.optJSONObject("mouth")
                        val mouthFeature = if (mouthObj != null) {
                            val vArr = mouthObj.optJSONArray("visemes")
                            val visemeList = mutableListOf<String?>()
                            if (vArr != null) {
                                for (i in 0 until vArr.length()) {
                                    visemeList.add(if (vArr.isNull(i)) null else vArr.optString(i).takeIf { it.isNotBlank() })
                                }
                            }
                            MouthFeature(
                                xPct = mouthObj.optDouble("xPct", 0.47).toFloat(),
                                yPct = mouthObj.optDouble("yPct", 0.25).toFloat(),
                                wPct = mouthObj.optDouble("wPct", 0.06).toFloat(),
                                hPct = mouthObj.optDouble("hPct", 0.05).toFloat(),
                                visemes = visemeList
                            )
                        } else null

                        val cigObj = featuresObj?.optJSONObject("cigarette")
                        val cigFeature = if (cigObj != null) {
                            CigaretteFeature(
                                tipXPct = cigObj.optDouble("tipXPct", 0.452).toFloat(),
                                tipYPct = cigObj.optDouble("tipYPct", 0.298).toFloat()
                            )
                        } else null

                        list.add(
                            CompanionModel(
                                id = obj.optString("id", key),
                                name = obj.optString("name", key),
                                description = obj.optString("description", ""),
                                defaultScene = obj.optString("defaultScene", "persona_casual"),
                                avatarPath = files?.optString("avatar")?.takeIf { it.isNotBlank() },
                                backgroundPath = files?.optString("background")?.takeIf { it.isNotBlank() },
                                previewPath = files?.optString("preview")?.takeIf { it.isNotBlank() },
                                voiceGender = voice?.optString("gender", "female") ?: "female",
                                voicePitch = (voice?.optDouble("pitch", 1.0) ?: 1.0).toFloat(),
                                voiceRate = (voice?.optDouble("rate", 1.0) ?: 1.0).toFloat(),
                                features = CompanionFeatures(
                                    eyes = eyeFeature,
                                    mouth = mouthFeature,
                                    cigarette = cigFeature
                                ),
                                scenes = scenesMap,
                                scenarioChats = scenChats
                            )
                        )
                    }
                    list.sortedBy { it.id }
                }
            }
        }

    suspend fun sendChat(
        baseUrl: String,
        prompt: String,
        companionId: String,
        history: List<ChatMessage>,
        apiKey: String,
        preferredName: String,
        userBio: String
    ): Result<ChatReply> = withContext(Dispatchers.IO) {
        runCatching {
            val base = cleanBase(baseUrl)
            val histArr = JSONArray()
            history.takeLast(12).forEach { msg ->
                histArr.put(
                    JSONObject().apply {
                        put("role", if (msg.isUser) "user" else "model")
                        put("text", msg.text)
                    }
                )
            }
            val payload = JSONObject().apply {
                put("prompt", prompt)
                put("companion", companionId)
                put("history", histArr)
                if (apiKey.isNotBlank()) put("apiKey", apiKey.trim())
                if (preferredName.isNotBlank()) put("preferredName", preferredName.trim())
                if (userBio.isNotBlank()) put("userBio", userBio.trim())
            }.toString().toRequestBody(jsonMedia)

            val builder = Request.Builder()
                .url("$base/api/chat")
                .post(payload)
            if (apiKey.isNotBlank()) builder.header("x-user-api-key", apiKey.trim())
            if (preferredName.isNotBlank()) builder.header("x-user-preferred-name", preferredName.trim())
            if (userBio.isNotBlank()) builder.header("x-user-bio", userBio.trim())

            clientFor(base).newCall(builder.build()).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val json = runCatching { JSONObject(raw) }.getOrNull() ?: JSONObject()
                if (!res.isSuccessful) {
                    throw IllegalStateException(json.optString("error", "Chat-Fehler (${res.code})"))
                }
                val reply = json.optString("reply", "")
                val spoken = json.optString("spoken", reply)
                val scene = json.optString("scene", "persona_casual")
                val playArr = json.optJSONObject("playAction")?.optJSONArray("items")
                val playItems = mutableListOf<PlayActionItem>()
                if (playArr != null) {
                    for (i in 0 until playArr.length()) {
                        val item = playArr.optJSONObject(i) ?: continue
                        val itemUrl = item.optString("url")
                        if (itemUrl.isNotBlank()) {
                            playItems.add(
                                PlayActionItem(
                                    id = item.optString("id", "pa_$i"),
                                    name = item.optString("name", "Station North Stream"),
                                    type = item.optString("type", "radio"),
                                    url = if (itemUrl.startsWith("/")) "$base$itemUrl" else itemUrl
                                )
                            )
                        }
                    }
                }
                ChatReply(reply = reply, spoken = spoken, scene = scene, playAction = playItems)
            }
        }
    }

    suspend fun fetchTasks(baseUrl: String): Result<List<TaskItem>> = withContext(Dispatchers.IO) {
        runCatching {
            val base = cleanBase(baseUrl)
            val req = Request.Builder().url("$base/api/tasks").get().build()
            clientFor(base).newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                if (!res.isSuccessful) throw IllegalStateException("HTTP ${res.code}")
                parseTasks(JSONObject(raw).optJSONArray("tasks"))
            }
        }
    }

    suspend fun createTask(
        baseUrl: String,
        title: String,
        minutes: Int = 10,
        scheduleMode: String = "timer",
        dueDate: String = "",
        timeOfDay: String = "",
        repeat: String = "once",
        checklist: List<String> = emptyList(),
        prompt: String = "",
        sceneKey: String = "persona_casual"
    ): Result<List<TaskItem>> = withContext(Dispatchers.IO) {
        runCatching {
            val base = cleanBase(baseUrl)
            val payload = JSONObject().apply {
                put("title", title)
                put("minutes", minutes)
                put("scheduleMode", scheduleMode)
                if (dueDate.isNotBlank()) put("dueDate", dueDate)
                if (timeOfDay.isNotBlank()) put("timeOfDay", timeOfDay)
                if (repeat.isNotBlank()) put("repeat", repeat)
                if (checklist.isNotEmpty()) put("checklist", JSONArray(checklist))
                if (prompt.isNotBlank()) put("prompt", prompt)
                put("sceneKey", sceneKey)
            }.toString().toRequestBody(jsonMedia)
            val req = Request.Builder().url("$base/api/tasks").post(payload).build()
            clientFor(base).newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val json = JSONObject(raw)
                if (!res.isSuccessful) throw IllegalStateException(json.optString("error", "Fehler"))
                parseTasks(json.optJSONArray("tasks"))
            }
        }
    }

    suspend fun toggleChecklistItem(baseUrl: String, taskId: String, itemIndex: Int): Result<List<TaskItem>> =
        withContext(Dispatchers.IO) {
            runCatching {
                val base = cleanBase(baseUrl)
                val payload = JSONObject().apply {
                    put("action", "toggle_item")
                    put("id", taskId)
                    put("itemIndex", itemIndex)
                }.toString().toRequestBody(jsonMedia)
                val req = Request.Builder().url("$base/api/tasks").post(payload).build()
                clientFor(base).newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    val json = JSONObject(raw)
                    if (!res.isSuccessful) throw IllegalStateException(json.optString("error", "Fehler"))
                    parseTasks(json.optJSONArray("tasks"))
                }
            }
        }

    suspend fun toggleTask(baseUrl: String, taskId: String): Result<List<TaskItem>> =
        withContext(Dispatchers.IO) {
            runCatching {
                val base = cleanBase(baseUrl)
                val payload = JSONObject().apply {
                    put("action", "toggle")
                    put("id", taskId)
                }.toString().toRequestBody(jsonMedia)
                val req = Request.Builder().url("$base/api/tasks").post(payload).build()
                clientFor(base).newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    val json = JSONObject(raw)
                    if (!res.isSuccessful) throw IllegalStateException(json.optString("error", "Fehler"))
                    parseTasks(json.optJSONArray("tasks"))
                }
            }
        }

    suspend fun deleteTask(baseUrl: String, taskId: String): Result<List<TaskItem>> =
        withContext(Dispatchers.IO) {
            runCatching {
                val base = cleanBase(baseUrl)
                val req = Request.Builder()
                    .url("$base/api/tasks?id=${URLEncoder.encode(taskId, "UTF-8")}")
                    .delete()
                    .build()
                clientFor(base).newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    val json = JSONObject(raw)
                    if (!res.isSuccessful) throw IllegalStateException(json.optString("error", "Fehler"))
                    parseTasks(json.optJSONArray("tasks"))
                }
            }
        }

    suspend fun fetchSnChannels(baseUrl: String): Result<List<SnChannel>> =
        withContext(Dispatchers.IO) {
            runCatching {
                val base = cleanBase(baseUrl)
                val req = Request.Builder().url("$base/api/sn/channels").get().build()
                clientFor(base).newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    if (!res.isSuccessful) throw IllegalStateException("HTTP ${res.code}")
                    val arr = JSONObject(raw).optJSONArray("channels") ?: JSONArray()
                    val list = mutableListOf<SnChannel>()
                    for (i in 0 until arr.length()) {
                        val o = arr.optJSONObject(i) ?: continue
                        list.add(
                            SnChannel(
                                id = o.optString("id"),
                                name = o.optString("name"),
                                type = o.optString("type", "radio"),
                                url = o.optString("url"),
                                logo = o.optString("logo").takeIf { it.isNotBlank() },
                                description = o.optString("description", "")
                            )
                        )
                    }
                    list
                }
            }
        }

    private fun assetExists(assetPath: String): Boolean {
        val ctx = appContext ?: return false
        return runCatching {
            ctx.assets.open(assetPath).use { true }
        }.getOrDefault(false)
    }

    fun buildCompanionAssetUrl(baseUrl: String, companionId: String, relPath: String?): String? {
        if (relPath.isNullOrBlank()) return null
        if (relPath.startsWith("http://") || relPath.startsWith("https://")) return relPath
        val assetPath = if (relPath.startsWith("/")) {
            relPath.trimStart('/')
        } else {
            "companions/$companionId/$relPath"
        }
        if (assetExists(assetPath)) {
            return "file:///android_asset/$assetPath"
        }
        // Fallback to base/avatar.png if a scene outfit file doesn't exist for this companion
        if (relPath.startsWith("wardrobe/") && assetExists("companions/$companionId/base/avatar.png")) {
            return "file:///android_asset/companions/$companionId/base/avatar.png"
        }
        val base = cleanBase(baseUrl)
        if (relPath.startsWith("/")) return "$base$relPath"
        return "$base/companions/$companionId/$relPath"
    }

    fun buildTtsUrl(
        baseUrl: String,
        text: String,
        companionId: String,
        lang: String = "de",
        apiKey: String = ""
    ): String {
        val base = cleanBase(baseUrl)
        val q = URLEncoder.encode(text.take(1400), "UTF-8")
        val c = URLEncoder.encode(companionId, "UTF-8")
        val l = URLEncoder.encode(lang, "UTF-8")
        val k = if (apiKey.isNotBlank()) "&apiKey=${URLEncoder.encode(apiKey.trim(), "UTF-8")}" else ""
        return "$base/api/tts?text=$q&lang=$l&companion=$c$k"
    }

    private fun parseTasks(arr: JSONArray?): List<TaskItem> {
        if (arr == null) return emptyList()
        val list = mutableListOf<TaskItem>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val clArr = o.optJSONArray("checklist")
            val checklist = mutableListOf<ChecklistItem>()
            if (clArr != null) {
                for (j in 0 until clArr.length()) {
                    val item = clArr.optJSONObject(j) ?: continue
                    val txt = item.optString("text")
                    if (txt.isNotBlank()) {
                        checklist.add(ChecklistItem(text = txt, done = item.optBoolean("done", false)))
                    }
                }
            }
            list.add(
                TaskItem(
                    id = o.optString("id"),
                    title = o.optString("title"),
                    type = o.optString("type", "reminder"),
                    scheduleMode = o.optString("scheduleMode", "timer"),
                    repeat = o.optString("repeat", "once"),
                    dueDate = o.optString("dueDate", ""),
                    timeOfDay = o.optString("timeOfDay", ""),
                    prompt = o.optString("prompt", ""),
                    checklist = checklist,
                    sceneKey = o.optString("sceneKey", "persona_casual"),
                    targetTime = if (o.isNull("targetTime")) null else o.optLong("targetTime"),
                    done = o.optBoolean("done", false)
                )
            )
        }
        return list
    }
}
