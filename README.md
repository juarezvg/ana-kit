# Kit do Escritório Modelo ANA

Plugin do curso **Claude Code na Prática**, da ANA (A Nova Advocacia).

O que ele traz:
- o `CLAUDE.md` modelo do escritório, dentro da skill `abrir-caso`, que o copia para a pasta de cada caso novo;
- a skill `notificacao-extrajudicial`, que redige a minuta a partir dos documentos da pasta;
- a skill `agendar-briefing`, que monta a tarefa agendada do briefing de prazos e só cria com o seu sim;
- um painel à direita com o escritório e o caso;
- pergunta antes de o Claude gravar, editar, mover ou apagar arquivos (a faixa de controle). Na dúvida, nega.

Antes de instalar, leia o [SEGURANCA.md](SEGURANCA.md). Ele lista exatamente o que o plugin observa e chama, e o que nunca faz.

## Instalar

No Claude Code:

```
/plugin marketplace add juarezvg/ana-kit
```

Depois, em Plugins, procure **ana-kit** e clique em Adicionar. Ou, num passo só:

```
/plugin install ana-kit --marketplace juarezvg/ana-kit
```
