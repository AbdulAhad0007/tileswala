import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Cell, DragValidation, PlacedRect, PuzzleLevel, RectBounds } from '../engine/shikakuEngine';
import { useApp } from '../data/AppContext';
import { ACCENT_COLORS, BoardThemeSpec } from '../theme/themes';

interface Props {
  puzzle: PuzzleLevel;
  placedRects: PlacedRect[];
  dragStart: Cell | null;
  dragEnd: Cell | null;
  dragValidation: DragValidation | null;
  invalidFlashBounds: RectBounds | null;
  boardTheme: BoardThemeSpec;
  hapticsEnabled: boolean;
  onDragStart: (cell: Cell) => void;
  onDragMove: (cell: Cell) => void;
  onDragEnd: () => boolean | null;
}

const LockedTile: React.FC<{
  placed: PlacedRect;
  fillColor: string;
  cellPx: number;
  gapPx: number;
  fontSize: number;
  radius: number;
}> = ({ placed, fillColor, cellPx, gapPx, fontSize, radius }) => {
  const scale = useRef(new Animated.Value(0.88)).current;
  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [scale]);

  const left = placed.bounds.left * (cellPx + gapPx);
  const top = placed.bounds.top * (cellPx + gapPx);
  const width = (placed.bounds.right - placed.bounds.left + 1) * cellPx + (placed.bounds.right - placed.bounds.left) * gapPx;
  const height = (placed.bounds.bottom - placed.bounds.top + 1) * cellPx + (placed.bounds.bottom - placed.bounds.top) * gapPx;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        borderRadius: radius,
        backgroundColor: fillColor,
        borderWidth: 1.5,
        borderColor: 'rgba(21,24,32,0.22)',
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale }],
      }}
    >
      <Text style={{ fontSize, fontWeight: '700', color: ACCENT_COLORS.tileInk }}>{placed.clue.targetArea}</Text>
    </Animated.View>
  );
};

