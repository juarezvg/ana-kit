import { test, expect } from 'claude-code/testing'

const PANE = {
  component: 'Pane',
  requestId: 'painel-escritorio',
  props: {
    title: 'Escritório Modelo ANA',
    isFocused: true,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('o painel mostra título, caso e fecha pelo botão', async ($, on) => {
  const fechados: string[] = []
  on('ui.close', ($, e) => {
    fechados.push(e.id)

    return { value: undefined }
  })

  for (const surface of ['terminal', 'desktop'] as const) {
    fechados.length = 0
    const ui = await $.ui.mount({ plugin: 'ana-kit', surface, ...PANE })
    expect(await ui.find({ type: 'Text', text: 'Escritório Modelo ANA' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: 'Caso Vida Plena x TechMed' })).toBeDefined()
    expect(await ui.find({ key: 'fechar' })).toBeDefined()
    await ui.press({ key: 'fechar' })
    expect(fechados).toEqual(['painel-escritorio'])
    await ui.unmount()
  }
})
