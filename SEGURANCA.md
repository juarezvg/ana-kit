# ana-kit: o que este plugin faz no seu computador

Versão 0.3.0: o kit fechou com as quatro peças. Além do mod, ele traz três skills: o `CLAUDE.md` modelo do escritório dentro da skill `abrir-caso`, a skill `notificacao-extrajudicial` e a skill `agendar-briefing`. Este arquivo deve listar exatamente o que `claude plugin validate` mostra. Se aparecer qualquer linha diferente, não instale.

## O que vem no kit
- **Mod** (`hooks/`): a faixa de controle e o painel do escritório, descritos nas seções abaixo.
- **Skill `abrir-caso`** com o `CLAUDE.md` modelo: copia as regras do escritório para a pasta de um caso novo. Nunca sobrescreve um `CLAUDE.md` existente.
- **Skill `notificacao-extrajudicial`**: redige minuta de notificação a partir dos documentos da pasta, num arquivo novo do Word.
- **Skill `agendar-briefing`**: monta a tarefa agendada do briefing de prazos e só a cria depois do seu sim.

Skill é texto de instrução para o Claude, não programa: ela não roda nada sozinha. Quando uma skill manda o Claude gravar um arquivo, a gravação passa pela faixa de controle do mod, que pergunta antes, como qualquer outra.

## O que ele observa (hooks)
- `tool.call` em **Write**, **Edit** e **NotebookEdit**: antes de o Claude gravar ou editar um arquivo, pergunta "Seguir com a gravação de <arquivo>?". A única exceção é a lista de arquivos de saída liberados, explicada abaixo.
- `tool.call` em **Bash**: só para comandos que gravam, movem ou apagam arquivos (rm, mv, cp, redirecionamento `>`, `sed -i`, `tee`, `find -delete` e afins). A pergunta mostra o comando real, inteiro ("Seguir com este comando? ..."), e nunca a descrição escrita pelo Claude. Comandos de leitura passam sem pergunta.
- `session.start`: registra o comando `/painel-escritorio` e abre o painel.
- `command.run` (`/painel-escritorio`): reabre o painel.
- `ui.render` (painel): desenha o painel com o título, o caso e o botão Fechar.

## O que ele chama (`$.`)
`$.command.register`, `$.fs.stat`, `$.session.cwd`, `$.ui.ask`, `$.ui.open`, `$.ui.close` e `$.ui.resolve`. E nada além disso.

`$.fs.stat` e `$.session.cwd` só leem: servem para descobrir qual é a pasta da sessão e onde um arquivo de saída liberado vai cair de verdade. Nenhum dos dois grava nada.

## Arquivos de saída liberados
A tarefa agendada da aula 23 grava `briefing-prazos.md` todo dia sem ninguém na frente da tela. Sem exceção, a faixa perguntaria, ninguém responderia e a gravação seria negada. Por isso existe uma lista curta de arquivos que passam sem pergunta.

- **Onde fica:** na opção **Arquivos de saída liberados** (`saidas_liberadas`) do ana-kit. O valor de fábrica está no `plugin.json` e você pode ler e mudar em `/config`. Vários nomes vão separados por vírgula.
- **Valor de fábrica:** `briefing-*.md`, e só ele.
- **O que a lista libera:** só a ferramenta **Write**, ou seja, criar um arquivo novo ou sobrescrever um inteiro, e só quando o arquivo cai direto na pasta da sessão (a pasta onde o Claude foi aberto ou a pasta escolhida na rotina).
- **O que a lista nunca libera:**
  - editar trecho de arquivo (Edit), que continua perguntando;
  - apagar, mover, copiar ou qualquer comando de Bash, que seguem na trava de Bash arriscado;
  - gravar fora da pasta da sessão, inclusive por `../`, por subpasta ou por um link que aponte para outro lugar.
- **Regras da lista:** cada nome precisa começar com um trecho fixo e pode ter no máximo um asterisco. Padrão sem trecho fixo (`*` ou `*.md`), com barra, com `..`, nome oculto (começando por ponto) e `CLAUDE.md` são ignorados. Lista vazia desliga a exceção.
- **Na dúvida, pergunta:** se a pasta ou o arquivo não puder ser conferido, ou se a conferência falhar, a faixa pergunta como sempre, e sem resposta nega.
- **O resto do Claude Code continua valendo:** a lista só dispensa a pergunta do ana-kit. A permissão do próprio Claude Code (o modo de permissão e o "sempre permitir" da rotina) decide depois, como antes.

## O que ele nunca faz
- O mod não grava arquivos (`$.fs.write`), não roda processos (`$.process`) e não acessa a rede (`$.http`).
- O mod não aprova nada sozinho (nunca devolve `allow`). Os arquivos de saída liberados só pulam a pergunta do ana-kit; a permissão do Claude Code continua decidindo. Na dúvida, nega: se você cancelar, fechar a pergunta ou se a própria trava falhar, a ação é recusada.

## Limites conhecidos
- A lista de comandos arriscados do Bash é um filtro por padrão de texto. Um comando escrito de forma incomum pode escapar dela. A trava é um segundo par de olhos, não substitui o modo Manual nem a sua revisão.
- A conferência da pasta segue links simbólicos, mas um link físico (hard link) ou uma troca do arquivo entre a conferência e a gravação não são detectáveis por ela. Mantenha a lista curta e só com nomes de saída.
- As skills orientam o Claude, mas não garantem o resultado: confira toda minuta, todo `CLAUDE.md` e toda tarefa antes de usar.
- Um mod roda com as suas permissões e não tem sandbox. Instale só do marketplace oficial da ANA.