export const ShikakuBoard: React.FC<Props> = ({
  puzzle,
  placedRects,
  dragStart,
  dragEnd,
  dragValidation,
  invalidFlashBounds,
  boardTheme,
  hapticsEnabled,
  onDragStart,
  onDragMove,
  onDragEnd,
}) => {
  const { palette } = useApp();
  const { width: winW, height: winH } = useWindowDimensions();
  const boardOuterSize = Math.min(winW - 32, winH * 0.52, 520);
  const pad = 10;
  const n = puzzle.gridSize;
  const gap = n >= 10 ? 3 : n >= 6 ? 5 : 7;
  const innerSize = boardOuterSize - pad * 2;
  const cellPx = (innerSize - gap * (n - 1)) / n;
  const cellRadius = n >= 10 ? 4 : 8;
  const clueFontSize = n >= 10 ? 12 : n >= 6 ? 17 : n === 4 ? 22 : 26;

  const clueMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of puzzle.clues) {
      map.set(`${c.cell.row}_${c.cell.col}`, c.targetArea);
    }
    return map;
  }, [puzzle]);

  const lastCellRef = useRef<Cell | null>(null);
  const callbacksRef = useRef({ onDragStart, onDragMove, onDragEnd, hapticsEnabled });
  callbacksRef.current = { onDragStart, onDragMove, onDragEnd, hapticsEnabled };

  const [boardLayout, setBoardLayout] = useState({ width: innerSize });

  const offsetToCell = (x: number, y: number): Cell => {
    const step = cellPx + gap;
    const col = Math.max(0, Math.min(n - 1, Math.floor(x / step)));
    const row = Math.max(0, Math.min(n - 1, Math.floor(y / step)));
    return { row, col };
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const cell = offsetToCell(locationX, locationY);
          lastCellRef.current = cell;
          callbacksRef.current.onDragStart(cell);
          if (callbacksRef.current.hapticsEnabled) {
            Haptics.selectionAsync().catch(() => {});
          }
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const cell = offsetToCell(locationX, locationY);
          const prev = lastCellRef.current;
          if (!prev || prev.row !== cell.row || prev.col !== cell.col) {
            lastCellRef.current = cell;
            callbacksRef.current.onDragMove(cell);
            if (callbacksRef.current.hapticsEnabled) {
              Haptics.selectionAsync().catch(() => {});
            }
          }
        },
        onPanResponderRelease: () => {
          const res = callbacksRef.current.onDragEnd();
          lastCellRef.current = null;
          if (callbacksRef.current.hapticsEnabled) {
            if (res === true) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            } else if (res === false) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
            }
          }
        },
        onPanResponderTerminate: () => {
          callbacksRef.current.onDragEnd();
          lastCellRef.current = null;
        },
      }),
    [n, cellPx, gap]
  );

  const activeBounds: RectBounds | null =
    dragStart && dragEnd
      ? {
          top: Math.min(dragStart.row, dragEnd.row),
          left: Math.min(dragStart.col, dragEnd.col),
          bottom: Math.max(dragStart.row, dragEnd.row),
          right: Math.max(dragStart.col, dragEnd.col),
        }
      : null;

  const activeColor =
    dragValidation?.type === 'valid'
      ? ACCENT_COLORS.success
      : dragValidation?.type === 'invalid'
      ? ACCENT_COLORS.error
      : ACCENT_COLORS.primary;

  const renderOverlayBox = (bounds: RectBounds, borderColor: string, bg: string) => {
    const left = bounds.left * (cellPx + gap);
    const top = bounds.top * (cellPx + gap);
    const width = (bounds.right - bounds.left + 1) * cellPx + (bounds.right - bounds.left) * gap;
    const height = (bounds.bottom - bounds.top + 1) * cellPx + (bounds.bottom - bounds.top) * gap;
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left,
          top,
          width,
          height,
          borderRadius: cellRadius + 2,
          borderWidth: 2.5,
          borderColor,
          backgroundColor: bg,
        }}
      />
    );
  };

  return (
    <View
      style={[
        styles.boardContainer,
        {
          width: boardOuterSize,
          height: boardOuterSize,
          padding: pad,
          backgroundColor: boardTheme.boardBg,
          borderColor: palette.outlineVariant,
        },
      ]}
    >
      <View
        style={{ flex: 1, position: 'relative' }}
        onLayout={(e) => setBoardLayout({ width: e.nativeEvent.layout.width })}
        {...panResponder.panHandlers}
      >
        <View style={{ flex: 1, gap }}>
          {Array.from({ length: n }).map((_, r) => (
            <View key={r} style={{ flex: 1, flexDirection: 'row', gap }}>
              {Array.from({ length: n }).map((__, c) => {
                const clueVal = clueMap.get(`${r}_${c}`);
                return (
                  <View
                    key={c}
                    pointerEvents="none"
                    style={{
                      flex: 1,
                      borderRadius: cellRadius,
                      backgroundColor: clueVal !== undefined ? palette.surfaceContainerHigh : boardTheme.cellBg,
                      borderWidth: clueVal !== undefined ? 1.5 : 1,
                      borderColor: clueVal !== undefined ? palette.outline : boardTheme.cellBorder,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {clueVal !== undefined && (
                      <Text style={{ fontSize: clueFontSize, fontWeight: '700', color: palette.onSurface }}>
                        {clueVal}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {placedRects.map((p, idx) => (
          <LockedTile
            key={`${p.bounds.top}_${p.bounds.left}_${idx}`}
            placed={p}
            fillColor={boardTheme.tileColors[p.colorIndex % boardTheme.tileColors.length]}
            cellPx={cellPx}
            gapPx={gap}
            fontSize={clueFontSize}
            radius={cellRadius + 2}
          />
        ))}

        {activeBounds && renderOverlayBox(activeBounds, activeColor, `${activeColor}44`)}
        {invalidFlashBounds && renderOverlayBox(invalidFlashBounds, ACCENT_COLORS.error, `${ACCENT_COLORS.error}40`)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  boardContainer: {
    borderRadius: 18,
    borderWidth: 1,
    alignSelf: 'center',
  },
});
