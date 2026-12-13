package com.devfordevs.tileswala.ui.theme

import androidx.compose.ui.graphics.Color

data class BoardThemeSpec(
    val id: String,
    val name: String,
    val subtitle: String,
    val costCoins: Int,
    val boardBg: Color,
    val cellBg: Color,
    val cellBorder: Color,
    val tileColors: List<Color>
)

object BoardThemes {
    val all: List<BoardThemeSpec> = listOf(
        BoardThemeSpec(
            id = "classic",
            name = "Classic",
            subtitle = "Warm minimalist pastel arcade",
            costCoins = 0,
            boardBg = Color(0xFF1B1F2A),
            cellBg = Color(0xFF1D222D),
            cellBorder = Color(0xFF2E3646),
            tileColors = TilesColors.PastelTiles
        ),
        BoardThemeSpec(
            id = "midnight",
            name = "Midnight",
            subtitle = "Deep slate & cool twilight pastels",
            costCoins = 120,
            boardBg = Color(0xFF0F131C),
            cellBg = Color(0xFF161B26),
            cellBorder = Color(0xFF273042),
            tileColors = listOf(
                Color(0xFFA5B4FC), Color(0xFF93C5FD), Color(0xFF86EFAC), Color(0xFFC4B5FD),
                Color(0xFF67E8F9), Color(0xFFFDE68A), Color(0xFFFCA5A5), Color(0xFFD8B4FE)
            )
        ),
        BoardThemeSpec(
            id = "ocean",
            name = "Ocean",
            subtitle = "Seafoam, laguna & coral reef",
            costCoins = 150,
            boardBg = Color(0xFF0F222D),
            cellBg = Color(0xFF152C39),
            cellBorder = Color(0xFF24475B),
            tileColors = listOf(
                Color(0xFF99F6E4), Color(0xFFBAE6FD), Color(0xFFA7F3D0), Color(0xFF7DD3FC),
                Color(0xFFFECACA), Color(0xFFFED7AA), Color(0xFF6EE7B7), Color(0xFFA5F3FC)
            )
        ),
        BoardThemeSpec(
            id = "candy",
            name = "Candy",
            subtitle = "Soft strawberry, lemon & mint",
            costCoins = 180,
            boardBg = Color(0xFF281B27),
            cellBg = Color(0xFF322231),
            cellBorder = Color(0xFF4C344B),
            tileColors = listOf(
                Color(0xFFFBCFE8), Color(0xFFFEF08A), Color(0xFFA7F3D0), Color(0xFFDDD6FE),
                Color(0xFFFED7AA), Color(0xFFFECACA), Color(0xFFBAE6FD), Color(0xFFFDE68A)
            )
        ),
        BoardThemeSpec(
            id = "neon_city",
            name = "Neon City",
            subtitle = "High-contrast synth pastels",
            costCoins = 220,
            boardBg = Color(0xFF141122),
            cellBg = Color(0xFF1D1931),
            cellBorder = Color(0xFF342D57),
            tileColors = listOf(
                Color(0xFFC084FC), Color(0xFF5EEAD4), Color(0xFF7DD3FC), Color(0xFFF472B6),
                Color(0xFFFBBF24), Color(0xFF86EFAC), Color(0xFFA78BFA), Color(0xFFFB7185)
            )
        ),
        BoardThemeSpec(
            id = "crystal",
            name = "Crystal",
            subtitle = "Frosted quartz & glacial tones",
            costCoins = 250,
            boardBg = Color(0xFF19222C),
            cellBg = Color(0xFF212C38),
            cellBorder = Color(0xFF354558),
            tileColors = listOf(
                Color(0xFFE0F2FE), Color(0xFFCCFBF1), Color(0xFFEDE9FE), Color(0xFFD1FAE5),
                Color(0xFFFCE7F3), Color(0xFFFEF3C7), Color(0xFFE0E7FF), Color(0xFFCFFAFE)
            )
        ),
        BoardThemeSpec(
            id = "space",
            name = "Space",
            subtitle = "Nebula violet & starlight gold",
            costCoins = 300,
            boardBg = Color(0xFF11111B),
            cellBg = Color(0xFF191928),
            cellBorder = Color(0xFF2D2D46),
            tileColors = listOf(
                Color(0xFFC4B5FD), Color(0xFFFDE047), Color(0xFF93C5FD), Color(0xFFF9A8D4),
                Color(0xFF6EE7B7), Color(0xFFFDBA74), Color(0xFFA5B4FC), Color(0xFF5EEAD4)
            )
        )
    )

    fun byId(id: String): BoardThemeSpec =
        all.firstOrNull { it.id == id } ?: all.first()
}
