---
name: agendar-briefing
description: Cria a tarefa agendada do briefing diário de prazos de um caso, com a aprovação do usuário. Use quando o usuário pedir para agendar o briefing de prazos, criar a rotina de prazos ou receber os prazos do caso todo dia.
---

# Agendar o briefing de prazos de um caso

Um plugin não instala tarefa agendada sozinho. Esta skill monta a tarefa e pede ao usuário que aprove antes de criá-la.

## Antes de criar

1. **Pasta do caso.** É a pasta da sessão, salvo se o usuário indicar outra. A pasta precisa ter um `CLAUDE.md` com a data de referência e as regras do caso; se não tiver, sugira a skill `abrir-caso` primeiro e pare.
2. **Horário e dias.** Pergunte. Se o usuário não disser, proponha dias úteis às 7h.
3. **Nome da tarefa.** Proponha `briefing-prazos`. Se já existir uma tarefa com esse nome, não altere a existente: proponha outro nome, como `briefing-prazos-` seguido do nome curto do caso, e pergunte.
4. **Mostre o resumo e peça a aprovação:** nome, pasta, horário, o arquivo que a tarefa grava e as instruções completas abaixo. Só crie depois do sim do usuário.

## As instruções da tarefa

Use este texto, trocando `[PASTA DO CASO]` pelo caminho completo da pasta:

> Pasta de trabalho: [PASTA DO CASO]
>
> Antes de tudo, leia o arquivo CLAUDE.md dessa pasta e siga todas as regras dele (data de referência do caso, citação de origem com nome do arquivo e item ou página, contagem de prazo em dias úteis mostrando início, dias pulados e vencimento, nada inventado, sem travessão dentro de frase, sem emoji, português do Brasil).
>
> Tarefa: leia os autos desta pasta (e a cronologia, se houver) e escreva em briefing-prazos.md, em até 10 linhas: prazos em aberto, quantos dias úteis faltam a partir da data de referência e o que falta pedir ao cliente.
>
> Restrições:
> - Escreva somente o arquivo [PASTA DO CASO]/briefing-prazos.md (crie ou sobrescreva).
> - Não altere, não renomeie e não apague nenhum outro arquivo da pasta.
> - Se faltar informação para concluir algum ponto, diga o que falta em vez de supor.

## Como criar

Crie a tarefa local pelo recurso de tarefas agendadas do aplicativo, com a pasta do caso como pasta de trabalho. Se esse recurso não estiver disponível nesta sessão (por exemplo, no terminal), não improvise outro agendador (cron, launchd ou script) e não mande o usuário ao formulário manual de Agendados, que cria tarefa na nuvem. Oriente o usuário a abrir uma sessão do Claude Code no aplicativo, na pasta do caso, e pedir esta skill de novo.

## Ao terminar

Informe o nome da tarefa, a pasta, o horário e onde ela aparece no aplicativo. Lembre que a tarefa local só roda com o aplicativo aberto e o computador acordado, e que o kit já libera a gravação de `briefing-*.md` sem perguntar (opção `saidas_liberadas`).
