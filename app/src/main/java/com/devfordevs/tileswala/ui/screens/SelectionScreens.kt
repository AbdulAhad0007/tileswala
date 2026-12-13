package com.devfordevs.tileswala.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.data.local.LevelProgressEntity
import com.devfordevs.tileswala.engine.Difficulty
import com.devfordevs.tileswala.engine.ShikakuEngine
import com.devfordevs.tileswala.ui.components.MiniBoardPreview
import com.devfordevs.tileswala.ui.components.ResponsiveScreenContainer
import com.devfordevs.tileswala.ui.components.StarRow
import com.devfordevs.tileswala.ui.components.TilesTopBar
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.MonoTabularStyle
import com.devfordevs.tileswala.ui.theme.TilesColors

@Composable
fun DifficultySelectionScreen(
    allProgress: List<LevelProgressEntity>,
    onSelectDifficulty: (Difficulty) -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "Select Difficulty",
            subtitle = "4,000 levels per difficulty",
            onBack = onBack
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Difficulty.entries.forEachIndexed { idx, diff ->
                val done = allProgress.count { it.difficulty == diff.name }
                val stars = allProgress.filter { it.difficulty == diff.name }.sumOf { it.stars }
                val accent = when (diff) {
                    Difficulty.EASY -> TilesColors.Success
                    Difficulty.MEDIUM -> TilesColors.Primary
                    Difficulty.HARD -> TilesColors.Error
                }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(18.dp))
                        .clickable { onSelectDifficulty(diff) }
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    MiniBoardPreview(gridCount = idx + 2)
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(diff.displayName, style = MaterialTheme.typography.titleLarge, color = colors.onSurface)
                            Text(
                                text = "$stars ★",
                                style = MonoTabularStyle.copy(fontSize = 13.sp),
                                color = TilesColors.Warning
                            )
                        }
                        Text(diff.subtitle, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                        LinearProgressIndicator(
                            progress = { (done / 4000f).coerceIn(0.01f, 1f) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(6.dp)
                                .clip(CircleShape),
                            color = accent,
                            trackColor = colors.surfaceContainerHigh
                        )
                        Text(
                            text = "$done / 4,000 completed",
                            style = MonoTabularStyle.copy(fontSize = 11.sp),
                            color = colors.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun GridSizeSelectionScreen(
    difficulty: Difficulty,
    allProgress: List<LevelProgressEntity>,
    onSelectGridSize: (Int) -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "${difficulty.displayName} Grids",
            subtitle = "1,000 levels per grid size",
            onBack = onBack
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            ShikakuEngine.SUPPORTED_GRID_SIZES.forEach { size ->
                val done = allProgress.count { it.difficulty == difficulty.name && it.gridSize == size }
                val stars = allProgress.filter { it.difficulty == difficulty.name && it.gridSize == size }.sumOf { it.stars }
                val bossCleared = allProgress.count {
                    it.difficulty == difficulty.name && it.gridSize == size && it.levelNumber % 50 == 0
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(18.dp))
                        .clickable { onSelectGridSize(size) }
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    MiniBoardPreview(gridCount = if (size >= 6) 4 else size)
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("${size}×${size} Grid", style = MaterialTheme.typography.titleLarge, color = colors.onSurface)
                            Text(
                                text = "${size * size} cells",
                                style = MonoTabularStyle.copy(fontSize = 12.sp),
                                color = TilesColors.Secondary
                            )
                        }
                        Text(
                            text = "$done / 1,000 levels · $stars ★ · Bosses: $bossCleared/20",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.onSurfaceVariant
                        )
                        LinearProgressIndicator(
                            progress = { (done / 1000f).coerceIn(0.01f, 1f) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(6.dp)
                                .clip(CircleShape),
                            color = TilesColors.Primary,
                            trackColor = colors.surfaceContainerHigh
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun LevelSelectionScreen(
    difficulty: Difficulty,
    gridSize: Int,
    allProgress: List<LevelProgressEntity>,
    onSelectLevel: (Int, Boolean) -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current
    val comboMap = remember(allProgress, difficulty, gridSize) {
        allProgress
            .filter { it.difficulty == difficulty.name && it.gridSize == gridSize }
            .associateBy { it.levelNumber }
    }
    val highestCompleted = comboMap.keys.maxOrNull() ?: 0
    val latestUnlocked = (highestCompleted + 1).coerceIn(1, 1000)

    val chapters = remember { (0 until 20).map { it * 50 + 1..((it + 1) * 50) } }
    var selectedChapter by remember { mutableIntStateOf(((latestUnlocked - 1) / 50).coerceIn(0, 19)) }

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "${difficulty.displayName} · ${gridSize}×${gridSize}",
            subtitle = "Latest unlocked: Level $latestUnlocked",
            onBack = onBack,
            trailing = {
                Button(
                    onClick = { onSelectLevel(latestUnlocked, latestUnlocked % 50 == 0) },
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = TilesColors.Primary,
                        contentColor = TilesColors.OnPrimary
                    ),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                    Text("L$latestUnlocked", style = MonoTabularStyle.copy(fontSize = 13.sp))
                }
            }
        )

        // Chapter Tabs (1-50, 51-100, ...)
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(bottom = 12.dp)
        ) {
            itemsIndexed(chapters) { idx, range ->
                val selected = idx == selectedChapter
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (selected) TilesColors.Primary else colors.surfaceContainer)
                        .border(
                            1.dp,
                            if (selected) TilesColors.Primary else colors.outlineVariant,
                            RoundedCornerShape(10.dp)
                        )
                        .clickable { selectedChapter = idx }
                        .padding(horizontal = 14.dp, vertical = 8.dp)
                ) {
                    Text(
                        text = "${range.first}–${range.last}",
                        style = MonoTabularStyle.copy(fontSize = 12.sp),
                        color = if (selected) TilesColors.OnPrimary else colors.onSurface
                    )
                }
            }
        }

        val currentRange = chapters[selectedChapter].toList()
        LazyVerticalGrid(
            columns = GridCells.Adaptive(minSize = 68.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            contentPadding = PaddingValues(bottom = 24.dp),
            modifier = Modifier.fillMaxSize()
        ) {
            items(currentRange) { lvl ->
                val record = comboMap[lvl]
                val isUnlocked = lvl <= latestUnlocked
                val isCurrent = lvl == latestUnlocked
                val isBoss = lvl % 50 == 0

                val bg = when {
                    isCurrent -> TilesColors.Primary.copy(alpha = 0.2f)
                    isBoss && isUnlocked -> TilesColors.Warning.copy(alpha = 0.16f)
                    isUnlocked -> colors.surfaceContainer
                    else -> colors.surfaceContainerLow
                }
                val border = when {
                    isCurrent -> TilesColors.Primary
                    isBoss -> TilesColors.Warning
                    else -> colors.outlineVariant
                }

                Column(
                    modifier = Modifier
                        .aspectRatio(1f)
                        .clip(RoundedCornerShape(14.dp))
                        .background(bg)
                        .border(if (isCurrent || isBoss) 1.5.dp else 1.dp, border, RoundedCornerShape(14.dp))
                        .clickable(enabled = isUnlocked) { onSelectLevel(lvl, isBoss) }
                        .padding(6.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    if (!isUnlocked) {
                        Icon(
                            imageVector = Icons.Rounded.Lock,
                            contentDescription = "Locked",
                            tint = colors.outline,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = lvl.toString(),
                            style = MonoTabularStyle.copy(fontSize = 12.sp),
                            color = colors.outline
                        )
                    } else {
                        if (isBoss) {
                            Icon(
                                imageVector = Icons.Rounded.Bolt,
                                contentDescription = "Boss",
                                tint = TilesColors.Warning,
                                modifier = Modifier.size(14.dp)
                            )
                        }
                        Text(
                            text = lvl.toString(),
                            style = MonoTabularStyle.copy(fontSize = 16.sp),
                            color = colors.onSurface
                        )
                        Spacer(Modifier.height(4.dp))
                        StarRow(stars = record?.stars ?: 0, starSize = 12.dp)
                    }
                }
            }
        }
    }
}
