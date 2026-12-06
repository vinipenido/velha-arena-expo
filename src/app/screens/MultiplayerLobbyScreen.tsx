import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import {
  createMultiplayerMatch,
  joinMatchByCode,
  joinMatchById,
  subscribeMyMatches,
  subscribeOpenMatches,
} from '../services/multiplayerService';
import { COLORS } from '../theme/colors';
import { MultiplayerMatch } from '../types';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';

export type MultiplayerStackParamList = {
  MultiplayerLobby: undefined;
  MultiplayerGame: { matchId: string };
};

type Props = NativeStackScreenProps<MultiplayerStackParamList, 'MultiplayerLobby'>;

export function MultiplayerLobbyScreen({ navigation }: Props) {
  const { user, profile } = useAuth();
  const [roomCode, setRoomCode] = useState('');
  const [openMatches, setOpenMatches] = useState<MultiplayerMatch[]>([]);
  const [myMatches, setMyMatches] = useState<MultiplayerMatch[]>([]);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const unsubOpen = subscribeOpenMatches(
      (matches) => {
        setOpenMatches(matches.filter((m) => m.playerX.uid !== user.uid));
      },
      (err) => setErrorMessage(getFirebaseErrorMessage(err))
    );

    const unsubMy = subscribeMyMatches(
      user.uid,
      (matches) => setMyMatches(matches),
      (err) => setErrorMessage(getFirebaseErrorMessage(err))
    );

    return () => {
      unsubOpen();
      unsubMy();
    };
  }, [user]);

  const currentPlayer = user
    ? { uid: user.uid, name: profile?.name || user.displayName || 'Jogador' }
    : null;

  async function handleCreateMatch() {
    if (!currentPlayer) return;
    setErrorMessage(null);
    setCreating(true);
    try {
      const { id } = await createMultiplayerMatch(currentPlayer);
      navigation.navigate('MultiplayerGame', { matchId: id });
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinByCode() {
    if (!currentPlayer) return;
    setErrorMessage(null);
    setJoining(true);
    try {
      const matchId = await joinMatchByCode(roomCode, currentPlayer);
      setRoomCode('');
      navigation.navigate('MultiplayerGame', { matchId });
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    } finally {
      setJoining(false);
    }
  }

  async function handleJoinRoom(matchId: string) {
    if (!currentPlayer) return;
    setErrorMessage(null);
    setJoining(true);
    try {
      await joinMatchById(matchId, currentPlayer);
      navigation.navigate('MultiplayerGame', { matchId });
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    } finally {
      setJoining(false);
    }
  }

  function describeMyMatchStatus(match: MultiplayerMatch): {
    label: string;
    highlight: boolean;
  } {
    if (match.status === 'waiting') {
      return { label: 'Aguardando oponente', highlight: false };
    }
    if (match.status === 'finished') {
      return { label: 'Rodada finalizada (Revanche)', highlight: false };
    }
    const mySymbol = match.playerX.uid === user?.uid ? 'X' : 'O';
    if (match.currentTurn === mySymbol) {
      return { label: 'Sua vez de jogar!', highlight: true };
    }
    return { label: 'Aguardando vez do oponente', highlight: false };
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>Multiplayer em Tempo Real</Text>
        <Text style={styles.heroSubtitle}>
          Crie uma sala ou entre em uma partida existente. Você pode jogar N
          partidas simultâneas ou em sequência contra outros usuários!
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.createButton,
            pressed && { opacity: 0.85 },
            creating && { opacity: 0.6 },
          ]}
          onPress={handleCreateMatch}
          disabled={creating}
        >
          {creating ? (
            <ActivityIndicator color={COLORS.background} />
          ) : (
            <Text style={styles.createButtonText}>+ Criar Nova Sala</Text>
          )}
        </Pressable>

        <View style={styles.codeRow}>
          <TextInput
            style={styles.codeInput}
            value={roomCode}
            onChangeText={(text) => setRoomCode(text.toUpperCase())}
            placeholder="Código da sala (ex: AB12CD)"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="characters"
            maxLength={6}
          />
          <Pressable
            style={({ pressed }) => [
              styles.joinCodeButton,
              pressed && { opacity: 0.85 },
              joining && { opacity: 0.6 },
            ]}
            onPress={handleJoinByCode}
            disabled={joining}
          >
            <Text style={styles.joinCodeText}>Entrar</Text>
          </Pressable>
        </View>

        {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
      </View>

      <Text style={styles.sectionTitle}>
        Minhas Partidas ({myMatches.length})
      </Text>
      {myMatches.length === 0 ? (
        <Text style={styles.emptyText}>
          Você ainda não participa de nenhuma partida multiplayer.
        </Text>
      ) : (
        myMatches.map((match) => {
          const isX = match.playerX.uid === user?.uid;
          const opponentName = isX
            ? match.playerO?.name ?? 'Aguardando...'
            : match.playerX.name;
          const statusInfo = describeMyMatchStatus(match);

          return (
            <Pressable
              key={match.id}
              style={({ pressed }) => [
                styles.matchCard,
                statusInfo.highlight && styles.matchCardHighlight,
                pressed && { opacity: 0.85 },
              ]}
              onPress={() =>
                navigation.navigate('MultiplayerGame', { matchId: match.id })
              }
            >
              <View style={styles.matchLeft}>
                <Text style={styles.matchTitle}>
                  vs {opponentName} • Sala {match.code}
                </Text>
                <Text
                  style={[
                    styles.matchStatus,
                    statusInfo.highlight && styles.matchStatusHighlight,
                  ]}
                >
                  {statusInfo.label}
                </Text>
                <Text style={styles.matchMeta}>
                  Rodada #{match.roundNumber} • Placar {match.seriesScore.X} x{' '}
                  {match.seriesScore.O}
                </Text>
              </View>
              <Text style={styles.openArrow}>Abrir ›</Text>
            </Pressable>
          );
        })
      )}

      <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
        Salas Abertas ({openMatches.length})
      </Text>
      {openMatches.length === 0 ? (
        <Text style={styles.emptyText}>
          Nenhuma sala aguardando jogador no momento. Crie uma nova acima!
        </Text>
      ) : (
        openMatches.map((match) => (
          <View key={match.id} style={styles.matchCard}>
            <View style={styles.matchLeft}>
              <Text style={styles.matchTitle}>
                Criada por {match.playerX.name}
              </Text>
              <Text style={styles.matchMeta}>Código: {match.code}</Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.enterRoomButton,
                pressed && { opacity: 0.85 },
              ]}
              onPress={() => void handleJoinRoom(match.id)}
              disabled={joining}
            >
              <Text style={styles.enterRoomText}>Jogar</Text>
            </Pressable>
          </View>
        ))
      )}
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
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 22,
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  createButtonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '800',
  },
  codeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  codeInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  joinCodeButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  joinCodeText: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 14,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    marginTop: 10,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: 10,
  },
  matchCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  matchCardHighlight: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.highlightBg,
  },
  matchLeft: {
    flex: 1,
    marginRight: 10,
  },
  matchTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  matchStatus: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  matchStatusHighlight: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  matchMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  openArrow: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  enterRoomButton: {
    backgroundColor: COLORS.success,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  enterRoomText: {
    color: COLORS.background,
    fontWeight: '800',
    fontSize: 13,
  },
});
