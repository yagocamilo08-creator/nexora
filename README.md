# Nexora — Criador de Aulas Automatizado

Aplicação web pessoal: você diz o que quer aprender e a IA monta um curso com aulas em pílulas,
exercícios e 4 vídeos do YouTube por aula. Tem meta diária com sequência de dias, revisão espaçada das questões
erradas e uma IA que tira dúvidas dentro da aula. Cursos, progresso e anotações ficam **só no seu navegador** (IndexedDB).

## Rodar

```powershell
npm install
copy .env.example .env   # preencha ao menos uma chave de IA gratuita e YOUTUBE_API_KEY
npm run dev              # web em http://localhost:5173 + API em 127.0.0.1:8790
```

### App de desktop (sem navegador)

```powershell
npm run app          # compila a interface e abre a Nexora numa janela própria (Electron)
npm run app:atalho   # cria o atalho "Nexora" na área de trabalho
```

O app se atualiza sozinho: ao abrir, recompila a interface se o código mudou desde o último build; com ele
aberto, mudanças em `src/` recompilam e recarregam a janela, e mudanças em `server/`, `shared/`, `electron/` ou
no `.env` reiniciam o app. Se o código não compilar (ex.: no meio de uma edição), a versão anterior continua.
O app usa `http://127.0.0.1:8790`, um endereço diferente do `localhost:5173` do modo dev, por isso os cursos
de um não aparecem no outro. Para levar, use Configurações → exportar backup e importe do outro lado.

### Site (celular, tablet e computador)

O site roda na Vercel e é publicado a cada push na `main`: a interface é estática e `api/index.ts` expõe a mesma
API do servidor local, mas só para quem entrou com a senha. Em Project → Settings → Environment Variables, defina:

- `NEXORA_PASSWORD`: senha de acesso, com pelo menos 12 caracteres. Sem ela a API fica fechada; trocá-la desconecta todos os aparelhos.
- `YOUTUBE_API_KEY` e ao menos uma chave de IA (as mesmas do `.env`).

Depois de mudar uma variável, publique de novo (Deployments → Redeploy). No celular, use "Adicionar à tela inicial"
para abrir a Nexora como aplicativo. Os cursos ficam em cada aparelho; para levá-los, use o backup.

- `npm test` — testes das regras de vídeo, da revisão, da sequência de dias, do backup, das APIs de IA e do acesso por senha
- `npm run build` — checagem de tipos + build de produção

## Arquitetura

| Parte | Onde | Papel |
|---|---|---|
| Frontend | `src/` (React, TS, Tailwind, Zustand) | Telas, tema light/dark, navegação |
| Contratos | `shared/schemas.ts` (Zod) | Valida tudo que vem da IA e do YouTube, no servidor e no navegador |
| API segura | `server/` (Hono) | Guarda as chaves; endpoints `/api/ai/{outline,lesson,exercises,assistant}` e `/api/youtube/search` |
| Armazenamento | `src/lib/storage.ts` | Único ponto que fala com IndexedDB (trocar por Supabase = reescrever só este arquivo) |
| Revisão e sequência | `src/modules/{review,streak}.ts` | Agenda de 1, 3 e 7 dias; meta diária com um dia de folga a cada 7 |
| Regras de vídeo | `src/modules/videos.ts` | Vídeo 1 fixo; 2–4 protegíveis; atualização só das posições desprotegidas |

Fluxo da IA: proposta de estrutura (revisável e editável) → conteúdo de cada aula só quando aberta → exercícios sob demanda.

A IA usa APIs gratuitas compatíveis com OpenAI (Gemini, Groq, Cerebras, Mistral, OpenRouter, GitHub Models,
SambaNova, NVIDIA, Cohere, Ollama local), na ordem de `server/providers.ts`. Se uma estourar o limite ou falhar,
a próxima é usada automaticamente; a que deu 429 fica de fora até o tempo de espera passar.
