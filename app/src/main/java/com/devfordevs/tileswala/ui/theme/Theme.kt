package com.devfordevs.tileswala.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.data.local.AppThemeMode

object TilesColors {
    val Primary = Color(0xFF8C78D9)
    val OnPrimary = Color(0xFF151820)
    val Secondary = Color(0xFF5DBDB2)
    val OnSecondary = Color(0xFF151820)
    val Success = Color(0xFF72C79A)
    val Warning = Color(0xFFF2BD68)
    val Error = Color(0xFFE87983)
    val TileInk = Color(0xFF151820)

    val PastelTiles = listOf(
        Color(0xFFC4B5FD), // Lavender
        Color(0xFFA7F3D0), // Mint
        Color(0xFFBAE6FD), // Sky
        Color(0xFFFED7AA), // Peach
        Color(0xFFFECACA), // Coral
        Color(0xFFFEF08A), // Yellow
        Color(0xFF99F6E4), // Turquoise
        Color(0xFFDDD6FE)  // Muted Purple
    )
}

data class TilesExtendedColors(
    val isDark: Boolean,
    val surface: Color,
    val surfaceContainerLow: Color,
    val surfaceContainer: Color,
    val surfaceContainerHigh: Color,
    val surfaceContainerHighest: Color,
    val onSurface: Color,
    val onSurfaceVariant: Color,
    val outline: Color,
    val outlineVariant: Color,
    val gridCell: Color,
    val gridCellBorder: Color
)

private val DarkExtended = TilesExtendedColors(
    isDark = true,
    surface = Color(0xFF151820),
    surfaceContainerLow = Color(0xFF1B1F2A),
    surfaceContainer = Color(0xFF202631),
    surfaceContainerHigh = Color(0xFF252C38),
    surfaceContainerHighest = Color(0xFF2F3847),
    onSurface = Color(0xFFF3F5FA),
    onSurfaceVariant = Color(0xFFA8B0C2),
    outline = Color(0xFF495368),
    outlineVariant = Color(0xFF313A4B),
    gridCell = Color(0xFF1D222D),
    gridCellBorder = Color(0xFF2E3646)
)

private val LightExtended = TilesExtendedColors(
    isDark = false,
    surface = Color(0xFFF5F3EF),
    surfaceContainerLow = Color(0xFFECE9E2),
    surfaceContainer = Color(0xFFFFFFFF),
    surfaceContainerHigh = Color(0xFFE5E1D8),
    surfaceContainerHighest = Color(0xFFDAD5CA),
    onSurface = Color(0xFF151820),
    onSurfaceVariant = Color(0xFF4D5566),
    outline = Color(0xFF9BA3B4),
    outlineVariant = Color(0xFFD5D0C5),
    gridCell = Color(0xFFEAE6DD),
    gridCellBorder = Color(0xFFD5D0C5)
)

val LocalTilesColors = staticCompositionLocalOf { DarkExtended }

private val DarkMaterialScheme = darkColorScheme(
    primary = TilesColors.Primary,
    onPrimary = TilesColors.OnPrimary,
    secondary = TilesColors.Secondary,
    onSecondary = TilesColors.OnSecondary,
    background = DarkExtended.surface,
    onBackground = DarkExtended.onSurface,
    surface = DarkExtended.surface,
    onSurface = DarkExtended.onSurface,
    surfaceVariant = DarkExtended.surfaceContainer,
    onSurfaceVariant = DarkExtended.onSurfaceVariant,
    outline = DarkExtended.outline,
    outlineVariant = DarkExtended.outlineVariant,
    error = TilesColors.Error,
    onError = TilesColors.OnPrimary
)

private val LightMaterialScheme = lightColorScheme(
    primary = TilesColors.Primary,
    onPrimary = TilesColors.OnPrimary,
    secondary = TilesColors.Secondary,
    onSecondary = TilesColors.OnSecondary,
    background = LightExtended.surface,
    onBackground = LightExtended.onSurface,
    surface = LightExtended.surface,
    onSurface = LightExtended.onSurface,
    surfaceVariant = LightExtended.surfaceContainer,
    onSurfaceVariant = LightExtended.onSurfaceVariant,
    outline = LightExtended.outline,
    outlineVariant = LightExtended.outlineVariant,
    error = TilesColors.Error,
    onError = TilesColors.OnPrimary
)

val MonoTabularStyle = TextStyle(
    fontFamily = FontFamily.Monospace,
    fontWeight = FontWeight.Bold,
    fontFeatureSettings = "tnum"
)

private val TilesTypography = Typography(
    displayLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 36.sp,
        lineHeight = 40.sp,
        letterSpacing = (-0.5).sp
    ),
    headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        lineHeight = 34.sp
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 28.sp
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 14.sp,
        lineHeight = 18.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp
    )
)

@Composable
fun TilesWalaTheme(
    themeMode: AppThemeMode = AppThemeMode.DARK,
    content: @Composable () -> Unit
) {
    val useDark = when (themeMode) {
        AppThemeMode.DARK -> true
        AppThemeMode.LIGHT -> false
        AppThemeMode.SYSTEM -> isSystemInDarkTheme()
    }
    val extended = if (useDark) DarkExtended else LightExtended
    val colorScheme = if (useDark) DarkMaterialScheme else LightMaterialScheme

    CompositionLocalProvider(LocalTilesColors provides extended) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = TilesTypography,
            content = content
        )
    }
}
