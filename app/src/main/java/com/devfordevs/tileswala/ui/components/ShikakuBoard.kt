package com.devfordevs.tileswala.ui.components

import android.os.Build
import android.view.HapticFeedbackConstants
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.engine.Cell
import com.devfordevs.tileswala.engine.DragValidation
import com.devfordevs.tileswala.engine.PlacedRect
import com.devfordevs.tileswala.engine.PuzzleLevel
import com.devfordevs.tileswala.engine.RectBounds
import com.devfordevs.tileswala.ui.theme.BoardThemeSpec
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.TilesColors
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

@Composable
fun ShikakuBoard(
    puzzle: PuzzleLevel,
    placedRects: List<PlacedRect>,
    dragStart: Cell?,
    dragEnd: Cell?,
    dragValidation: DragValidation?,
    invalidFlashBounds: RectBounds?,
    boardTheme: BoardThemeSpec,
    hapticsEnabled: Boolean,
    onDragStart: (Cell) -> Unit,
    onDragMove: (Cell) -> Unit,
    onDragEnd: () -> Boolean?,
    modifier: Modifier = Modifier
) {
    val colors = LocalTilesColors.current
    val view = LocalView.current
    val n = puzzle.gridSize
    val gap: Dp = when {
        n >= 10 -> 3.dp
        n >= 6 -> 5.dp
        else -> 7.dp
    }
    val boardPadding: Dp = 10.dp
    val clueFontSize = when {
        n >= 10 -> 13.sp
        n >= 6 -> 18.sp
        n == 4 -> 22.sp
        else -> 26.sp
    }

    val clueMap = remember(puzzle) {
        puzzle.clues.associateBy { it.cell }
    }

    var lastHapticCell by remember { mutableStateOf<Cell?>(null) }

    BoxWithConstraints(
        modifier = modifier
            .fillMaxWidth()
            .aspectRatio(1f)
            .clip(RoundedCornerShape(18.dp))
            .background(boardTheme.boardBg)
            .border(1.dp, colors.outlineVariant, RoundedCornerShape(18.dp))
            .padding(boardPadding)
    ) {
        val density = LocalDensity.current
        val innerPx = with(density) { maxWidth.toPx() }
        val gapPx = with(density) { gap.toPx() }
        val cellPx = (innerPx - gapPx * (n - 1)) / n.toFloat()

        fun offsetToCell(x: Float, y: Float): Cell {
            val step = cellPx + gapPx
            val col = (x / step).toInt().coerceIn(0, n - 1)
            val row = (y / step).toInt().coerceIn(0, n - 1)
            return Cell(row, col)
        }

        // Base grid cells + gesture detector
        Box(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(puzzle, placedRects, hapticsEnabled) {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        val startCell = offsetToCell(down.position.x, down.position.y)
                        lastHapticCell = startCell
                        onDragStart(startCell)
                        if (hapticsEnabled) {
                            view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                        }

                        var pointerId = down.id
                        while (true) {
                            val event = awaitPointerEvent()
                            val change = event.changes.firstOrNull { it.id == pointerId }
                                ?: event.changes.firstOrNull()
                            if (change == null || !change.pressed) {
                                val result = onDragEnd()
                                if (hapticsEnabled) {
                                    when (result) {
                                        true -> {
                                            val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                                HapticFeedbackConstants.CONFIRM
                                            } else {
                                                HapticFeedbackConstants.CONTEXT_CLICK
                                            }
                                            view.performHapticFeedback(code)
                                        }
                                        false -> {
                                            val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                                HapticFeedbackConstants.REJECT
                                            } else {
                                                HapticFeedbackConstants.LONG_PRESS
                                            }
                                            view.performHapticFeedback(code)
                                        }
                                        null -> Unit
                                    }
                                }
                                lastHapticCell = null
                                break
                            }
                            change.consume()
                            val currentCell = offsetToCell(change.position.x, change.position.y)
                            if (currentCell != lastHapticCell) {
                                lastHapticCell = currentCell
                                onDragMove(currentCell)
                                if (hapticsEnabled) {
                                    view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                                }
                            }
                        }
                    }
                }
        ) {
            // 1. Base N x N Grid
            Column(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(gap)
            ) {
                for (r in 0 until n) {
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(gap)
                    ) {
                        for (c in 0 until n) {
                            val clue = clueMap[Cell(r, c)]
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxSize()
                                    .clip(RoundedCornerShape(if (n >= 10) 4.dp else 8.dp))
                                    .background(if (clue != null) colors.surfaceContainerHigh else boardTheme.cellBg)
                                    .border(
                                        width = if (clue != null) 1.5.dp else 1.dp,
                                        color = if (clue != null) colors.outline else boardTheme.cellBorder,
                                        shape = RoundedCornerShape(if (n >= 10) 4.dp else 8.dp)
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                if (clue != null) {
                                    Text(
                                        text = clue.targetArea.toString(),
                                        fontSize = clueFontSize,
                                        fontWeight = FontWeight.Bold,
                                        color = colors.onSurface
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // 2. Locked Pastel Rectangles Overlay
            placedRects.forEach { placed ->
                val fillColor = boardTheme.tileColors[placed.colorIndex % boardTheme.tileColors.size]
                LockedTileOverlay(
                    placed = placed,
                    fillColor = fillColor,
                    cellPx = cellPx,
                    gapPx = gapPx,
                    clueFontSize = clueFontSize,
                    cornerRadius = if (n >= 10) 6.dp else 10.dp
                )
            }

            // 3. Active Finger-Drag Selection Overlay
            if (dragStart != null && dragEnd != null) {
                val activeBounds = RectBounds(
                    top = min(dragStart.row, dragEnd.row),
                    left = min(dragStart.col, dragEnd.col),
                    bottom = max(dragStart.row, dragEnd.row),
                    right = max(dragStart.col, dragEnd.col)
                )
                val borderColor = when (dragValidation) {
                    is DragValidation.Valid -> TilesColors.Success
                    is DragValidation.Invalid -> TilesColors.Error
                    else -> TilesColors.Primary
                }
                val bgColor = borderColor.copy(alpha = 0.28f)
                SelectionBoxOverlay(
                    bounds = activeBounds,
                    cellPx = cellPx,
                    gapPx = gapPx,
                    bgColor = bgColor,
                    borderColor = borderColor,
                    cornerRadius = if (n >= 10) 6.dp else 10.dp
                )
            }

            // 4. Invalid Flash Overlay
            if (invalidFlashBounds != null) {
                SelectionBoxOverlay(
                    bounds = invalidFlashBounds,
                    cellPx = cellPx,
                    gapPx = gapPx,
                    bgColor = TilesColors.Error.copy(alpha = 0.25f),
                    borderColor = TilesColors.Error,
                    cornerRadius = if (n >= 10) 6.dp else 10.dp
                )
            }
        }
    }
}

@Composable
private fun LockedTileOverlay(
    placed: PlacedRect,
    fillColor: Color,
    cellPx: Float,
    gapPx: Float,
    clueFontSize: androidx.compose.ui.unit.TextUnit,
    cornerRadius: Dp
) {
    val density = LocalDensity.current
    val scale = remember(placed.bounds) { Animatable(0.90f) }

    LaunchedEffect(placed.bounds) {
        scale.animateTo(
            targetValue = 1.0f,
            animationSpec = spring(
                dampingRatio = 0.55f,
                stiffness = Spring.StiffnessMedium
            )
        )
    }

    val xPx = placed.bounds.left * (cellPx + gapPx)
    val yPx = placed.bounds.top * (cellPx + gapPx)
    val wPx = placed.bounds.width * cellPx + (placed.bounds.width - 1) * gapPx
    val hPx = placed.bounds.height * cellPx + (placed.bounds.height - 1) * gapPx

    val wDp = with(density) { wPx.toDp() }
    val hDp = with(density) { hPx.toDp() }

    Box(
        modifier = Modifier
            .offset { IntOffset(xPx.roundToInt(), yPx.roundToInt()) }
            .size(wDp, hDp)
            .scale(scale.value)
            .clip(RoundedCornerShape(cornerRadius))
            .background(fillColor)
            .border(1.5.dp, TilesColors.TileInk.copy(alpha = 0.2f), RoundedCornerShape(cornerRadius)),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = placed.clue.targetArea.toString(),
            fontSize = clueFontSize,
            fontWeight = FontWeight.Bold,
            color = TilesColors.TileInk
        )
    }
}

@Composable
private fun SelectionBoxOverlay(
    bounds: RectBounds,
    cellPx: Float,
    gapPx: Float,
    bgColor: Color,
    borderColor: Color,
    cornerRadius: Dp
) {
    val density = LocalDensity.current
    val xPx = bounds.left * (cellPx + gapPx)
    val yPx = bounds.top * (cellPx + gapPx)
    val wPx = bounds.width * cellPx + (bounds.width - 1) * gapPx
    val hPx = bounds.height * cellPx + (bounds.height - 1) * gapPx

    val wDp = with(density) { wPx.toDp() }
    val hDp = with(density) { hPx.toDp() }

    Box(
        modifier = Modifier
            .offset { IntOffset(xPx.roundToInt(), yPx.roundToInt()) }
            .size(wDp, hDp)
            .clip(RoundedCornerShape(cornerRadius))
            .background(bgColor)
            .border(2.5.dp, borderColor, RoundedCornerShape(cornerRadius))
    )
}
