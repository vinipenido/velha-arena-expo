import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GameBoard } from '../components/GameBoard';
import { useAuth } from '../contexts/AuthContext';
import { recordSinglePlayerResult } from '../services/authService';
import { COLORS } from '../theme/colors';
import { BoardState, Difficulty, MatchWinner } from '../types';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';
import {
  chooseCpuMove,
  createEmptyBoard,
  DIFFICULTY_LABELS,
  DIFFICULTY_POINTS,
  evaluateBoard,
} from '../utils/gameLogic';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export function SinglePlayerScreen() {
  const { user, profile } = useAuth();
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [board, setBoard] = useState<BoardState>(createEmptyBoard);
  const [isCpuTurn, setIsCpuTurn] = useState(false);
  const [winner, setWinner] = useState<MatchWinner>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [sessionStats, setSessionStats] = useState({ wins: 0, draws: 0, losses: 0 });
  const [savingScore, setSavingScore] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const cpuTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (cpuTimerRef.current) {
        clearTimeout(cpuTimerRef.current);
      }
    };
  }, []);

  async function finalizeRound(roundWinner: Exclude<MatchWinner, null>) {
    if (!user) return;

    const outcome =
      roundWinner === 'X' ? 'win' : roundWinner === 'O' ? 'loss' : 'draw';
    const points = outcome === 'win' ? DIFFICULTY_POINTS[difficulty] : 0;

    setSessionStats((prev) => ({
      wins: prev.wins + (outcome === 'win' ? 1 : 0),
      draws: prev.draws + (outcome === 'draw' ? 1 : 0),
      losses: prev.losses + (outcome === 'loss' ? 1 : 0),
    }));

    setSavingScore(true);
    setStatusNote(null);
    try {
      await recordSinglePlayerResult(user.uid, outcome, points);
      if (outcome === 'win') {
        setStatusNote(`+${points} pontos salvos no Firebase!`);
      }
    } catch (error) {
      setStatusNote(getFirebaseErrorMessage(error));
    } finally {
      setSavingScore(false);
    }
  }

  function handleCellPress(index: number) {
    if (winner !== null || isCpuTurn || board[index] !== null) return;

    const afterHuman = [...board];
    afterHuman[index] = 'X';
    setBoard(afterHuman);

    const humanResult = evaluateBoard(afterHuman);
    if (humanResult.winner !== null) {
      setWinner(humanResult.winner);
      setWinningLine(humanResult.winningLine);
      void finalizeRound(humanResult.winner);
      return;
    }

    setIsCpuTurn(true);
    cpuTimerRef.current = setTimeout(() => {
      const cpuMove = chooseCpuMove(afterHuman, 'O', difficulty);
      if (cpuMove === null) {
        setIsCpuTurn(false);
        return;
      }

      const afterCpu = [...afterHuman];
      afterCpu[cpuMove] = 'O';
      setBoard(afterCpu);
      setIsCpuTurn(false);

      const cpuResult = evaluateBoard(afterCpu);
      if (cpuResult.winner !== null) {
        setWinner(cpuResult.winner);
        setWinningLine(cpuResult.winningLine);
        void finalizeRound(cpuResult.winner);
      }
    }, 400);
  }

  function resetMatch(nextDifficulty?: Difficulty) {
    if (cpuTimerRef.current) {
      clearTimeout(cpuTimerRef.current);
      cpuTimerRef.current = null;
    }
    if (nextDifficulty) {
      setDifficulty(nextDifficulty);
    }
    setBoard(createEmptyBoard());
    setIsCpuTurn(false);
    setWinner(null);
    setWinningLine(null);
    setStatusNote(null);
  }

  function renderTurnBanner() {
    if (winner === 'X') {
      return (
        <View style={[styles.banner, styles.bannerWin]}>
          <Text style={styles.bannerTitle}>Você venceu o computador!</Text>
          <Text style={styles.bannerSubtitle}>
            +{DIFFICULTY_POINTS[difficulty]} pontos por vitória no nível{' '}
            {DIFFICULTY_LABELS[difficulty]}
          </Text>
        </View>
      );
    }

    if (winner === 'O') {
      return (
        <View style={[styles.banner, styles.bannerLoss]}>
          <Text style={styles.bannerTitle}>Computador venceu!</Text>
          <Text style={styles.bannerSubtitle}>Tente novamente na próxima rodada.</Text>
        </View>
      );
    }

    if (winner === 'draw') {
      return (
        <View style={[styles.banner, styles.bannerDraw]}>
          <Text style={styles.bannerTitle}>Empate!</Text>
          <Text style={styles.bannerSubtitle}>Ninguém pontuou nesta rodada.</Text>
        </View>
      );
    }

    return (
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>
          {isCpuTurn ? 'Computador (O) está jogando...' : 'Sua vez! Jogue com X'}
        </Text>
        <Text style={styles.bannerSubtitle}>
          Vença para ganhar +{DIFFICULTY_POINTS[difficulty]} pontos no ranking
        </Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.profileStrip}>
        <View>
          <Text style={styles.greeting}>Olá, {profile?.name ?? 'Jogador'}</Text>
          <Text style={styles.statsLine}>
            {profile?.wins ?? 0} vitórias em {profile?.gamesPlayed ?? 0} partidas
          </Text>
        </View>
        <View style={styles.scorePill}>
          <Text style={styles.scoreValue}>{profile?.score ?? 0}</Text>
          <Text style={styles.scoreLabel}>pts</Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>Dificuldade contra a IA</Text>
      <View style={styles.difficultyRow}>
        {DIFFICULTIES.map((level) => {
          const active = difficulty === level;
          return (
            <Pressable
              key={level}
              onPress={() => resetMatch(level)}
              style={[
                styles.difficultyChip,
                active && styles.difficultyChipActive,
              ]}
            >
              <Text
                style={[
                  styles.difficultyText,
                  active && styles.difficultyTextActive,
                ]}
              >
                {DIFFICULTY_LABELS[level]} (+{DIFFICULTY_POINTS[level]})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {renderTurnBanner()}

      <GameBoard
        board={board}
        winningLine={winningLine}
        disabled={winner !== null || isCpuTurn}
        onCellPress={handleCellPress}
      />

      <View style={styles.footerInfo}>
        {savingScore && (
          <View style={styles.savingRow}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.savingText}>Salvando pontuação no Firestore...</Text>
          </View>
        )}
        {!savingScore && statusNote && (
          <Text style={styles.statusNote}>{statusNote}</Text>
        )}
      </View>

      <View style={styles.sessionBox}>
        <View style={styles.sessionItem}>
          <Text style={[styles.sessionNum, { color: COLORS.playerX }]}>
            {sessionStats.wins}
          </Text>
          <Text style={styles.sessionLabel}>Você</Text>
        </View>
        <View style={styles.sessionItem}>
          <Text style={[styles.sessionNum, { color: COLORS.textSecondary }]}>
            {sessionStats.draws}
          </Text>
          <Text style={styles.sessionLabel}>Empates</Text>
        </View>
        <View style={styles.sessionItem}>
          <Text style={[styles.sessionNum, { color: COLORS.playerO }]}>
            {sessionStats.losses}
          </Text>
          <Text style={styles.sessionLabel}>CPU</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.resetButton,
          pressed && { opacity: 0.85 },
        ]}
        onPress={() => resetMatch()}
      >
        <Text style={styles.resetButtonText}>
          {winner !== null ? 'Jogar Novamente' : 'Reiniciar Partida'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    paddingBottom: 32,
  },
  profileStrip: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greeting: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  statsLine: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  scorePill: {
    backgroundColor: COLORS.highlightBg,
    borderColor: COLORS.highlightBorder,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  scoreValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  scoreLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  difficultyChip: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  difficultyChipActive: {
    backgroundColor: COLORS.highlightBg,
    borderColor: COLORS.primary,
  },
  difficultyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  difficultyTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  banner: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginBottom: 18,
  },
  bannerWin: {
    backgroundColor: '#14532D',
    borderColor: COLORS.success,
  },
  bannerLoss: {
    backgroundColor: '#450A0A',
    borderColor: COLORS.danger,
  },
  bannerDraw: {
    backgroundColor: '#451A03',
    borderColor: COLORS.warning,
  },
  bannerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  footerInfo: {
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  savingText: {
    color: COLORS.primary,
    fontSize: 13,
  },
  statusNote: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: '600',
  },
  sessionBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  sessionItem: {
    flex: 1,
    alignItems: 'center',
  },
  sessionNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  sessionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  resetButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  resetButtonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '700',
  },
});
