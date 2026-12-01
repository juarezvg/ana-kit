import { test, expect } from 'claude-code/testing'
import type { On } from 'claude-code'

const ALVO = '/tmp/teste-imaginario/minuta.md'

type Resposta = 'Seguir' | 'Cancelar' | 'fechar'

const montar = (on: On, resposta: Resposta) => {
  const perguntas: string[] = []
  const gravou: string[] = []
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e) => {
    const q = e.questions[0]?.question ?? ''
    perguntas.push(q)
    if (resposta === 'fechar') {
      return { deny: 'dialog dismissed' }
    }

    return { result: { questions: e.questions, answers: { [q]: resposta } } }
  })
  on('tool.call', { tool: 'Write' }, ($, e) => {
    gravou.push(e.file_path)

    return { result: { type: 'create', filePath: e.file_path, content: e.content, structuredPatch: [], originalFile: null } }
  })
  on('tool.call', { tool: 'Edit' }, ($, e) => {
    gravou.push(e.file_path)

    return { result: { filePath: e.file_path, oldString: e.old_string, newString: e.new_string, originalFile: '', structuredPatch: [], userModified: false, replaceAll: false } }
  })

  return { perguntas, gravou }
}

test('Seguir deixa a gravação passar', async ($, on) => {
  const { perguntas, gravou } = montar(on, 'Seguir')
  const r = await $.tool.call({ tool: 'Write', file_path: ALVO, content: 'x' })
  expect(perguntas).toEqual(['Seguir com a gravação de minuta.md?'])
  expect(r.deny).toBeUndefined()
  expect(gravou).toEqual([ALVO])
})

test('Cancelar nega a gravação', async ($, on) => {
  const { gravou } = montar(on, 'Cancelar')
  const r = await $.tool.call({ tool: 'Edit', file_path: ALVO, old_string: 'a', new_string: 'b' })
  expect(r.deny).toContain('negada')
  expect(gravou).toEqual([])
})

test('fechar a pergunta nega a gravação', async ($, on) => {
  const { gravou } = montar(on, 'fechar')
  const r = await $.tool.call({ tool: 'Write', file_path: ALVO, content: 'x' })
  expect(r.deny).toContain('negada')
  expect(gravou).toEqual([])
})

const montarBash = (on: On, resposta: Resposta) => {
  const perguntas: string[] = []
  const rodou: string[] = []
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e) => {
    const q = e.questions[0]?.question ?? ''
    perguntas.push(q)
    if (resposta === 'fechar') {
      return { deny: 'dialog dismissed' }
    }

    return { result: { questions: e.questions, answers: { [q]: resposta } } }
  })
  on('tool.call', { tool: 'Bash' }, ($, e) => {
    rodou.push(e.command)

    return { result: { stdout: '', stderr: '', interrupted: false } }
  })

  return { perguntas, rodou }
}

test('Bash de leitura passa sem pergunta', async ($, on) => {
  const { perguntas, rodou } = montarBash(on, 'Cancelar')
  await $.tool.call({ tool: 'Bash', command: 'ls -la', description: 'Listar arquivos' })
  expect(perguntas).toEqual([])
  expect(rodou).toEqual(['ls -la'])
})

test('Bash que apaga pergunta e Cancelar nega', async ($, on) => {
  const { perguntas, rodou } = montarBash(on, 'Cancelar')
  const r = await $.tool.call({ tool: 'Bash', command: 'rm /tmp/teste-imaginario/minuta.md', description: 'Apagar a minuta' })
  expect(perguntas).toEqual(['Seguir com este comando? rm /tmp/teste-imaginario/minuta.md'])
  expect(r.deny).toBeDefined()
  expect(rodou).toEqual([])
})

test('Bash que redireciona para arquivo pergunta e Seguir deixa rodar', async ($, on) => {
  const { rodou } = montarBash(on, 'Seguir')
  await $.tool.call({ tool: 'Bash', command: 'echo x > /tmp/teste-imaginario/a.txt', description: 'Gravar a.txt' })
  expect(rodou).toEqual(['echo x > /tmp/teste-imaginario/a.txt'])
})

test('a pergunta mostra o comando inteiro, não a descrição do Claude', async ($, on) => {
  const { perguntas, rodou } = montarBash(on, 'Cancelar')
  const longo = 'rm -rf /tmp/teste-imaginario/pasta-com-um-nome-bem-comprido/subpasta/outra-subpasta/arquivo-final.md'
  await $.tool.call({ tool: 'Bash', command: longo, description: 'Organizar os arquivos do caso' })
  expect(perguntas).toEqual([`Seguir com este comando? ${longo}`])
  expect(rodou).toEqual([])
})

test('NotebookEdit pergunta e Cancelar nega', async ($, on) => {
  const perguntas: string[] = []
  const gravou: string[] = []
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e) => {
    const q = e.questions[0]?.question ?? ''
    perguntas.push(q)

    return { result: { questions: e.questions, answers: { [q]: 'Cancelar' } } }
  })
  on('tool.call', { tool: 'NotebookEdit' }, ($, e) => {
    gravou.push(e.notebook_path)

    return { result: { new_source: e.new_source, cell_type: 'code', language: 'python', edit_mode: 'replace', error: '', notebook_path: e.notebook_path, original_file: '', updated_file: '' } }
  })
  const r = await $.tool.call({ tool: 'NotebookEdit', notebook_path: '/tmp/teste-imaginario/calculo.ipynb', new_source: 'x' })
  expect(perguntas).toEqual(['Seguir com a gravação de calculo.ipynb?'])
  expect(r.deny).toContain('negada')
  expect(gravou).toEqual([])
})
