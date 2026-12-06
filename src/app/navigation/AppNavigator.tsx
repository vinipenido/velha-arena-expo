import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { AuthStackParamList, LoginScreen } from '../screens/LoginScreen';
import { MultiplayerGameScreen } from '../screens/MultiplayerGameScreen';
import {
  MultiplayerLobbyScreen,
  MultiplayerStackParamList,
} from '../screens/MultiplayerLobbyScreen';
import { RankingScreen } from '../screens/RankingScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SinglePlayerScreen } from '../screens/SinglePlayerScreen';
import { COLORS } from '../theme/colors';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MultiplayerStack = createNativeStackNavigator<MultiplayerStackParamList>();
const MainTabs = createBottomTabNavigator();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.border,
    primary: COLORS.primary,
  },
};

function MultiplayerNavigator() {
  return (
    <MultiplayerStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <MultiplayerStack.Screen
        name="MultiplayerLobby"
        component={MultiplayerLobbyScreen}
        options={{ title: 'Multiplayer' }}
      />
      <MultiplayerStack.Screen
        name="MultiplayerGame"
        component={MultiplayerGameScreen}
        options={{ title: 'Partida Online' }}
      />
    </MultiplayerStack.Navigator>
  );
}

function AuthenticatedTabs() {
  return (
    <MainTabs.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'game-controller';
          if (route.name === 'Multiplayer') iconName = 'people';
          if (route.name === 'Ranking') iconName = 'trophy';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <MainTabs.Screen
        name="SinglePlayer"
        component={SinglePlayerScreen}
        options={{ title: 'Jogar vs IA' }}
      />
      <MainTabs.Screen
        name="Multiplayer"
        component={MultiplayerNavigator}
        options={{ title: 'Multiplayer', headerShown: false }}
      />
      <MainTabs.Screen
        name="Ranking"
        component={RankingScreen}
        options={{ title: 'Ranking' }}
      />
    </MainTabs.Navigator>
  );
}

export function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.splashText}>Carregando Velha Arena...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      {user ? (
        <AuthenticatedTabs />
      ) : (
        <AuthStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.surface },
            headerTintColor: COLORS.text,
            headerShown: false,
          }}
        >
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ headerShown: true, title: 'Cadastro' }}
          />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashText: {
    color: COLORS.textSecondary,
    marginTop: 12,
    fontSize: 14,
  },
});
