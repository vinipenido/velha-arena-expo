# Banco de Dados (Firebase Firestore)

Esta pasta armazena os artefatos de banco de dados do projeto:

- `firestore.rules`: regras de segurança recomendadas para as coleções `users` e `matches`.
- `firestore.indexes.json`: índices recomendados para consultas de ranking e partidas.
- **Arquivos exportados do Firestore**: após testar a aplicação e popular os dados no Firebase, exporte a base pelo Console do Firebase e salve os arquivos gerados dentro desta pasta (`src/bd/`).

## Como exportar no Console do Firebase

1. Acesse o [Console do Firebase](https://console.firebase.google.com/) e abra seu projeto.
2. No menu de navegação lateral, clique em **Criação (Build) → Firestore Database**.
3. No submenu ou barra superior do Firestore, acesse **Importar/Exportar** (ou no menu de navegação → **Importar/Exportar**).
4. Clique em **Exportar**, selecione o bucket do Cloud Storage e exporte todas as coleções (`users` e `matches`).
5. Baixe a pasta exportada do bucket (Cloud Storage) e coloque os arquivos aqui em `src/bd/`.
