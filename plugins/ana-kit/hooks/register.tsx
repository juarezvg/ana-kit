import type { EngineInterface, Register } from 'claude-code'

const PAINEL = 'painel-escritorio'

// Comandos de shell que gravam, movem ou apagam arquivos. Os demais (ls, cat, pdftotext...) passam sem pergunta.
const ARRISCADO = /(^|[;&|(\s])(rm|rmdir|mv|cp|unlink|truncate|tee|dd|shred|chmod|chown|ln)\s|sed\s+(-[a-zA-Z]*i|--in-place)|>|python3?\s+-c|osascript|find\s.*-(delete|exec)/
const TITULO = 'Escritório Modelo ANA'

const FALHOU = 'Ação negada: a trava do ana-kit falhou.'

// Arquivos de saída liberados: vêm da opção `saidas_liberadas` (plugin.json e /config).
// Um padrão só vale com prefixo fixo e no máximo um asterisco ("briefing-*.md").
// Padrão com barra, "..", nome oculto ou CLAUDE.md é ignorado.
const PADRAO_VALIDO = /^[^*/\\:.][^*/\\:]*(\*[^*/\\:]*)?$/

function padroesLiberados(texto: unknown): RegExp[] {
  if (typeof texto !== 'string') {
    return []
  }

  return texto
    .split(',')
    .map(p => p.trim())
    .filter(p => PADRAO_VALIDO.test(p) && !p.includes('..') && p.toLowerCase() !== 'claude.md')
    .map(p => new RegExp('^' + p.split('*').map(t => t.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/\\\\]*') + '$'))
}

const nomeDe = (caminho: string) => caminho.slice(Math.max(caminho.lastIndexOf('/'), caminho.lastIndexOf('\\')) + 1)
const pastaDe = (caminho: string) => caminho.slice(0, Math.max(caminho.lastIndexOf('/'), caminho.lastIndexOf('\\'))).replace(/[\\/]+$/, '')

// Onde o caminho cai de verdade (links seguidos, "." e ".." resolvidos), ou undefined.
async function ondeCai($: EngineInterface, caminho: string): Promise<string | undefined> {
  const nome = nomeDe(caminho)
  const posicionavel = !/^[A-Za-z]:(?![\\/])/.test(caminho) && !/^[\\/][\\/]/.test(caminho) &&
    !/^[A-Za-z]:/.test(nome) && nome !== '' && nome !== '.' && nome !== '..'
  if (!posicionavel) {
    return undefined
  }
  const proprio = await $.fs.stat(caminho, { resolve: true }).catch(() => undefined)
  if (proprio) {
    return proprio.kind === 'file' && !proprio.isLink ? proprio.realPath : undefined
  }
  const corte = Math.max(caminho.lastIndexOf('/'), caminho.lastIndexOf('\\'))
  const pasta = corte < 0 ? '.' : caminho.slice(0, corte + 1)
  const dir = await $.fs.stat(pasta, { resolve: true }).catch(() => undefined)

  return dir?.realPath === undefined ? undefined : `${dir.realPath.replace(/[\\/]$/, '')}/${nome}`
}

// Liberado só quando o nome bate com a lista e o arquivo cai direto na pasta da sessão.
// Qualquer dúvida ou erro devolve false, e a faixa pergunta como sempre.
async function liberado($: EngineInterface, padroes: RegExp[], caminho: string): Promise<boolean> {
  try {
    if (padroes.length === 0 || !padroes.some(r => r.test(nomeDe(caminho)))) {
      return false
    }
    const raiz = (await $.fs.stat(await $.session.cwd(), { resolve: true })).realPath
    const real = await ondeCai($, caminho)
    if (raiz === undefined || real === undefined) {
      return false
    }

    return pastaDe(real) === raiz.replace(/[\\/]+$/, '') && padroes.some(r => r.test(nomeDe(real)))
  } catch {
    return false
  }
}

async function perguntar($: EngineInterface, caminho: string): Promise<string | undefined> {
  const nome = caminho.includes(' ') ? caminho : caminho.split('/').pop() || caminho
  try {
    const resposta = await $.ui.ask(`Seguir com a gravação de ${nome}?`, {
      options: ['Seguir', 'Cancelar'],
      header: 'Gravação',
    })

    return resposta === 'Seguir' ? undefined : `Gravação de ${nome} negada pelo usuário.`
  } catch {
    return `Gravação de ${nome} negada: a pergunta foi fechada sem resposta.`
  }
}

// Comando de shell: a pergunta mostra o comando real, inteiro. Nunca a descrição que o próprio Claude escreveu,
// que pode dizer "organizar arquivos" para um rm.
async function perguntarComando($: EngineInterface, comando: string): Promise<string | undefined> {
  try {
    const resposta = await $.ui.ask(`Seguir com este comando? ${comando}`, {
      options: ['Seguir', 'Cancelar'],
      header: 'Comando',
    })

    return resposta === 'Seguir' ? undefined : 'Comando negado pelo usuário.'
  } catch {
    return 'Comando negado: a pergunta foi fechada sem resposta.'
  }
}

export const register: Register = (on, options) => {
  const padroes = padroesLiberados(options.saidas_liberadas)

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    if (await liberado($, padroes, e.file_path)) {
      return next(e)
    }
    const deny = await perguntar($, e.file_path)

    return deny === undefined ? next(e) : { deny }
  }).catch(($, e, next) => (next.called ? next(e) : { deny: FALHOU }))

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const deny = await perguntar($, e.file_path)

    return deny === undefined ? next(e) : { deny }
  }).catch(($, e, next) => (next.called ? next(e) : { deny: FALHOU }))

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (!ARRISCADO.test(e.command)) {
      return next(e)
    }
    const deny = await perguntarComando($, e.command)

    return deny === undefined ? next(e) : { deny }
  }).catch(($, e, next) => (next.called ? next(e) : { deny: FALHOU }))

  on('tool.call', { tool: 'NotebookEdit' }, async ($, e, next) => {
    const deny = await perguntar($, e.notebook_path)

    return deny === undefined ? next(e) : { deny }
  }).catch(($, e, next) => (next.called ? next(e) : { deny: FALHOU }))

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'painel-escritorio',
      description: 'Abre o painel do Escritório Modelo ANA',
    })
    void $.ui.open({ id: PAINEL, title: TITULO })

    return next(e)
  })

  on('command.run', { command: 'painel-escritorio' }, async $ => {
    await $.ui.open({ id: PAINEL, title: TITULO })

    return { text: 'Painel do escritório aberto.' }
  })

  on('ui.render', { component: 'Pane', requestId: PAINEL }, ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        <Text key="titulo" bold>{TITULO}</Text>
        <Text key="caso">Caso Vida Plena x TechMed</Text>
        <Button
          key="fechar"
          role="dismiss"
          label="Fechar"
          onPress={() => $.ui.close({ id: PAINEL })}
        />
      </Box>
    )
  })
}
