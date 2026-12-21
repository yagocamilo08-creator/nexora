# Nexora como site (celular, tablet e computador)

**Objetivo:** usar o Nexora em qualquer aparelho, por um endereço na internet, sem que estranhos gastem as chaves de IA e do YouTube.

**Abordagens:** (1) site com senha única e cursos em cada aparelho: escolhida, por ser a mais simples;
(2) contas com login e banco de dados: sincroniza os aparelhos, mas é bem maior; pode vir depois;
(3) site aberto: descartada, porque qualquer pessoa gastaria os limites gratuitos.

**Decisões**
- Vercel: interface estática (`dist/`) + uma função (`api/index.ts`) com o mesmo app Hono de `server/app.ts`.
- `NEXORA_PASSWORD` (mínimo de 12 caracteres) é obrigatória no site: sem ela a API fica fechada. Login gera um cookie
  assinado, HttpOnly, válido por 1 ano; trocar a senha desconecta todos os aparelhos.
- O servidor local e o app de desktop só escutam em 127.0.0.1 e continuam sem senha.
- Instalável pela opção "Adicionar à tela inicial" (manifesto e ícones), sem modo offline.
- Fora do escopo: sincronização de cursos entre aparelhos (usa-se o backup).
