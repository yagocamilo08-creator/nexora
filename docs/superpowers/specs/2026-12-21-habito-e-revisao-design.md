# Hábito de estudo, revisão e dúvidas na aula

**Objetivo:** fazer a pessoa voltar todo dia, terminar os cursos e lembrar do que estudou.

**Abordagens:** (1) tudo no aparelho, dentro do backup: escolhida, porque é como os cursos já funcionam;
(2) sequência e revisão no servidor: sincroniza os aparelhos, mas exige contas e banco; fica para depois.

**Decisões**
1. **Continuar:** cartão no topo do início com o curso inacabado estudado por último. A próxima aula é a última aberta
   ou, se ela já foi concluída, a primeira não concluída depois dela (e, na falta, a primeira do curso).
2. **Comemoração:** concluir abre um diálogo com os resumos das pílulas, os acertos e o próximo passo. Sem exercícios
   feitos, convida a fazê-los; ao terminá-los, o resultado pode ser aberto de novo. Se não falta aula, comemora o curso.
3. **Meta e sequência:** meta de 1, 2 ou 3 aulas por dia (Configurações). Só a primeira conclusão de cada aula conta.
   A revisão completa também cumpre o dia. Um dia perdido é perdoado se não houve outro nos 6 dias anteriores; ele não
   soma. Hoje só entra na conta quando for cumprido. Mudar a meta não altera dias passados. Dias no fuso do aparelho.
4. **Revisão do dia (`/revisao`):** questão errada volta em 1 dia; cada acerto leva a 3 e 7 dias e depois sai; erro
   volta para 1 dia. "Refazer" não mexe na agenda. Erros antigos, sem agenda, entram na revisão do dia.
5. **Dúvidas na aula:** o painel NEXORA AI recebe a aula e a pílula aberta. A conversa recomeça a cada aula.

**Dados:** campos opcionais nos exercícios e no curso (backups antigos continuam válidos). Os dias de estudo ficam em
`localStorage` e só entram no backup completo; mesclar um backup nunca reduz um dia já cumprido.

**Fora do escopo:** notificações e sincronização entre aparelhos.

**Ordem:** 1, 2, 4, 3, 5; um commit por parte, com testes das regras e conferência no navegador.
