import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { logoutUser } from '../services/authService';
import { fetchRankingOnce, subscribeRanking } from '../services/rankingService';
import { COLORS } from '../theme/colors';
import { RankedUser, RankingWindowResult } from '../types';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';

export function RankingScreen() {
  const { user, profile } = useAuth();
  const [ranking, setRanking] = useState<RankingWindowResult>({
    entries: [],
    totalPlayers: 0,
    currentUserPosition: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const unsubscribe = subscribeRanking(
      user.uid,
      (result) => {
        setRanking(result);
        setErrorMessage(null);
        setLoading(false);
      },
      (error) => {
        setErrorMessage(getFirebaseErrorMessage(error));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  async function handleRefresh() {
    if (!user) return;
    setRefreshing(true);
    try {
      const result = await fetchRankingOnce(user.uid);
      setRanking(result);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(getFirebaseErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }

  function renderItem({ item }: { item: RankedUser }) {
    const isTop3 = item.position <= 3;

    return (
      <View
        style={[
          styles.row,
          item.isCurrentUser && styles.currentUserRow,
        ]}
      >
        <View
          style={[
            styles.positionBadge,
            isTop3 && styles.topPositionBadge,
            item.isCurrentUser && styles.currentPositionBadge,
          ]}
        >
          <Text
            style={[
              styles.positionText,
              isTop3 && styles.topPositionText,
              item.isCurrentUser && styles.currentPositionText,
            ]}
          >
            #{item.position}
          </Text>
        </View>

        <View style={styles.playerInfo}>
          <View style={styles.nameLine}>
            <Text
              style={[
                styles.playerName,
                item.isCurrentUser && styles.currentPlayerName,
              ]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {item.isCurrentUser && (
              <View style={styles.youTag}>
                <Text style={styles.youTagText}>Você</Text>
              </View>
            )}
          </View>
          <Text style={styles.playerSub}>
            {item.wins}V • {item.draws}E • {item.losses}D
          </Text>
        </View>

        <View style={styles.pointsBox}>
          <Text
            style={[
              styles.pointsValue,
              item.isCurrentUser && styles.currentPointsValue,
            ]}
          >
            {item.score}
          </Text>
          <Text style={styles.pointsUnit}>pts</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryLeft}>
          <Text style={styles.summaryLabel}>Sua colocação</Text>
          <Text style={styles.summaryPosition}>
            {ranking.currentUserPosition
              ? `#${ranking.currentUserPosition} de ${ranking.totalPlayers}`
              : 'Sem posição'}
          </Text>
          <Text style={styles.summarySub}>
            {profile?.name} • {profile?.score ?? 0} pontos
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && { opacity: 0.8 },
          ]}
          onPress={() => void logoutUser()}
        >
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </View>

      <Text style={styles.windowHint}>
        Exibindo até 4 jogadores acima, você (destacado) e 4 abaixo — mínimo de 9
        posições quando disponíveis.
      </Text>

      {errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={ranking.entries}
          keyExtractor={(item) => item.uid}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              Nenhum jogador pontuou ainda. Jogue uma partida para aparecer no ranking!
            </Text>
          }
          ListFooterComponent={
            ranking.totalPlayers > 0 && ranking.totalPlayers < 9 ? (
              <Text style={styles.fewPlayersNote}>
                Atualmente há {ranking.totalPlayers} jogador(es) no Firestore. Cadastre
                e jogue com pelo menos 9 usuários para visualizar a janela completa de 9
                posições.
              </Text>
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    paddingBottom: 0,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLeft: {
    flex: 1,
    paddingRight: 12,
  },
  summaryLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  summaryPosition: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  summarySub: {
    color: COLORS.text,
    fontSize: 13,
    marginTop: 2,
  },
  logoutButton: {
    backgroundColor: '#3F1D2B',
    borderColor: COLORS.danger,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  windowHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: 12,
    lineHeight: 17,
  },
  errorBox: {
    backgroundColor: '#450A0A',
    borderColor: COLORS.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: '#FECACA',
    fontSize: 13,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 28,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  currentUserRow: {
    backgroundColor: COLORS.highlightBg,
    borderColor: COLORS.highlightBorder,
    borderWidth: 2,
  },
  positionBadge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  topPositionBadge: {
    borderColor: COLORS.warning,
  },
  currentPositionBadge: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  positionText: {
    color: COLORS.text,
    fontWeight: '800',
    fontSize: 14,
  },
  topPositionText: {
    color: COLORS.warning,
  },
  currentPositionText: {
    color: COLORS.background,
  },
  playerInfo: {
    flex: 1,
    marginRight: 8,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  currentPlayerName: {
    color: COLORS.primary,
  },
  youTag: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  youTagText: {
    color: COLORS.background,
    fontSize: 11,
    fontWeight: '800',
  },
  playerSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  pointsBox: {
    alignItems: 'flex-end',
  },
  pointsValue: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  currentPointsValue: {
    color: COLORS.primary,
  },
  pointsUnit: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  emptyText: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  fewPlayersNote: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 18,
  },
});
