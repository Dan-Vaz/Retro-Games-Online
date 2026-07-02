# FLIPERAMA — Briefing do projeto para o Claude Code

> Cole este arquivo inteiro como a **primeira mensagem** para o Claude Code na pasta do projeto.
> Coloque também o arquivo `fliperama.html` (protótipo atual) na mesma pasta antes de começar.

---

## 1. Contexto

Estou construindo o **FLIPERAMA**: um sistema web para jogar games retro online, do **Atari ao PlayStation 1**, que funciona no **computador e no celular**. É um "salão de fliperama" no navegador, com biblioteca de jogos, controle na tela pra mobile e **salas para jogar em co-op online**.

Já existe um **protótipo funcional** num único arquivo HTML (`fliperama.html`, incluído nesta pasta). Ele usa o **EmulatorJS** (emulador RetroArch via WebAssembly). Quero evoluir esse protótipo para um projeto de verdade, versionado no **GitHub** e hospedado na **Vercel**.

**Antes de codar qualquer coisa, leia o `fliperama.html` inteiro.** Ele já contém: a identidade visual, o mapa de consoles→cores do EmulatorJS, a lógica de biblioteca, o player e a UI de salas. Preserve tudo isso.

---

## 2. Visão do produto

O sistema mais completo e bonito possível para emulação retro no navegador, com:

- Biblioteca de jogos com capas e filtro por console (Atari 2600/7800/Lynx, NES, SNES, N64, Game Boy, GBA, Master System, Mega Drive, Game Gear, Sega CD, PC Engine, PlayStation, Arcade).
- Player que roda em PC e celular, com **gamepad virtual** no toque, save states, cheats e tela cheia (tudo isso o EmulatorJS já entrega).
- **Salas de co-op online** (netplay): criar sala com código, entrar por código, jogador 2 no controle 2.
- Persistência: a biblioteca e os saves **não podem sumir** ao recarregar.

**Regra inegociável:** o sistema **nunca distribui ROMs**. Cada usuário sobe os arquivos que possui. Não incluir, baixar ou linkar ROMs/BIOS em lugar nenhum do código ou dos assets.

---

## 3. Stack recomendada

Quero que você me proponha a stack final, mas parto desta recomendação (pode ajustar e me explicar o porquê):

- **Frontend:** Vite + TypeScript (SPA estática). Motivo: o EmulatorJS é vanilla JS que manipula o DOM e injeta um `loader.js` — funciona melhor numa página estática do que dentro de SSR. Vite dá dev rápido e build estático que a Vercel serve trivialmente.
- **Estilo:** CSS puro com as variáveis/tokens do protótipo (não trocar a identidade visual). Pode organizar em módulos/arquivos.
- **Persistência local:** IndexedDB (via `idb` ou `localforage`) para guardar a biblioteca, as ROMs e os save states no navegador do usuário.
- **Servidor de Netplay:** um serviço Node.js **separado** (WebSocket). ⚠️ Importante: a Vercel **não hospeda WebSocket persistente** bem (funções serverless são efêmeras). O servidor de netplay precisa ir para **Railway, Render, Fly.io ou um VPS**. O frontend na Vercel só aponta pro endereço `wss://…` desse serviço.
- **Contas/salas compartilhadas (fase futura):** quando chegar a hora, avaliar Supabase (auth + banco) ou funções serverless na Vercel só para metadados de sala.

Se você achar que **Next.js** vale mais a pena (por causa de rotas de API e futuras contas), me explique os trade-offs antes — o cuidado é que o EmulatorJS precisa ser carregado só no client (`dynamic import`, sem SSR).

---

## 4. Estrutura de pastas sugerida

```
fliperama/
├── index.html
├── src/
│   ├── main.ts               # bootstrap da app
│   ├── consoles.ts           # mapa console → core EmulatorJS + cor + BIOS
│   ├── library.ts            # CRUD da biblioteca (IndexedDB)
│   ├── player.ts             # integração/ciclo de vida do EmulatorJS
│   ├── rooms.ts              # lógica de salas/netplay
│   ├── ui/                   # componentes de UI (biblioteca, modal, player, salas)
│   └── styles/
│       ├── tokens.css        # variáveis (cores, fontes) — ver seção 5
│       └── app.css
├── public/                   # assets estáticos (ícones, favicon)
├── netplay-server/           # servidor WebSocket separado (deploy fora da Vercel)
│   ├── server.js
│   └── package.json
├── vercel.json               # headers (ver seção 7)
├── .gitignore
├── README.md
└── package.json
```

---

## 5. Design system (preservar do protótipo)

Manter exatamente a identidade neon "salão de fliperama". Tokens:

