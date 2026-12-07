# Velha Arena

`PPC-CC: PUC Poços de Caldas - Ciência da Computação`

`Disciplina: [Engenharia de Aplicações Móveis]`

`2026 - Semestre 2`

## Integrantes

- Vinicius Henrique Muniz Penido (vinipenido - vinipenido312@gmail.com)

## Professor

- [Will Ricardo dos Santos Machado]

### QR Code do Expo Go

> Substitua a imagem abaixo (`docs/img/qrcode-expo-go.png`) pelo QR Code gerado após executar `npx expo start --tunnel` (ou publicar via `eas update`) com suas credenciais do Firebase configuradas.

![QR Code Expo Go](docs/img/qrcode-expo-go.png)

<BR/>
<i>*Os conteúdos a serem entregues são alinhados conforme solicitado pelo(a) professor(a) da disciplina.</i>

## Descrição do Projeto

Aplicação mobile desenvolvida em **React Native com Expo (TypeScript)** implementando o jogo **Velha Arena** (Jogo da Velha 3x3) com persistência remota de usuários, pontuações, ranking e partidas em tempo real no **Firebase (Authentication + Cloud Firestore)**.

### Funcionalidades Implementadas

- **Autenticação e Cadastro (Firebase Auth + Firestore)**: tela de login e tela de cadastro contendo apenas os campos estritamente necessários (`Nome`, `E-mail` e `Senha`).
- **Modo Single-Player contra a IA**: partidas contra o computador em três níveis de dificuldade (`Fácil +10 pts`, `Médio +20 pts`, `Difícil +30 pts` com algoritmo Minimax), acumulando pontos no Firestore a cada vitória.
- **Ranking em Tempo Real (Firestore)**: exibe a janela de classificação com no mínimo 9 jogadores (quando disponíveis): os 4 imediatamente acima, o usuário autenticado destacado e os 4 imediatamente abaixo, mostrando posição, nome e pontuação.
- **Modo Multiplayer em Tempo Real (Extra)**: criação e entrada em salas por código ou lista aberta, permitindo jogar N partidas simultâneas ou em sequência (revanche) contra outros usuários, com controle de turno em tempo real via `onSnapshot` e transações atômicas (`runTransaction`) no Firestore.

### Tecnologias Utilizadas

- React Native + Expo SDK 58 (Expo Go)
- TypeScript
- React Navigation (Native Stack & Bottom Tabs)
- Firebase Authentication & Cloud Firestore (`firebase` JS SDK)
- AsyncStorage (persistência local apenas da sessão de autenticação do Firebase Auth)

# Documentação

<a href="docs/README.md"> Documentação </a>


# Apresentação

<a href="presentation/README.md"> Apresentação </a>


# Código

<a href="src/README.md"> Código Fonte</a>
