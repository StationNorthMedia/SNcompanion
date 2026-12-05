package net.stationnorth.companion.data

object StandaloneDefaults {
    val defaultChannels: List<SnChannel> = listOf(
        SnChannel(
            id = "manjaro-lounge",
            name = "STATION NORTH RADIO - Manjaro Lounge (Live)",
            type = "radio",
            url = "https://radio.station-north.net/live.mp3",
            logo = "https://station-north.net/img/logo.png",
            description = "24/7 Downtempo, Jazz & Lounge"
        ),
        SnChannel(
            id = "sn-tv",
            name = "STATION NORTH TV (Live)",
            type = "tv",
            url = "https://tv.station-north.net/iptv/channel/1.m3u8?mode=segmenter",
            logo = "https://station-north.net/img/logo.png",
            description = "Station North Live IPTV"
        )
    )

    val defaultCompanions: List<CompanionModel> = listOf(
        CompanionModel(
            id = "lyra",
            name = "Lyra",
            description = "Intelligente, lebendige Begleiterin mit visueller Garderobe und proaktiven Aufgaben",
            defaultScene = "persona_casual",
            avatarPath = "base/avatar.png",
            backgroundPath = "base/background.webp",
            previewPath = "preview.png",
            voiceGender = "female",
            voicePitch = 1.05f,
            voiceRate = 1.0f,
            features = CompanionFeatures(
                eyes = EyeFeature("face/blink.png", 0.44695f, 0.16927f, 0.10901f, 0.05859f),
                mouth = MouthFeature(0.47238f, 0.25391f, 0.05814f, 0.04557f, listOf(null, "face/viseme_1.png", "face/viseme_2.png", "face/viseme_3.png", "face/viseme_4.png"))
            ),
            scenes = mapOf(
                "persona_casual" to CompanionScene("persona_casual", "Alltag & Schreibtisch", "wardrobe/persona_casual.png", "/roles/backgrounds/bg_desk.webp"),
                "persona_dj" to CompanionScene("persona_dj", "DJ Booth & Musik", "wardrobe/persona_dj.png", "/roles/backgrounds/bg_dj.webp"),
                "persona_developer" to CompanionScene("persona_developer", "Software-Entwicklerin", "wardrobe/persona_developer.png", "/roles/backgrounds/bg_developer.webp"),
                "persona_chef" to CompanionScene("persona_chef", "Küche & Rezepte", "wardrobe/persona_chef.png", "/roles/backgrounds/bg_kitchen.webp"),
                "persona_mechanic" to CompanionScene("persona_mechanic", "Kfz-Werkstatt", "wardrobe/persona_mechanic.png", "/roles/backgrounds/bg_workshop.webp"),
                "persona_barista" to CompanionScene("persona_barista", "Barista & Espresso", "wardrobe/persona_barista.png", "/roles/backgrounds/bg_barista.webp"),
                "persona_doctor" to CompanionScene("persona_doctor", "Ärztin & Gesundheit", "wardrobe/persona_doctor.png", "/roles/backgrounds/bg_doctor.webp"),
                "persona_shopping" to CompanionScene("persona_shopping", "Einkauf & Shopping", "wardrobe/persona_shopping.png", null)
            ),
            scenarioChats = mapOf(
                "persona_casual" to listOf("Hallo Lyra!", "Mach Radio an", "Starte Station North TV", "Erzähl mir einen Fakt")
            )
        ),
        CompanionModel(
            id = "the_boss",
            name = "The Boss",
            description = "Gründer und Patron von Station North, Audi A4 B6 Liebhaber, Ruhrpott-Direktheit",
            defaultScene = "persona_sn_boss",
            avatarPath = "base/avatar.png",
            backgroundPath = "base/background.webp",
            previewPath = "preview.png",
            voiceGender = "male",
            voicePitch = 0.82f,
            voiceRate = 0.98f,
            features = CompanionFeatures(
                eyes = EyeFeature("face/blink.png", 0.46512f, 0.17969f, 0.06977f, 0.03385f),
                mouth = MouthFeature(0.44695f, 0.25391f, 0.09084f, 0.05859f, listOf(null, "face/viseme_1.png", "face/viseme_2.png", "face/viseme_3.png", "face/viseme_4.png")),
                cigarette = CigaretteFeature(0.45276f, 0.29818f)
            ),
            scenes = mapOf(
                "persona_sn_boss" to CompanionScene("persona_sn_boss", "SN Studio", "base/avatar.png", "base/background.webp"),
                "persona_mechanic" to CompanionScene("persona_mechanic", "Werkstatt", "wardrobe/persona_mechanic.png", "/roles/backgrounds/bg_workshop.webp"),
                "persona_developer" to CompanionScene("persona_developer", "Developer", "wardrobe/persona_developer.png", "/roles/backgrounds/bg_developer.webp"),
                "persona_chef" to CompanionScene("persona_chef", "Küche", "wardrobe/persona_chef.png", "/roles/backgrounds/bg_kitchen.webp"),
                "persona_barista" to CompanionScene("persona_barista", "Barista", "wardrobe/persona_barista.png", "/roles/backgrounds/bg_barista.webp"),
                "persona_racing" to CompanionScene("persona_racing", "Motorsport", "wardrobe/persona_racing.png", null)
            ),
            scenarioChats = mapOf(
                "persona_sn_boss" to listOf("Tach Boss!", "Mach Manjaro Lounge an", "Wie läuft's im Studio?", "Audi A4 B6 Check")
            )
        ),
        CompanionModel(
            id = "the_queen",
            name = "The Queen",
            description = "Kuratorin und Stimme von Station North, Hip-Hop Culture, Live-Host",
            defaultScene = "persona_sn_queen",
            avatarPath = "base/avatar.png",
            backgroundPath = "base/background.webp",
            previewPath = "preview.png",
            voiceGender = "female",
            voicePitch = 0.95f,
            voiceRate = 1.0f,
            features = CompanionFeatures(
                eyes = EyeFeature("face/blink.png", 0.44695f, 0.20182f, 0.10901f, 0.05859f),
                mouth = MouthFeature(0.46948f, 0.27344f, 0.05814f, 0.05859f, listOf(null, "face/viseme_1.png", "face/viseme_2.png", "face/viseme_3.png", "face/viseme_4.png"))
            ),
            scenes = mapOf(
                "persona_sn_queen" to CompanionScene("persona_sn_queen", "Live Host", "base/avatar.png", "base/background.webp"),
                "persona_dj" to CompanionScene("persona_dj", "DJ Set", "wardrobe/persona_dj.png", "/roles/backgrounds/bg_dj.webp"),
                "persona_developer" to CompanionScene("persona_developer", "Developer", "wardrobe/persona_developer.png", "/roles/backgrounds/bg_developer.webp"),
                "persona_barista" to CompanionScene("persona_barista", "Barista", "wardrobe/persona_barista.png", "/roles/backgrounds/bg_barista.webp")
            ),
            scenarioChats = mapOf(
                "persona_sn_queen" to listOf("Hey Queen!", "Starte Station North TV", "Was läuft heute?")
            )
        )
    )

    fun personaPromptFor(companionId: String): String = when (companionId) {
        "the_boss" -> "Du bist The Boss, Gründer und Patron von Station North Media. Du sprichst direkt, herzlich, mit Ruhrpott-Charme, liebst gute Musik, Crate Digging und deinen Audi A4 B6."
        "the_queen" -> "Du bist The Queen, Kuratorin und Live-Host von Station North Media. Du bist souverän, musikbegeistert, stilsicher und warmherzig."
        else -> "Du bist Lyra, eine intelligente, lebendige Voice-First Visual Companion. Du antwortest klar, hilfreich, charmant und natürlich auf Deutsch."
    }
}
