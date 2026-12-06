# Instruções de Utilização — Velha Arena

Todo o código-fonte da aplicação mobile React Native (Expo) está organizado nesta pasta (`src/`).

## Estrutura da Pasta `src`

- `App.tsx` / `index.ts`: ponto de entrada da aplicação.
- `app/config/firebase.ts`: inicialização do Firebase App, Auth e Firestore.
- `app/contexts/AuthContext.tsx`: gerenciamento de sessão autenticada e perfil do usuário em tempo real.
- `app/navigation/AppNavigator.tsx`: rotas públicas (`Login`, `Cadastro`) e autenticadas (`Jogar vs IA`, `Multiplayer`, `Ranking`).
- `app/screens/`: telas da aplicação (`LoginScreen`, `RegisterScreen`, `SinglePlayerScreen`, `MultiplayerLobbyScreen`, `MultiplayerGameScreen`, `RankingScreen`).
- `app/services/`: integração com Firebase Auth e Cloud Firestore (`authService`, `rankingService`, `multiplayerService`).
- `app/utils/gameLogic.ts`: regras do jogo, IA (Fácil, Médio, Difícil com Minimax) e cálculo da janela do ranking.
- `bd/`: regras de segurança (`firestore.rules`), índices (`firestore.indexes.json`) e local para os arquivos exportados do Firestore.

## Como Executar Localmente (Expo Go)

1. Acesse a pasta `src`:
   ```bash
   cd src
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Copie o arquivo de exemplo de variáveis de ambiente e preencha com as credenciais do seu projeto Firebase:
   ```bash
   cp .env.example .env
   ```
4. Inicie o servidor de desenvolvimento do Expo:
   ```bash
   npx expo start
   ```
   *(Para gerar um QR Code acessível de qualquer rede no Expo Go, utilize `npx expo start --tunnel`.)*
5. Escaneie o QR Code no aplicativo **Expo Go** (Android ou iOS).

## Testes e Verificação

```bash
cd src
npm test
npm run typecheck
```

## Histórico de Versões

### [1.0.0] - 2026-12-06
#### Adicionado
- Autenticação e cadastro de usuários com Firebase Auth + Firestore.
- Jogo da Velha single-player contra IA (Fácil, Médio e Difícil) com pontuação persistida no Firestore.
- Tela de Ranking com janela dinâmica de no mínimo 9 usuários (4 acima, usuário autenticado destacado e 4 abaixo).
- Modo Multiplayer em tempo real via Firestore com salas por código, controle de turnos e revanches (N partidas).