```css
--bg:      #0B0A14;   /* fundo violeta quase preto */
--panel:   #16132A;
--panel-2: #1E1A38;
--line:    #2C2650;
--neon:    #FF3E7F;   /* rosa neon (destaque principal) */
--cyan:    #22D3EE;   /* ciano elétrico (secundário) */
--amber:   #FFB020;   /* âmbar (avisos/BIOS) */
--text:    #EDE9FF;
--muted:   #8B86B8;
```

- **Fontes:** `Chakra Petch` (títulos/UI, techy) + `Inter` (corpo). Já vêm do Google Fonts.
- Efeitos a manter: brilho neon no logo, overlay de scanline CRT, badges de console coloridos por família, micro-interações de hover.
- Acessibilidade: foco de teclado visível, responsivo até mobile, respeitar `prefers-reduced-motion`.

---

## 6. Roadmap em fases

Trabalhe em fases pequenas e testáveis. Ao fim de cada fase, faça um commit com mensagem clara e me mostre o que mudou.

**Fase 0 — Setup**
- Iniciar projeto Vite+TS, git, `.gitignore`, README.
- Portar o protótipo `fliperama.html` para a estrutura modular sem perder nada visual/funcional.

**Fase 1 — Persistência (IndexedDB)**
- Guardar biblioteca (nome, console, arquivo da ROM, BIOS) e save states no IndexedDB.
- A biblioteca e os saves sobrevivem a recarregar/fechar o navegador.
- Importar/exportar biblioteca (backup em arquivo) seria um plus.

**Fase 2 — Player robusto**
- Ciclo de vida limpo do EmulatorJS (carregar, sair, trocar de jogo sem lixo de estado).
- Configurar corretamente os cores que exigem BIOS (PS1, Sega CD, Lynx).
- Botões: salvar/carregar estado, mapear controle, tela cheia.

**Fase 3 — Salas / Netplay online**
- Subir o `netplay-server` (Node + WebSocket).
- Conectar o cliente do EmulatorJS (`EJS_netplay`, `EJS_netplayServer`) ao servidor.
- Fluxo de criar sala (gera código) e entrar por código, com jogador 2 no controle 2.
- Usar a CDN `nightly` do EmulatorJS quando netplay estiver ativo (o `stable` não traz netplay).

**Fase 4 — Polimento**
- Capas de jogos (upload opcional de imagem), busca, ordenação.
- Estados de erro claros (ROM inválida, BIOS faltando, servidor de sala offline).
- Otimização de carregamento e cache dos cores.

**Fase 5 (futuro) — Contas e salas públicas**
- Login e lista de salas compartilhada (Supabase ou similar). Só depois das fases acima.

---

## 7. Deploy (GitHub → Vercel)

**Frontend (Vercel):**
- Build estático do Vite. Configurar `vercel.json` com os headers de **cross-origin isolation** — são necessários pros cores multithread do EmulatorJS rodarem em performance:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Cross-Origin-Embedder-Policy", "value": "require-corp" }
      ]
    }
  ]
}
```
- Atenção: com `require-corp`, todo recurso externo precisa mandar CORP/CORS. A CDN do EmulatorJS (`cdn.emulatorjs.org`) e os fontes precisam ser compatíveis; se algo quebrar, testar `credentialless` ou auto-hospedar os dados do EmulatorJS.

**Servidor de Netplay (fora da Vercel):**
- Deploy do `netplay-server/` em Railway/Render/Fly.io. Guardar o endereço `wss://…` numa variável de ambiente do frontend (`VITE_NETPLAY_SERVER`).

**Fluxo git que eu quero:**
1. Repositório limpo com bons commits por fase.
2. Eu conecto o repo do GitHub na Vercel (deploy automático a cada push na `main`).
3. Variáveis de ambiente configuradas na Vercel (endereço do servidor de netplay).

---

## 8. Restrições e cuidados

- **Sem ROMs/BIOS no projeto.** Só o usuário fornece, em runtime.
- Carregar o EmulatorJS **apenas no client**.
- Não usar `localStorage` para arquivos grandes (ROMs) — usar IndexedDB.
- Mobile-first de verdade: testar controle na tela e layout no celular.
- Manter a identidade visual do protótipo; não "resetar" o design.

---

## 9. Primeira tarefa

Comece assim:

1. Leia o `fliperama.html` por completo e me faça um resumo do que entendeu (consoles suportados, tokens, fluxo de player e de salas).
2. Proponha a stack final e a estrutura de pastas (confirme ou ajuste a seção 3 e 4, justificando).
3. Depois que eu aprovar, execute a **Fase 0** (setup + portar o protótipo) e faça o primeiro commit.

Não pule etapas nem crie tudo de uma vez — quero revisar fase por fase.
