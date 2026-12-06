# Documentação da Solução — Velha Arena

## Arquitetura Geral

- **Frontend Mobile**: React Native com Expo SDK 58 e TypeScript, estruturado em camadas (`screens`, `components`, `services`, `contexts`, `utils`, `navigation`).
- **Backend / Persistência Remota**: Firebase Authentication (e-mail/senha) e Cloud Firestore.

## Modelo de Dados no Firestore

### Coleção `users/{uid}`
Armazena os dados públicos de perfil e pontuação usados no jogo e no ranking:
- `uid` (string)
- `name` (string)
- `email` (string)
- `score` (number)
- `wins` (number)
- `losses` (number)
- `draws` (number)
- `gamesPlayed` (number)
- `createdAt` (Timestamp)
- `updatedAt` (Timestamp)

### Coleção `matches/{matchId}`
Armazena as partidas multiplayer sincronizadas em tempo real:
- `code` (string, código curto da sala)
- `playerX` (`{ uid, name }`)
- `playerO` (`{ uid, name } | null`)
- `participantUids` (`string[]`)
- `board` (`Array<'X' | 'O' | null>` com 9 posições)
- `currentTurn` (`'X' | 'O'`)
- `startingSymbol` (`'X' | 'O'`)
- `status` (`'waiting' | 'playing' | 'finished'`)
- `winner` (`'X' | 'O' | 'draw' | null`)
- `winningLine` (`number[] | null`)
- `roundNumber` (number)
- `seriesScore` (`{ X: number, O: number, draws: number }`)
- `scoredBy` (`string[]` para garantir pontuação única por rodada)
- `createdAt` / `updatedAt` (Timestamp)

## Regras de Segurança

As regras de segurança e índices recomendados encontram-se em [`src/bd/firestore.rules`](../src/bd/firestore.rules) e [`src/bd/firestore.indexes.json`](../src/bd/firestore.indexes.json).
