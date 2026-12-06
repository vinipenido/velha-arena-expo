import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { BoardState } from '../types';

interface GameBoardProps {
  board: BoardState;
  winningLine: number[] | null;
  disabled: boolean;
  onCellPress: (index: number) => void;
}

export function GameBoard({
  board,
  winningLine,
  disabled,
  onCellPress,
}: GameBoardProps) {
  return (
    <View style={styles.board}>
      {board.map((cell, index) => {
        const isWinningCell = winningLine?.includes(index) ?? false;
        const canPress = !disabled && cell === null;

        return (
          <Pressable
            key={index}
            onPress={() => onCellPress(index)}
            disabled={!canPress}
            style={({ pressed }) => [
              styles.cell,
              isWinningCell && styles.winningCell,
              pressed && canPress && styles.pressedCell,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Casa ${index + 1}${cell ? `, marcada com ${cell}` : ', vazia'}`}
          >
            <Text
              style={[
                styles.symbol,
                cell === 'X' ? styles.symbolX : styles.symbolO,
              ]}
            >
              {cell ?? ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    width: 300,
    height: 300,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.border,
    borderRadius: 16,
    padding: 6,
    gap: 6,
    alignSelf: 'center',
  },
  cell: {
    width: '31.9%',
    height: '31.9%',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  winningCell: {
    backgroundColor: COLORS.winCellBg,
    borderColor: COLORS.winCellBorder,
    borderWidth: 2,
  },
  pressedCell: {
    backgroundColor: COLORS.surfaceElevated,
  },
  symbol: {
    fontSize: 48,
    fontWeight: '800',
  },
  symbolX: {
    color: COLORS.playerX,
  },
  symbolO: {
    color: COLORS.playerO,
  },
});
