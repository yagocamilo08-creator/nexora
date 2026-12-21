# Instruções para o Claude

## Git: commitar e enviar sempre

Este projeto está no GitHub (repositório **público**: https://github.com/yagocamilo08-creator/nexora).
O dono pediu que o repositório fique sempre limpo e atualizado. Por isso:

- **Ao terminar cada mudança** (algo novo, melhoria, correção ou remoção), faça um commit e um push para
  `origin main` sem perguntar antes. Essa autorização é permanente.
- **Um commit por mudança lógica**, com mensagem clara **em português** dizendo o que mudou e por quê
  (ex.: `Adiciona exportação de curso em PDF`). Não junte mudanças sem relação num commit só.
- **Antes de commitar**, rode `npm run build` e `npm test`. Se algo falhar, conserte antes; não envie código
  quebrado. Se não der para consertar, avise o dono e não envie.
- **Nunca envie segredos.** O `.env` (chaves de API) fica fora do Git pelo `.gitignore`. Confira com
  `git status` que nenhum arquivo de chave, `node_modules` ou `dist` entrou no commit.
- Não reescreva o histórico já enviado (sem `push --force`, sem `--amend` em commit já enviado).
