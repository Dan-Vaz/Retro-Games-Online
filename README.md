# FLIPERAMA

Salão de fliperama no navegador — biblioteca de jogos retro (Atari ao PlayStation 1) rodando via [EmulatorJS](https://emulatorjs.org), com controle na tela para mobile e salas de co-op online.

**Regra inegociável:** o sistema nunca distribui ROMs ou BIOS. Cada usuário sobe e joga apenas os arquivos que ele mesmo possui — arquivos ficam isolados por conta, nenhum usuário acessa a biblioteca de outro.

## Stack

- Vite + TypeScript (SPA estática) — o EmulatorJS manipula o DOM diretamente via um `loader.js` global, o que combina mal com SSR.
- CSS puro, com os tokens de identidade visual do protótipo original (`fliperama.html`).
- Supabase: Auth (email/senha) + Postgres (metadados da biblioteca) + Storage (arquivos de ROM/BIOS enviados por upload), tudo isolado por usuário via Row Level Security.
- File System Access API (navegador) para jogos apontados a partir de uma **pasta local** — os bytes da ROM nunca saem do computador do usuário nem tocam o Supabase. Só funciona em Chrome/Edge desktop.
- Servidor de netplay (WebSocket) separado, fora da Vercel — chega na Fase 3.

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha com as credenciais do seu projeto Supabase
npm run dev
```

Rode também, no SQL Editor do seu projeto Supabase, nesta ordem:
1. `supabase/schema.sql` — cria a tabela `games`, ativa RLS e o bucket `library` (primeiro uso).
2. `supabase/migrations/002_local_source.sql` — adiciona suporte a jogos de pasta local (se o projeto já existia antes dessa migração).

## Estrutura

```
index.html            # markup das views (login, biblioteca, salas, modal, player)
supabase/
  schema.sql           # tabela games + RLS + bucket de storage
  migrations/          # alterações incrementais do schema
src/
  main.ts             # bootstrap da app
  consoles.ts         # mapa console → core do EmulatorJS + cor + BIOS
  supabase.ts         # cliente Supabase (lê env vars VITE_SUPABASE_*)
  auth.ts             # signup/login/logout (Supabase Auth)
  library.ts          # CRUD da biblioteca (Supabase Postgres, por usuário) + resolução de mídia por fonte
  localFiles.ts        # conexão com pasta local via File System Access API
  player.ts           # integração/ciclo de vida do EmulatorJS
  rooms.ts            # geração de código de sala
  utils.ts            # helpers (escapeHtml, shade)
  ui/                 # wiring de DOM: auth, nav, biblioteca+modal, salas, player
  styles/
    tokens.css        # variáveis de design (cores, radius, shadow)
    app.css           # estilos da aplicação
```

O arquivo `fliperama.html` na raiz é o protótipo original de referência — não é usado pela build, mas serve de fonte da verdade para identidade visual e comportamento.

## Roadmap

- [x] Fase 0 — setup Vite+TS, protótipo portado para estrutura modular
- [x] Autenticação — login/cadastro por email+senha via Supabase, biblioteca migrada para Postgres+Storage por usuário (substituiu a Fase 1 original em IndexedDB)
- [ ] Fase 2 — player robusto (ciclo de vida limpo, BIOS, save state, mapeamento de controle, tela cheia)
- [ ] Fase 3 — salas/netplay online (servidor Node/WebSocket separado)
- [ ] Fase 4 — polimento (capas, busca, estados de erro, cache de cores)
- [ ] Fase 5 — salas públicas (futuro)
