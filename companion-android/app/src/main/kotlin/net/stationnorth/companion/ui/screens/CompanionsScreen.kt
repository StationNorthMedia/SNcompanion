package net.stationnorth.companion.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.ImageLoader
import coil.compose.AsyncImage
import net.stationnorth.companion.data.CompanionModel
import net.stationnorth.companion.data.SnApiClient
import net.stationnorth.companion.ui.theme.BgChat
import net.stationnorth.companion.ui.theme.Nord0
import net.stationnorth.companion.ui.theme.Nord1
import net.stationnorth.companion.ui.theme.Nord3
import net.stationnorth.companion.ui.theme.Nord4
import net.stationnorth.companion.ui.theme.Nord6
import net.stationnorth.companion.ui.theme.Nord7
import net.stationnorth.companion.ui.theme.Nord8

@Composable
fun CompanionsScreen(
    serverUrl: String,
    apiClient: SnApiClient,
    imageLoader: ImageLoader,
    companions: List<CompanionModel>,
    activeCompanionId: String,
    onSelectCompanion: (CompanionModel) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgChat)
            .padding(12.dp)
    ) {
        Text(
            text = "Begleiter wählen",
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
            color = Nord6,
            modifier = Modifier.padding(bottom = 10.dp)
        )

        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            contentPadding = PaddingValues(bottom = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.fillMaxSize()
        ) {
            items(companions, key = { it.id }) { comp ->
                val isSelected = comp.id == activeCompanionId
                val imgUrl = apiClient.buildCompanionAssetUrl(
                    serverUrl,
                    comp.id,
                    comp.previewPath ?: comp.avatarPath
                )

                Column(
                    modifier = Modifier
                        .clip(RoundedCornerShape(16.dp))
                        .background(Nord1)
                        .border(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) Nord8 else Nord3,
                            shape = RoundedCornerShape(16.dp)
                        )
                        .clickable { onSelectCompanion(comp) }
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .aspectRatio(4f / 3f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(Nord0),
                        contentAlignment = Alignment.Center
                    ) {
                        if (imgUrl != null) {
                            AsyncImage(
                                model = imgUrl,
                                imageLoader = imageLoader,
                                contentDescription = comp.name,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Text(comp.name.take(2).uppercase(), color = Nord8, fontWeight = FontWeight.Bold)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = comp.name,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = if (isSelected) Nord8 else Nord6,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Text(
                        text = comp.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = Nord4,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )

                    Text(
                        text = "${comp.scenes.size} Szenen · ${comp.voiceGender}",
                        style = MaterialTheme.typography.labelSmall,
                        color = Nord7
                    )
                }
            }
        }
    }
}
