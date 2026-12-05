package net.stationnorth.companion.device

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.provider.AlarmClock
import android.provider.Settings
import android.util.Log

data class DeviceActionResult(
    val handled: Boolean,
    val reply: String = "",
    val sceneKey: String? = null
)

class AndroidDeviceTools(private val context: Context) {

    fun getDeviceSummary(): String {
        val battery = getBatteryInfo()
        val net = getNetworkInfo()
        val vol = getVolumePercent()
        return "Gerät: ${Build.MANUFACTURER} ${Build.MODEL} (Android ${Build.VERSION.RELEASE}), $battery, $net, Medien-Lautstärke: $vol%."
    }

    fun getBatteryInfo(): String {
        val bm = context.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
        val pct = bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1
        val intent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL
        val tempTenths = intent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0
        val tempC = tempTenths / 10f
        return if (pct >= 0) {
            "Akku: $pct% (${if (charging) "lädt" else "Entladebetrieb"}, ${"%.1f".format(tempC)}°C)"
        } else {
            "Akku: unbekannt"
        }
    }

    fun getNetworkInfo(): String {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return "Netzwerk: unbekannt"
        val network = cm.activeNetwork ?: return "Netzwerk: Offline"
        val caps = cm.getNetworkCapabilities(network) ?: return "Netzwerk: Offline"
        return when {
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> {
                val downMbps = caps.linkDownstreamBandwidthKbps / 1000
                "Netzwerk: WLAN verbunden (~$downMbps Mbit/s)"
            }
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Netzwerk: Mobilfunk verbunden"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Netzwerk: Ethernet verbunden"
            else -> "Netzwerk: Online"
        }
    }

    fun getVolumePercent(): Int {
        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return 0
        val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
        val cur = am.getStreamVolume(AudioManager.STREAM_MUSIC)
        return (cur * 100) / max
    }

    fun tryHandleDeviceCommand(prompt: String): DeviceActionResult {
        val t = prompt.lowercase().replace(Regex("[.!?,]+$"), "").trim()
        Log.i("SN_APP", "DeviceTools checking prompt='$t'")

        // 1. Akku / Netzwerk / Gerätestatus
        if (Regex("(akku|batterie|ladestand|wie\\s*voll\\s*ist)").containsMatchIn(t)) {
            if (t.contains("einstellung") || t.contains("spar") || t.contains("öffne")) {
                val i = Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (runCatching { context.startActivity(i); true }.getOrDefault(false)) {
                    return DeviceActionResult(true, "Ich öffne die Akku-Einstellungen.")
                }
            }
            return DeviceActionResult(true, "Dein ${getBatteryInfo()}.")
        }
        if (Regex("(wlan|wifi|internet|netzwerkstatus|bin\\s*ich\\s*online)").containsMatchIn(t) && !t.contains("radio") && !t.contains("tv")) {
            if (Regex("(einschalt|ausschalt|anmachen|ausmachen|öffne|zeig|einstellung|verbind)").containsMatchIn(t)) {
                val panelIntent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
                } else {
                    Intent(Settings.ACTION_WIFI_SETTINGS)
                }.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (runCatching { context.startActivity(panelIntent); true }.getOrDefault(false)) {
                    return DeviceActionResult(true, "Ich öffne das WLAN- & Internet-Menü.")
                }
            }
            return DeviceActionResult(true, "Aktueller ${getNetworkInfo()}.")
        }
        if (Regex("(gerätestatus|systemstatus|tablet\\s*status|wie\\s*geht\\s*es\\s*dem\\s*tablet)").containsMatchIn(t)) {
            return DeviceActionResult(true, getDeviceSummary())
        }

