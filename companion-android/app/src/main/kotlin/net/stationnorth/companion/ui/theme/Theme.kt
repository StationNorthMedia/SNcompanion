package net.stationnorth.companion.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val NordDarkColorScheme = darkColorScheme(
    primary = Nord8,
    onPrimary = Nord0,
    primaryContainer = Nord10,
    onPrimaryContainer = Nord6,
    secondary = Nord7,
    onSecondary = Nord0,
    secondaryContainer = Nord2,
    onSecondaryContainer = Nord5,
    tertiary = Nord15,
    onTertiary = Nord0,
    background = Nord0,
    onBackground = Nord6,
    surface = Nord1,
    onSurface = Nord6,
    surfaceVariant = Nord2,
    onSurfaceVariant = Nord4,
    outline = Nord3,
    error = Nord11,
    onError = Nord6
)

@Composable
fun SNCompanionTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = NordDarkColorScheme,
        typography = Typography,
        content = content
    )
}
