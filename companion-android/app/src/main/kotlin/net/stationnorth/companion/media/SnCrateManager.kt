package net.stationnorth.companion.media

import android.content.Context
import org.json.JSONArray

data class CrateTrack(
    val youtubeId: String,
    val title: String,
    val artist: String
)

data class CratePlaylist(
    val id: String,
    val name: String,
    val tracks: List<CrateTrack>
)

object SnCrateManager {
    fun loadPlaylists(context: Context): List<CratePlaylist> {
        val specs = listOf(
            Triple("main_top100", "Station North Main Mix (100 Hits)", "playlists/main_top100.json"),
            Triple("us_rnb_top50", "US R&B Top 50", "playlists/us_rnb_top50.json"),
            Triple("us_hiphop_top50", "US Hip-Hop Top 50", "playlists/us_hiphop_top50.json")
        )
        return specs.mapNotNull { (id, name, assetPath) ->
            val tracks = loadFromAsset(context, assetPath)
            if (tracks.isEmpty()) null else CratePlaylist(id = id, name = name, tracks = tracks)
        }
    }

    private fun loadFromAsset(context: Context, assetPath: String): List<CrateTrack> {
        return runCatching {
            val raw = context.assets.open(assetPath).bufferedReader().use { it.readText() }
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                val ytId = o.optString("youtubeId")
                val title = o.optString("title")
                val artist = o.optString("artist")
                if (ytId.isBlank() || title.isBlank()) null else CrateTrack(ytId, title, artist)
            }
        }.getOrDefault(emptyList())
    }
}
