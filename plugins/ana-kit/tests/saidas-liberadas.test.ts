import { test, expect } from 'claude-code/testing'
import type { On } from 'claude-code'

// Pasta da sessão imaginária, como a da tarefa agendada da aula 23.
const PASTA = '/casos/vida-plena'

// Disco de mentira: pastas que existem, arquivos que existem e um link que aponta para fora.
const PASTAS = new Set(['/', '/casos', PASTA])
const ARQUIVOS = new Set([`${PASTA}/briefing-prazos.md`])
const LINKS: Record<string, string> = { [`${PASTA}/briefing-link.md`]: '/etc/hosts' }

const dobrar = (caminho: string) => {
  const absoluto = caminho.startsWith('/') ? caminho : `${PASTA}/${caminho}`
  const partes: string[] = []
  for (const p of absoluto.split('/')) {
    if (p === '' || p === '.') {
      continue
    }
    if (p === '..') {
      partes.pop()
    } else {
      partes.push(p)
    }
  }

  return '/' + partes.join('/')
}

const montar = (on: On) => {
  const perguntas: string[] = []
  const gravou: string[] = []
  const rodou: string[] = []
  on('session.cwd', () => ({ value: PASTA }))
  on('fs.stat', ($, e) => {
    const real = dobrar(e.path)
    if (LINKS[real]) {
      return { value: { kind: 'file', size: 1, mtimeMs: 0, isLink: true, realPath: LINKS[real] } }
    }
    if (PASTAS.has(real)) {
      return { value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false, realPath: real } }
    }
    if (ARQUIVOS.has(real)) {
      return { value: { kind: 'file', size: 10, mtimeMs: 0, isLink: false, realPath: real } }
    }

    return { deny: 'ENOENT' }
  })
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e) => {
    perguntas.push(e.questions[0]?.question ?? '')

    // Ninguém na frente da tela: a pergunta fecha sem resposta.
    return { deny: 'dialog dismissed' }
  })
  on('tool.call', { tool: 'Write' }, ($, e) => {
    gravou.push(e.file_path)

    return { result: { type: 'create', filePath: e.file_path, content: e.content, structuredPatch: [], originalFile: null } }
  })
  on('tool.call', { tool: 'Edit' }, ($, e) => {
    gravou.push(e.file_path)

    return { result: { filePath: e.file_path, oldString: e.old_string, newString: e.new_string, originalFile: '', structuredPatch: [], userModified: false, replaceAll: false } }
  })
  on('tool.call', { tool: 'Bash' }, ($, e) => {
    rodou.push(e.command)

    return { result: { stdout: '', stderr: '', interrupted: false } }
  })

  return { perguntas, gravou, rodou }
}

test('liberado: briefing-prazos.md na pasta grava sem perguntar', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  const r = await $.tool.call({ tool: 'Write', file_path: `${PASTA}/briefing-prazos.md`, content: 'x' })
  expect(perguntas).toEqual([])
  expect(r.deny).toBeUndefined()
  expect(gravou).toEqual([`${PASTA}/briefing-prazos.md`])
})

test('liberado: briefing novo, ainda inexistente, também passa', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/briefing-semana.md`, content: 'x' })
  expect(perguntas).toEqual([])
  expect(gravou).toEqual([`${PASTA}/briefing-semana.md`])
})

test('perguntado: parecer.docx pergunta e, sem resposta, nega', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  const r = await $.tool.call({ tool: 'Write', file_path: `${PASTA}/parecer.docx`, content: 'x' })
  expect(perguntas).toEqual(['Seguir com a gravação de parecer.docx?'])
  expect(r.deny).toContain('negada')
  expect(gravou).toEqual([])
})

test('perguntado: ../briefing-x.md está fora da pasta', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  const r = await $.tool.call({ tool: 'Write', file_path: '../briefing-x.md', content: 'x' })
  expect(perguntas).toEqual(['Seguir com a gravação de briefing-x.md?'])
  expect(r.deny).toContain('negada')
  expect(gravou).toEqual([])
})

test('perguntado: caminho absoluto que sai da pasta por ..', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/../briefing-x.md`, content: 'x' })
  expect(perguntas.length).toBe(1)
  expect(gravou).toEqual([])
})

test('perguntado: briefing em subpasta não é a pasta da sessão', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/caso/briefing-x.md`, content: 'x' })
  expect(perguntas.length).toBe(1)
  expect(gravou).toEqual([])
})

test('perguntado: briefing que é link para fora da pasta', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/briefing-link.md`, content: 'x' })
  expect(perguntas.length).toBe(1)
  expect(gravou).toEqual([])
})

test('perguntado: Edit em briefing-prazos.md (a lista só vale para Write)', async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Edit', file_path: `${PASTA}/briefing-prazos.md`, old_string: 'a', new_string: 'b' })
  expect(perguntas).toEqual(['Seguir com a gravação de briefing-prazos.md?'])
  expect(gravou).toEqual([])
})

test('perguntado: Bash rm briefing-prazos.md', async ($, on) => {
  const { perguntas, rodou } = montar(on)
  const r = await $.tool.call({ tool: 'Bash', command: 'rm briefing-prazos.md', description: 'Apagar o briefing' })
  expect(perguntas).toEqual(['Seguir com este comando? rm briefing-prazos.md'])
  expect(r.deny).toBeDefined()
  expect(rodou).toEqual([])
})

test('perguntado: Bash mv briefing-prazos.md', async ($, on) => {
  const { perguntas, rodou } = montar(on)
  await $.tool.call({ tool: 'Bash', command: 'mv briefing-prazos.md /tmp/', description: 'Mover o briefing' })
  expect(perguntas.length).toBe(1)
  expect(rodou).toEqual([])
})

test('padrão largo demais na opção é ignorado e a faixa volta a perguntar', { options: { saidas_liberadas: '*, *.md, ../briefing-*.md, CLAUDE.md' } }, async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/briefing-prazos.md`, content: 'x' })
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/CLAUDE.md`, content: 'x' })
  expect(perguntas.length).toBe(2)
  expect(gravou).toEqual([])
})

test('lista vazia na opção desliga a liberação', { options: { saidas_liberadas: '' } }, async ($, on) => {
  const { perguntas, gravou } = montar(on)
  await $.tool.call({ tool: 'Write', file_path: `${PASTA}/briefing-prazos.md`, content: 'x' })
  expect(perguntas.length).toBe(1)
  expect(gravou).toEqual([])
})
