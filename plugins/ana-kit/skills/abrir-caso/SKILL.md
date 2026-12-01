---
name: abrir-caso
description: Prepara a pasta de um caso novo com o CLAUDE.md modelo do escritório. Use quando o usuário pedir para abrir, iniciar ou preparar um caso novo, ou para colocar as regras do escritório na pasta de um caso.
---

# Abrir caso novo com o CLAUDE.md modelo do escritório

O kit traz o `CLAUDE.md` modelo do escritório no arquivo `modelo/CLAUDE.md` desta skill. Um `CLAUDE.md` solto na raiz de um plugin não é lido pelo Claude; por isso o modelo vive aqui e esta skill o copia para a pasta do caso, onde ele passa a valer.

## Onde está o modelo

Leia o modelo em `${CLAUDE_SKILL_DIR}/modelo/CLAUDE.md`. Se esse caminho não estiver preenchido, use `${CLAUDE_PLUGIN_ROOT}/skills/abrir-caso/modelo/CLAUDE.md`. Se nenhum dos dois funcionar, procure com Glob por `**/abrir-caso/modelo/CLAUDE.md` dentro da pasta do plugin `ana-kit` e diga ao usuário qual caminho usou.

## Procedimento

1. **Confirme a pasta do caso.** É a pasta da sessão, salvo se o usuário indicar outra. Diga qual é antes de gravar.
2. **Nunca sobrescreva.** Se já existir um `CLAUDE.md` na pasta do caso, não grave nada. Mostre ao usuário as diferenças entre o existente e o modelo e pergunte o que ele quer fazer.
3. **Copie o modelo sem mudar as regras.** Grave o conteúdo do modelo em `CLAUDE.md` na pasta do caso, com uma única mudança: tire o parágrafo inicial que explica o modelo. Não altere, não resuma e não acrescente regra.
4. **Preencha o caso só com o que estiver nos documentos.** Se o usuário pedir, leia os documentos da pasta e preencha as seções "O caso" com o processo, as partes, a fase e a data de referência, citando o arquivo de origem de cada dado. O que não estiver nos documentos fica "[a preencher no caso]".
5. **Os dados do escritório vêm do modelo.** Se a seção "O escritório" ainda tiver o nome Escritório Exemplo Advocacia, dados marcados "exemplo" ou campos "a preencher", avise o usuário do que falta preencher no escritório.

## Regras

- A gravação passa pela faixa de controle do kit, que pergunta antes. Se o usuário cancelar, não tente de novo por outro caminho.
- Não leia nem grave fora da pasta do caso, exceto a leitura do modelo.
- Nenhum travessão dentro de frase e nenhum emoji.

## Ao terminar

Informe o caminho do `CLAUDE.md` criado, o que foi preenchido (com a origem) e o que ficou a preencher.