        // 1b. Bluetooth-Einstellungen öffnen
        if (t.contains("bluetooth")) {
            val btIntent = Intent(Settings.ACTION_BLUETOOTH_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (runCatching { context.startActivity(btIntent); true }.getOrDefault(false)) {
                Log.i("SN_APP", "Opened Bluetooth settings")
                return DeviceActionResult(true, "Ich öffne die Bluetooth-Einstellungen, damit du Bluetooth direkt schalten oder koppeln kannst.")
            }
        }

        // 1c. Display-Helligkeit / Ton-Einstellungen
        if (Regex("(helligkeit|display|bildschirm)").containsMatchIn(t) && Regex("(einstell|änder|heller|dunkler|öffne)").containsMatchIn(t)) {
            val i = Intent(Settings.ACTION_DISPLAY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (runCatching { context.startActivity(i); true }.getOrDefault(false)) {
                return DeviceActionResult(true, "Ich öffne die Display- & Helligkeitseinstellungen.")
            }
        }

        // 1d. Taschenlampe an / aus
        if (Regex("(taschenlampe|licht|blitz|torch|flashlight)").containsMatchIn(t)) {
            val turnOn = !Regex("(aus|off|stopp|beend)").containsMatchIn(t)
            val ok = setTorch(turnOn)
            if (ok) {
                return DeviceActionResult(true, if (turnOn) "Taschenlampe ist an!" else "Taschenlampe ist aus.")
            }
        }

        // 2. Lautstärke & Stumm steuern
        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        if (am != null) {
            if (Regex("(mach|dreh|stell)?.*\\b(lauter|lautstärke\\s*hoch)\\b").containsMatchIn(t)) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI)
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, 0)
                return DeviceActionResult(true, "Alles klar, ich habe die Lautstärke auf ${getVolumePercent()}% erhöht.")
            }
            if (Regex("(mach|dreh|stell)?.*\\b(leiser|lautstärke\\s*runter)\\b").containsMatchIn(t)) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI)
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, 0)
                return DeviceActionResult(true, "Alles klar, ich habe die Lautstärke auf ${getVolumePercent()}% gesenkt.")
            }
            if (Regex("\\b(stumm|mute|ton\\s*aus)\\b").containsMatchIn(t)) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, AudioManager.FLAG_SHOW_UI)
                return DeviceActionResult(true, "Medien-Ton ist stummgeschaltet.")
            }
            if (Regex("\\b(ton\\s*an|unmute|nicht\\s*mehr\\s*stumm)\\b").containsMatchIn(t)) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, AudioManager.FLAG_SHOW_UI)
                return DeviceActionResult(true, "Medien-Ton ist wieder aktiv (${getVolumePercent()}%).")
            }
        }

        // 3. System-Wecker stellen ("stell einen wecker auf 07:30")
        val alarmMatch = Regex("(?:wecker|alarm).*?(\\d{1,2})[:.](\\d{2})").find(t)
        if (alarmMatch != null) {
            val h = alarmMatch.groupValues[1].toIntOrNull()?.coerceIn(0, 23) ?: 7
            val m = alarmMatch.groupValues[2].toIntOrNull()?.coerceIn(0, 59) ?: 0
            val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
                putExtra(AlarmClock.EXTRA_HOUR, h)
                putExtra(AlarmClock.EXTRA_MINUTES, m)
                putExtra(AlarmClock.EXTRA_MESSAGE, "SN Companion Wecker")
                putExtra(AlarmClock.EXTRA_SKIP_UI, false)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            val started = runCatching { context.startActivity(intent); true }.getOrDefault(false)
            if (started) {
                return DeviceActionResult(true, "Alles klar, ich stelle deinen System-Wecker auf %02d:%02d Uhr.".format(h, m))
            }
        }

        // 4. Navigation starten ("navigiere mich zum Rewe Center...", "fahr nach Berlin")
        val navMatch = Regex("(?:navigiere|navigation|route|fahr)(?:\\s+mich|\\s+uns)?\\s+(?:nach|zu|zum|zur|in|ins)\\s+(.+)").find(t)
        if (navMatch != null) {
            val dest = navMatch.groupValues[1].trim()
            if (dest.isNotBlank()) {
                val mapIntent = Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=${Uri.encode(dest)}")).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                val fallbackIntent = Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=${Uri.encode(dest)}")).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                val ok = runCatching { context.startActivity(mapIntent); true }.getOrElse {
                    runCatching { context.startActivity(fallbackIntent); true }.getOrDefault(false)
                }
                if (ok) {
                    return DeviceActionResult(true, "Ich starte die Navigation nach $dest!", "persona_racing")
                }
            }
        }

        // 5. URL / Webseite in Browser öffnen ("kannst du station-north.net in Vivaldi öffnen")
        val urlMatch = Regex("(https?://[^\\s]+|[a-z0-9][a-z0-9.-]*\\.(?:net|de|com|org|io|app|tv|fm)(?:/[^\\s]*)?)").find(t)
        if (urlMatch != null && Regex("(öffne|öffnen|starte|starten|zeig|besuch|ruf|browser|vivaldi|chrome|firefox)").containsMatchIn(t)) {
            val rawUrl = urlMatch.groupValues[1]
            val fullUrl = if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) rawUrl else "https://$rawUrl"
            val browserQuery = when {
                t.contains("vivaldi") -> "vivaldi"
                t.contains("chrome") -> "chrome"
                t.contains("firefox") -> "firefox"
                else -> null
            }
            val viewIntent = Intent(Intent.ACTION_VIEW, Uri.parse(fullUrl)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (browserQuery != null) {
                    findAppPackageByName(browserQuery)?.let { setPackage(it) }
                }
            }
            if (runCatching { context.startActivity(viewIntent); true }.getOrDefault(false)) {
                Log.i("SN_APP", "Opened URL '$fullUrl' (browser=$browserQuery)")
                return DeviceActionResult(true, "Ich öffne $fullUrl${if (browserQuery != null) " in $browserQuery" else ""}!")
            }
        }

        // 5b. Eingebetteten SN FetchPlayer öffnen ("öffne snfetchplayer", "starte fetchplayer")
        if (Regex("(fetch\\s*player|sn\\s*fetch)").containsMatchIn(t) &&
            Regex("(öffne|öffnen|starte|starten|zeig|mach\\s+auf)").containsMatchIn(t)
        ) {
            val i = Intent(context, net.sn.fetchplayer.ui.MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (runCatching { context.startActivity(i); true }.getOrDefault(false)) {
                Log.i("SN_APP", "Launched embedded :fetchplayer MainActivity")
                return DeviceActionResult(true, "Ich öffne den integrierten SN FetchPlayer!", "persona_dj")
            }
        }

        // 6. Fremde Apps starten ("öffne den Vivaldi Browser", "kannst du Vivaldi öffnen", "starte mal youtube")
        val appMatch = Regex("(?:(?:öffne|starte|mach\\s+auf|launch|open)\\s+(.+)|(?:kannst\\s+du|bitte)?\\s*(.+?)\\s+(?:öffnen|starten|aufmachen))").find(t)
        if (appMatch != null && !t.contains("radio") && !t.contains("tv") && !t.contains("fernsehen")) {
            val captured = (appMatch.groupValues[1].ifBlank { appMatch.groupValues[2] })
            val rawTarget = captured
                .replace(Regex("\\b(kannst|du|mir|mal|bitte|die|der|das|den|ein|eine|einen|app|browser|auf)\\b"), " ")
                .replace(Regex("\\s+"), " ")
                .trim()
            Log.i("SN_APP", "DeviceTools appMatch rawTarget='$rawTarget'")
            if (rawTarget.contains("einstellung") || rawTarget.contains("settings")) {
                val i = Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (runCatching { context.startActivity(i); true }.getOrDefault(false)) {
                    Log.i("SN_APP", "Launched Android Settings")
                    return DeviceActionResult(true, "Ich öffne die Android-Einstellungen.")
                }
            }
            if (rawTarget.isNotBlank()) {
                val launched = launchInstalledAppByName(rawTarget)
                if (launched != null) {
                    return DeviceActionResult(true, "Alles klar, ich starte $launched!", "persona_developer")
                }
            }
        }

        return DeviceActionResult(false)
    }

    private fun findAppPackageByName(query: String): String? {
        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply { addCategory(Intent.CATEGORY_LAUNCHER) }
        val q = query.lowercase().trim()
        return pm.queryIntentActivities(mainIntent, 0).firstOrNull { ri ->
            val label = ri.loadLabel(pm).toString().lowercase()
            val pkg = ri.activityInfo.packageName.lowercase()
            label.contains(q) || pkg.contains(q)
        }?.activityInfo?.packageName
    }

    private fun setTorch(enabled: Boolean): Boolean {
        val cm = context.getSystemService(Context.CAMERA_SERVICE) as? CameraManager ?: return false
        return runCatching {
            val camId = cm.cameraIdList.firstOrNull { id ->
                cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            } ?: return false
            cm.setTorchMode(camId, enabled)
            Log.i("SN_APP", "Torch set to $enabled on camera=$camId")
            true
        }.getOrDefault(false)
    }

    private fun launchInstalledAppByName(query: String): String? {
        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val apps = pm.queryIntentActivities(mainIntent, 0)
        val q = query.lowercase().trim()
        val tokens = q.split(" ").filter { it.length >= 2 }
        Log.i("SN_APP", "launchInstalledAppByName query='$q', launcherAppsCount=${apps.size}")

        val match = apps.firstOrNull { ri ->
            val label = ri.loadLabel(pm).toString().lowercase()
            val pkg = ri.activityInfo.packageName.lowercase()
            label == q || label.contains(q) || pkg.contains(q) ||
                (tokens.isNotEmpty() && tokens.all { tok -> label.contains(tok) || pkg.contains(tok) })
        }

        if (match == null) {
            Log.w("SN_APP", "No matching app found for query='$q'")
            return null
        }

        val pkgName = match.activityInfo.packageName
        val labelName = match.loadLabel(pm).toString()
        val launch = pm.getLaunchIntentForPackage(pkgName)?.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        if (launch == null) {
            Log.e("SN_APP", "getLaunchIntentForPackage returned null for $pkgName")
            return null
        }

        return runCatching {
            context.startActivity(launch)
            Log.i("SN_APP", "Launched app '$labelName' ($pkgName)")
            labelName
        }.onFailure { err ->
            Log.e("SN_APP", "Failed to start app '$labelName' ($pkgName): ${err.message}", err)
        }.getOrNull()
    }
}
