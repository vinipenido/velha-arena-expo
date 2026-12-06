import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GameBoard } from '../components/GameBoard';
import { useAuth } from '../contexts/AuthContext';
import {
  cancelWaitingMatch,
  makeMultiplayerMove,
  startNextMultiplayerRound,
  subscribeMatch,
  syncMultiplayerRoundOutcome,
} from '../services/multiplayerService';
import { COLORS } from '../theme/colors';
import { MultiplayerMatch, PlayerSymbol } from '../types';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';
import { MULTIPLAYER_WIN_POINTS } from '../utils/gameLogic';
import { MultiplayerStackParamList } from './MultiplayerLobbyScreen';

type Props = NativeStackScreenProps<MultiplayerStackParamList, 'MultiplayerGame'>;

export function MultiplayerGameScreen({ route, navigation }: Props) {
  const { matchId } = route.params;
  const { user } = useAuth();
  const [match, setMatch] = useState<MultiplayerMatch | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingMove, setSubmittingMove] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeMatch(
      matchId,
      (updatedMatch) => {
        setMatch(updatedMatch);
        setLoading(false);
      },
      (error) => {
        setErrorMessage(getFirebaseErrorMessage(error));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [matchId]);

  useEffect(() => {
    if (!match || !user) return;
    if (match.status !== 'finished') return;

    const scoreKey = `${match.roundNumber}_${user.uid}`;
    if (match.scoredBy.includes(scoreKey)) return;

    void syncMultiplayerRoundOutcome(match.id, user.uid).catch((err) => {
      setErrorMessage(getFirebaseErrorMessage(err));
    });
  }, [match, user]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Conectando à partida...</Text>
      </View>
    );
  }

  if (!match) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Sala não encontrada</Text>
        <Text style={styles.loadingText}>
          Esta sala pode ter sido cancelada pelo criador.
        </Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryButtonText}>Voltar ao Lobby</Text>
        </Pressable>
      </View>
    );
  }

  const mySymbol: PlayerSymbol | null =
    match.playerX.uid === user?.uid
      ? 'X'
      : match.playerO?.uid === user?.uid
      ? 'O'
      : null;

  const isMyTurn =
    match.status === 'playing' &&
    mySymbol !== null &&
    match.currentTurn === mySymbol;

  const opponentName =
    mySymbol === 'X'
      ? match.playerO?.name ?? 'Oponente'
      : match.playerX.name;

  async function handleCellPress(index: number) {
    if (!user || !isMyTurn || submittingMove) return;
    setErrorMessage(null);
    setSubmittingMove(true);
    try {
      await makeMultiplayerMove(match!.id, user.uid, index);
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    } finally {
      setSubmittingMove(false);
    }
  }

  async function handleNextRound() {
    if (!user || submittingMove) return;
    setErrorMessage(null);
    setSubmittingMove(true);
    try {
      await startNextMultiplayerRound(match!.id, user.uid);
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    } finally {
      setSubmittingMove(false);
    }
  }

  async function handleCancelWaitingRoom() {
    if (!user) return;
    try {
      await cancelWaitingMatch(match!.id, user.uid);
      navigation.goBack();
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    }
  }

  function renderStatusBanner() {
    if (match!.status === 'waiting') {
      return (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Aguardando oponente entrar...</Text>
          <Text style={styles.bannerSubtitle}>
            Compartilhe o código abaixo para outro jogador entrar na sala:
          </Text>
          <Text style={styles.bigCode}>{match!.code}</Text>
        </View>
      );
    }

    if (match!.status === 'finished') {
      if (match!.winner === 'draw') {
        return (
          <View style={[styles.banner, styles.bannerDraw]}>
            <Text style={styles.bannerTitle}>
              Empate na Rodada #{match!.roundNumber}!
            </Text>
            <Text style={styles.bannerSubtitle}>
              Iniciem a próxima partida para continuar a série.
            </Text>
          </View>
        );
      }

      const iWon = match!.winner === mySymbol;
      return (
        <View
          style={[
            styles.banner,
            iWon ? styles.bannerWin : styles.bannerLoss,
          ]}
        >
          <Text style={styles.bannerTitle}>
            {iWon
              ? `Você venceu a Rodada #${match!.roundNumber}!`
              : `${opponentName} venceu a Rodada #${match!.roundNumber}`}
          </Text>
          <Text style={styles.bannerSubtitle}>
            {iWon
              ? `+${MULTIPLAYER_WIN_POINTS} pontos adicionados ao seu ranking!`
              : 'Peça revanche para jogar a próxima partida.'}
          </Text>
        </View>
      );
    }

    return (
      <View
        style={[
          styles.banner,
          isMyTurn ? styles.bannerMyTurn : styles.bannerWaitTurn,
        ]}
      >
        <Text style={styles.bannerTitle}>
          {isMyTurn
            ? `Sua vez! Jogue com ${mySymbol}`
            : `Aguardando a vez de ${opponentName}...`}
        </Text>
        <Text style={styles.bannerSubtitle}>
          Rodada #{match!.roundNumber} • Sala {match!.code}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.playersCard}>
        <View style={styles.playerCol}>
          <Text style={[styles.symbolTag, { color: COLORS.playerX }]}>X</Text>
          <Text style={styles.playerName} numberOfLines={1}>
            {match.playerX.name}
            {mySymbol === 'X' ? ' (Você)' : ''}
          </Text>
          <Text style={styles.playerScore}>{match.seriesScore.X}</Text>
        </View>

        <View style={styles.vsCol}>
          <Text style={styles.roundTag}>Rodada #{match.roundNumber}</Text>
          <Text style={styles.vsText}>VS</Text>
          <Text style={styles.drawsText}>
            {match.seriesScore.draws} empates
          </Text>
        </View>

        <View style={styles.playerCol}>
          <Text style={[styles.symbolTag, { color: COLORS.playerO }]}>O</Text>
          <Text style={styles.playerName} numberOfLines={1}>
            {match.playerO
              ? `${match.playerO.name}${mySymbol === 'O' ? ' (Você)' : ''}`
              : 'Aguardando...'}
          </Text>
          <Text style={styles.playerScore}>{match.seriesScore.O}</Text>
        </View>
      </View>

      {renderStatusBanner()}

      <GameBoard
        board={match.board}
        winningLine={match.winningLine}
        disabled={!isMyTurn || submittingMove}
        onCellPress={handleCellPress}
      />

      {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

      {match.status === 'finished' && (
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && { opacity: 0.85 },
            submittingMove && { opacity: 0.6 },
          ]}
          onPress={handleNextRound}
          disabled={submittingMove}
        >
          {submittingMove ? (
            <ActivityIndicator color={COLORS.background} />
          ) : (
            <Text style={styles.primaryButtonText}>
              Próxima Partida (Rodada #{match.roundNumber + 1})
            </Text>
          )}
        </Pressable>
      )}

      {match.status === 'waiting' && match.playerX.uid === user?.uid && (
        <Pressable
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && { opacity: 0.85 },
          ]}
          onPress={handleCancelWaitingRoom}
        >
          <Text style={styles.cancelButtonText}>Cancelar Sala</Text>
        </Pressable>
      )}

      <Pressable
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backButtonText}>Voltar para o Lobby</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    paddingBottom: 32,
  },
  playersCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 16,
    alignItems: 'center',
  },
  playerCol: {
    flex: 1,
    alignItems: 'center',
  },
  vsCol: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  symbolTag: {
    fontSize: 22,
    fontWeight: '900',
  },
  playerName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  playerScore: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  roundTag: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  vsText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '800',
    marginVertical: 2,
  },
  drawsText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  banner: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    alignItems: 'center',
    marginBottom: 18,
  },
  bannerMyTurn: {
    backgroundColor: COLORS.highlightBg,
    borderColor: COLORS.primary,
  },
  bannerWaitTurn: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.warning,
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
    textAlign: 'center',
  },
  bannerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  bigCode: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 4,
    marginTop: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  primaryButtonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '800',
  },
  cancelButton: {
    backgroundColor: '#3F1D2B',
    borderColor: COLORS.danger,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 20,
  },
  cancelButtonText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 10,
  },
  backButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
