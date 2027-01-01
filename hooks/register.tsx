import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'straw-hat-live'

const { theme, problems } = makeColors({
  label: 'Straw Hat Live',
  only: 'dark',
  roles: { accent: '#f4c04a', danger: '#ff6b6b', success: '#5fd3a0', warning: '#ff9f4a', pro: '#7fb2ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0c0a1a',
        'surface-1': '#121024',
        'surface-2': '#19162f',
        'surface-3': '#211d3b',
        'text-primary': '#f7f3ee',
        'text-secondary': '#d9d1da',
        'text-muted': '#a39bb3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0c0a1a', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.45, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 300, to: 900 }, tremolo: { hz: 0.09, depth: 0.7 } }, { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 120, to: 260 }, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'triangle', notes: ['E6', 'D6', 'F6', 'C6'], scatter: 0.02, glide: -5, attack: 0.03, release: 0.42, gain: 0.014, filter: { type: 'bandpass', hz: 2400 } }] }, cues: { click: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D4'], glide: -9, attack: 0.002, release: 0.16, gain: 0.16 }, { wave: 'pink', attack: 0.001, release: 0.1, gain: 0.1, filter: { type: 'bandpass', hz: 2600, to: 700 } }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['G4', 'D5'], step: 0.08, attack: 0.003, release: 0.3, gain: 0.13 }] }, done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['G4', 'B4', 'D5', 'G5'], step: 0.1, attack: 0.004, release: 0.7, gain: 0.12 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'A5'], step: 0.18, attack: 0.004, release: 0.8, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.24 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A flat cartoon of the sea near sunset from the deck of a wooden sailing ship: at the right a grinning boy in a straw hat with a red band, an open red vest, and blue shorts stands on the bow rail, with one very long arm stretched across the whole picture to grip a mast at the left and the other arm stretched straight up in a punch with a small star at the fist; at the left the mast carries a furled sail and a plain red flag, beside a barrel and a large piece of meat on the bone on a crate, in front of a low sun, piled clouds, gulls, rolling waves, and a small island with a palm" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
