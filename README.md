# FLIPERAMA

Salão de fliperama no navegador — biblioteca de jogos retro (Atari ao PlayStation 1) rodando via [EmulatorJS](https://emulatorjs.org), com controle na tela para mobile e salas de co-op online.

**Regra inegociável:** o sistema nunca distribui ROMs ou BIOS. Cada usuário sobe os arquivos que possui, em runtime.

## Stack

- Vite + TypeScript (SPA estática) — o EmulatorJS manipula o DOM diretamente via um `loader.js` global, o que combina mal com SSR.
- CSS puro, com os tokens de identidade visual do protótipo original (`fliperama.html`).
- IndexedDB (via `idb`) para persistir biblioteca, ROMs e save states — chega na Fase 1.
- Servidor de netplay (WebSocket) separado, fora da Vercel — chega na Fase 3.

## Rodando localmente

```bash
npm install
npm run dev
```

## Estrutura

```
index.html            # markup das views (biblioteca, salas, modal, player)
src/
  main.ts             # bootstrap da app
  consoles.ts         # mapa console → core do EmulatorJS + cor + BIOS
  library.ts          # dados da biblioteca (Fase 0: em memória; Fase 1: IndexedDB)
  player.ts           # integração/ciclo de vida do EmulatorJS
  rooms.ts            # geração de código de sala
  utils.ts            # helpers (escapeHtml, shade)
  ui/                 # wiring de DOM: nav, biblioteca+modal, salas, player
  styles/
    tokens.css        # variáveis de design (cores, radius, shadow)
    app.css           # estilos da aplicação
```

O arquivo `fliperama.html` na raiz é o protótipo original de referência — não é usado pela build, mas serve de fonte da verdade para identidade visual e comportamento.

## Roadmap

- [x] Fase 0 — setup Vite+TS, protótipo portado para estrutura modular
- [ ] Fase 1 — persistência em IndexedDB (biblioteca + save states sobrevivem ao reload)
- [ ] Fase 2 — player robusto (ciclo de vida limpo, BIOS, save state, mapeamento de controle, tela cheia)
- [ ] Fase 3 — salas/netplay online (servidor Node/WebSocket separado)
- [ ] Fase 4 — polimento (capas, busca, estados de erro, cache de cores)
- [ ] Fase 5 — contas e salas públicas (futuro)
