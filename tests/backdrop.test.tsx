import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'straw-hat-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'straw-hat-live', plugin: 'straw-hat-live', glass: { blur: 0, tint: '#0c0a1a', opacity: 0.36 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
