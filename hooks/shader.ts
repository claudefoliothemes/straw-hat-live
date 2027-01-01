// Straw Hat Live. PRIVATE: an unofficial One Piece fan theme, so it is never part of the public
// themes repo. It shows Luffy, drawn from scratch as fan art in our own flat style, because Paul
// asked for him by name. He is the only character. There is no other crew, no ship from the
// series, no emblem, no logo, and no lettering.
// The open sea near sunset, seen from the deck of a plain wooden sailing ship. Left of the chat
// the mast stands with its sail furled on the yard and a plain red flag at its top, beside a
// barrel and a crate with a big piece of meat on the bone. Right of the chat Luffy stands on the
// bow rail, facing us with a big grin. One rubber arm stretches all the way across the window,
// behind the chat, to grip the mast, sagging and bouncing a little. The other arm is free: its
// fist drifts toward the pointer, stretching as it goes. A press is a punch: the fist winds back,
// shoots out to where you pressed with a small star where it lands, and snaps back with a wobble.
// Now and then he throws two by himself: one straight up, and one up and over his hat.
// "scene" draws what holds still, once; "mind" keeps the free hand, the last punch, and where it
// was thrown from; the picture adds the waves, the gulls, the flag, a blink, and both arms.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights are parts of the window from its foot; widths are in window heights, measured from the
// sidebar's edge on the left ("xl") and from the right edge on the right ("xr").
const HORIZON = 0.4
// The top of the ship's far rail, and the top of the deck in front of it.
const RAIL = 0.215
const DECK = 0.15
// The mast, the yard the sail is furled on, where the long arm's hand grips, and the flag.
const MAST_X = 0.115
const YARD_Y = 0.665
const GRIP_Y = 0.745
const FLAG_Y = 0.9
// The sun, low over the sea.
const SUN_X = 0.215
const SUN_Y = 0.462
// Luffy: how far he stands from the right edge, and the rail under his feet there.
const HERO_X = 0.125
const FEET = 0.2363
// His shoulders, measured from his middle and from his feet.
const SHOULDER_X = 0.057
const SHOULDER_Y = 0.281
// His eyes, measured the same way.
const EYE_X = 0.0195
const EYE_Y = 0.353
// How thick an arm is, and how thick the line round every shape is.
const ARM = 0.0086
const LINE = 0.002
// How often he throws his two punches by himself, and how long a punch takes: the wind-up, the shot, how
// long the fist stays out, and the way back.
const STORY = 45
const WIND = 0.18
const SHOT = 0.14
const STAY = 0.32
const BACK = 0.28

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))
// How far a spot is from the line from a to b.
const dseg = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / max(dx * dx + dy * dy, 0.0000001), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  return sqrt(qx * qx + qy * qy)
}
// How far outside an oval a spot is (below 0 inside it), near enough for drawing.
const oval = (x: number, y: number, rx: number, ry: number) => {
  const k = sqrt((x * x) / (rx * rx) + (y * y) / (ry * ry))
  const steep = sqrt((x * x) / (rx * rx * rx * rx) + (y * y) / (ry * ry * ry * ry)) / max(k, 0.001)
  return (k - 1) / max(steep, 1 / max(rx, ry))
}
// How far outside a box with round corners a spot is (below 0 inside it).
const pill = (x: number, y: number, halfX: number, halfY: number, round: number) => {
  const ox = abs(x) - halfX + round
  const oy = abs(y) - halfY + round
  const mx = max(ox, 0)
  const my = max(oy, 0)
  return sqrt(mx * mx + my * my) + min(max(ox, oy), 0) - round
}
// How far a spot is from a bent limb that runs from a to b and is pulled toward c on the way.
const limb = (x: number, y: number, ax: number, ay: number, cx: number, cy: number, bx: number, by: number) => {
  const dx = bx - ax
  const dy = by - ay
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 0.0000001), 0, 1)
  const s = 1 - t
  const qx = s * s * ax + 2 * s * t * cx + t * t * bx
  const qy = s * s * ay + 2 * s * t * cy + t * t * by
  return sqrt((x - qx) * (x - qx) + (y - qy) * (y - qy))
}
// The same, but truer for a limb that bends a lot: the nearest place along it is looked for once more.
const bend = (x: number, y: number, ax: number, ay: number, cx: number, cy: number, bx: number, by: number) => {
  const dx = bx - ax
  const dy = by - ay
  let t = clamp(((x - ax) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 0.0000001), 0, 1)
  for (let n = 0; n < 1; n++) {
    const s = 1 - t
    const qx = s * s * ax + 2 * s * t * cx + t * t * bx
    const qy = s * s * ay + 2 * s * t * cy + t * t * by
    const gx = 2 * (s * (cx - ax) + t * (bx - cx))
    const gy = 2 * (s * (cy - ay) + t * (by - cy))
    t = clamp(t + ((x - qx) * gx + (y - qy) * gy) / max(gx * gx + gy * gy, 0.0000001), 0, 1)
  }
  const s = 1 - t
  const qx = s * s * ax + 2 * s * t * cx + t * t * bx
  const qy = s * s * ay + 2 * s * t * cy + t * t * by
  return sqrt((x - qx) * (x - qx) + (y - qy) * (y - qy))
}
// How far a spot is from a long line hung between a and b that sags by `sag` in the middle.
const hung = (x: number, y: number, ax: number, ay: number, bx: number, by: number, sag: number) => {
  const t = clamp((x - ax) / (bx - ax), 0, 1)
  const line = mix(ay, by, t) - 4 * sag * t * (1 - t)
  const slope = (by - ay - 4 * sag * (1 - 2 * t)) / (bx - ax)
  const off = abs(y - line) / sqrt(1 + slope * slope)
  const past = max(max(ax - x, x - bx), 0)
  return sqrt(off * off + past * past)
}
// The top of the far rail, which climbs toward the bow at the right.
const railAt = (xr: number) => RAIL + 0.05 * clamp((0.36 - xr) / 0.36, 0, 1) * clamp((0.36 - xr) / 0.36, 0, 1)

// Everything that holds still. x, y, z: its color. w: 1 on the open sea, below 0 on open sky,
// 2 on his head and hat, and 0 on everything else.
const scene = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const left = 0.165 * wide
  const sunAt = left + SUN_X

  // The sky near sunset: gold on the horizon, then orange, rose, mauve, and blue overhead.
  const s1 = smoothstep(0.4, 0.5, v)
  const s2 = smoothstep(0.47, 0.66, v)
  const s3 = smoothstep(0.62, 0.86, v)
  const s4 = smoothstep(0.8, 1.06, v)
  let r = mix(mix(mix(mix(1, 1, s1), 0.93, s2), 0.52, s3), 0.2, s4)
  let g = mix(mix(mix(mix(0.8, 0.62, s1), 0.45, s2), 0.36, s3), 0.26, s4)
  let b = mix(mix(mix(mix(0.44, 0.36, s1), 0.42, s2), 0.58, s3), 0.54, s4)
  let kind = -1
  // Paint: a new color laid over what is there, where `m` is 1.
  const put = (m: number, cr: number, cg: number, cb: number, ck: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
    kind = mix(kind, ck, m)
  }
  // Ink: a flat shape with a dark line round it. `d` is how far outside the shape a spot is.
  let figure = 0
  const ink = (d: number, cr: number, cg: number, cb: number) => {
    put(smoothstep(LINE + e, LINE - e, d), 0.13, 0.07, 0.09, 0)
    put(smoothstep(e, -e, d), cr, cg, cb, 0)
    figure = max(figure, smoothstep(LINE + e, LINE - e, d))
  }

  // The sun and its glow.
  const sx = xa - sunAt
  const sy = v - SUN_Y
  const glow = exp(-(sx * sx) / 0.22 - (sy * sy) / 0.03)
  r = lit(r, 0.28 * glow)
  g = lit(g, 0.22 * glow)
  b = lit(b, 0.08 * glow)
  put(smoothstep(0.047 + e, 0.047 - e, sqrt(sx * sx + sy * sy)), 1, 0.96, 0.74, -1)

  // Big piled clouds: each is a heap of round puffs, mauve on top and lit warm from below.
  // The same heap, a little smaller and pushed up and away from the sun, is its shaded part: what
  // is left below it is the edge the low sun lights.
  let cover = 0
  let shaded = 0
  const puff = (cx: number, cy: number, big: number) => {
    const px = xa - cx
    const py = v - cy
    cover = max(cover, smoothstep(1, 0.94, sqrt(px * px + py * py * 1.5) / big))
    const qx = px - (cx > sunAt ? 0.1 : -0.1) * big
    const qy = py - 0.2 * big
    shaded = max(shaded, smoothstep(1, 0.9, sqrt(qx * qx + qy * qy * 1.5) / (0.94 * big)))
  }
  if (v > 0.44) {
    // A heap behind the chat, one over the bow, one at the far left, and a low bank far off.
    puff(left + 0.46, 0.6, 0.085)
    puff(left + 0.56, 0.645, 0.12)
    puff(left + 0.68, 0.61, 0.1)
    puff(left + 0.79, 0.585, 0.075)
    puff(left + 0.62, 0.575, 0.11)
    puff(left + 0.37, 0.575, 0.06)
    puff(wide - 0.3, 0.83, 0.075)
    puff(wide - 0.2, 0.87, 0.105)
    puff(wide - 0.08, 0.84, 0.09)
    puff(wide - 0.16, 0.8, 0.1)
    puff(wide + 0.02, 0.8, 0.08)
    puff(left - 0.16, 0.8, 0.09)
    puff(left - 0.06, 0.835, 0.11)
    puff(left + 0.05, 0.815, 0.07)
    puff(left - 0.1, 0.77, 0.1)
    puff(wide - 0.5, 0.47, 0.04)
    puff(wide - 0.42, 0.478, 0.05)
    puff(wide - 0.33, 0.468, 0.036)
    const high = smoothstep(0.5, 0.86, v)
    put(cover, mix(1, mix(0.9, 0.6, high), shaded), mix(mix(0.87, 0.8, high), mix(0.58, 0.44, high), shaded), mix(mix(0.62, 0.7, high), mix(0.56, 0.68, high), shaded), -1)
  }

  // A small island on the horizon, with one palm.
  if (xl > -0.1 && xl < 0.11 && v > 0.39 && v < 0.5) {
    const ix = xl - 0.01
    const hump = HORIZON - 0.002 + 0.024 * clamp(1 - (ix * ix) / 0.0042, 0, 1)
    put(smoothstep(hump + e, hump - e, v) * (v > HORIZON - 0.004 ? 1 : 0), 0.3, 0.22, 0.28, 0)
    const trunk = limb(xl, v, 0.012, 0.42, 0.016, 0.45, 0.026, 0.472)
    put(smoothstep(0.0022 + e, 0.0022 - e, trunk), 0.24, 0.16, 0.2, 0)
    let frond = 9
    for (let k = 0; k < 6; k++) {
      const turn = -0.5 + k * 0.84
      frond = min(frond, limb(xl, v, 0.026, 0.472, 0.026 + 0.02 * cos(turn), 0.486 + 0.01 * sin(turn), 0.026 + 0.036 * cos(turn), 0.47 + 0.016 * sin(turn)))
    }
    put(smoothstep(0.0021 + e, 0.0021 - e, frond), 0.2, 0.19, 0.22, 0)
  }

  // The sea: the color of the sky at the horizon, deep blue-green near the ship.
  if (v < HORIZON) {
    const near = clamp((HORIZON - v) / (HORIZON - RAIL), 0, 1)
    const path = exp(-(sx * sx) / (0.006 + 0.09 * near * near))
    put(1, mix(mix(0.98, 0.32, smoothstep(0, 0.28, near)), 0.07, smoothstep(0.2, 1, near)) + 0.2 * path, mix(mix(0.66, 0.4, smoothstep(0, 0.28, near)), 0.25, smoothstep(0.2, 1, near)) + 0.14 * path, mix(mix(0.46, 0.5, smoothstep(0, 0.28, near)), 0.38, smoothstep(0.2, 1, near)) + 0.04 * path, 1)
  }

  // The ship's far side: a plank wall with posts and a rail on top, and the deck in front of it.
  const top = railAt(xr)
  if (v < top + 0.004) {
    const wall = smoothstep(top + e, top - e, v)
    const post = abs(fract(xa / 0.145 + 0.31) - 0.5) < 0.045 ? 1 : 0
    const seam = fract((v - DECK) / 0.0215) < 0.1 ? 1 : 0
    const shadeW = 0.8 + 0.2 * smoothstep(DECK, top, v)
    put(wall, 0.4 * shadeW, 0.23 * shadeW, 0.14 * shadeW, 0)
    put(wall * seam * 0.55, 0.16, 0.08, 0.06, 0)
    put(wall * post * (v < top - 0.012 ? 1 : 0), 0.3, 0.16, 0.1, 0)
    // The rail on top catches the light.
    put(wall * (v > top - 0.013 ? 1 : 0), 0.66, 0.43, 0.25, 0)
    put(wall * (v > top - 0.0045 ? 1 : 0), 0.9, 0.66, 0.4, 0)
    put(wall * (abs(v - (top - 0.013)) < 0.0014 ? 1 : 0), 0.18, 0.09, 0.07, 0)
  }
  if (v < DECK) {
    // Deck planks, wider toward the viewer, with a butt joint here and there.
    const t = (DECK - v) / DECK
    const row = 7 * sqrt(sqrt(t * t * t))
    const lane = floor(row)
    const tone = 0.9 + 0.2 * hash(lane, 3.1)
    const lightD = 0.62 + 0.38 * smoothstep(1, 0, t)
    put(1, 0.55 * tone * lightD, 0.36 * tone * lightD, 0.21 * tone * lightD, 0)
    put(fract(row) < 0.07 ? 0.7 : 0, 0.17, 0.09, 0.06, 0)
    put(abs(fract(xa / 0.37 + hash(lane, 7.7)) - 0.5) < 0.004 ? 0.6 : 0, 0.17, 0.09, 0.06, 0)
    put(smoothstep(DECK - 0.012, DECK, v) * 0.6, 0.12, 0.06, 0.05, 0)
  }

  if (xl > -0.09 && xl < 0.32) {
    // Ropes from the mast down to the rail.
    const rope = min(dseg(xl, v, MAST_X, 0.64, -0.075, RAIL), dseg(xl, v, MAST_X, 0.64, 0.3, RAIL))
    put(smoothstep(0.0019 + e, 0.0019 - e, rope) * (v > RAIL ? 1 : 0), 0.2, 0.11, 0.09, 0)
    // The mast: a round pole that narrows on the way up, lit on the side toward the sun.
    const mx = xl - MAST_X
    const hw = mix(0.0175, 0.0105, clamp((v - 0.06) / 0.87, 0, 1))
    const pole = smoothstep(hw + e, hw - e, abs(mx)) * (v > 0.05 ? 1 : 0) * (v < 0.935 ? 1 : 0)
    const side = smoothstep(-hw, hw, mx)
    put(pole, mix(0.3, 0.74, side * side), mix(0.17, 0.47, side * side), mix(0.11, 0.27, side * side), 0)
    put(pole * (abs(v - 0.31) < 0.006 || abs(v - 0.55) < 0.006 ? 1 : 0), 0.2, 0.18, 0.2, 0)
    put(smoothstep(0.013 + e, 0.013 - e, sqrt(mx * mx + (v - 0.94) * (v - 0.94))), 0.8, 0.55, 0.3, 0)
    // The wedge that holds it in the deck.
    put(smoothstep(e, -e, pill(mx, v - 0.066, 0.028, 0.013, 0.004)), 0.3, 0.17, 0.11, 0)
    // The yard, and the sail furled under it in soft lumps, tied with rope.
    if (v > 0.61 && v < 0.69) {
      const onYard = xl > -0.025 && xl < 0.255 ? 1 : 0
      const roll = 0.0205 * (0.74 + 0.26 * abs(sin(xl * 70 + 0.4)))
      const sail = onYard * (xl > -0.012 && xl < 0.242 ? 1 : 0) * smoothstep(roll + e, roll - e, abs(v - (YARD_Y - 0.019)))
      const depth = clamp((YARD_Y - 0.002 - v) / 0.04, 0, 1)
      put(smoothstep(roll + LINE + e, roll + LINE - e, abs(v - (YARD_Y - 0.019))) * onYard * (xl > -0.014 && xl < 0.244 ? 1 : 0), 0.2, 0.12, 0.1, 0)
      put(sail, mix(1, 0.8, depth), mix(0.93, 0.62, depth), mix(0.78, 0.52, depth), 0)
      put(sail * (abs(fract(xl / 0.0449 + 0.245) - 0.5) < 0.05 ? 1 : 0), 0.36, 0.2, 0.12, 0)
      put(onYard * smoothstep(0.0075 + e, 0.0075 - e, abs(v - YARD_Y)), 0.5, 0.3, 0.17, 0)
      put(onYard * smoothstep(0.003, 0.001, abs(v - YARD_Y - 0.0045)), 0.8, 0.55, 0.32, 0)
    }
  }

  if (xl > -0.03 && xl < 0.31 && v < 0.24) {
    // The barrel: staves that bulge in the middle, two iron hoops, and a round lid.
    const bx = xl - 0.035
    const by = (v - 0.0975) / 0.0675
    const bulge = 0.0365 + 0.0095 * (1 - by * by)
    const body = smoothstep(bulge + e, bulge - e, abs(bx)) * (abs(by) < 1 ? 1 : 0)
    const roundB = sqrt(max(1 - (bx * bx) / (bulge * bulge), 0))
    put(smoothstep(bulge + LINE + e, bulge + LINE - e, abs(bx)) * (abs(by) < 1.03 ? 1 : 0), 0.13, 0.07, 0.07, 0)
    put(body, mix(0.28, 0.66, roundB * (0.6 + 0.4 * smoothstep(-0.03, 0.04, bx))), mix(0.15, 0.4, roundB), mix(0.1, 0.22, roundB), 0)
    put(body * (abs(fract((bx / bulge) * 2.6 + 0.5) - 0.5) < 0.04 ? 0.6 : 0), 0.18, 0.09, 0.07, 0)
    put(body * (abs(by - 0.62) < 0.1 || abs(by + 0.62) < 0.1 ? 1 : 0), 0.26 + 0.2 * roundB, 0.25 + 0.2 * roundB, 0.29 + 0.2 * roundB, 0)
    ink(oval(bx, v - 0.165, 0.0365, 0.0085), 0.62, 0.4, 0.23)
    // The crate: three boards in a frame, with its lid toward us.
    const cx = xl - 0.2
    const cy = v - 0.076
    ink(pill(cx, cy, 0.052, 0.051, 0.002), 0.58, 0.39, 0.22)
    const inCrate = abs(cx) < 0.052 && abs(cy) < 0.051 ? 1 : 0
    put(inCrate * (abs(abs(cy) - 0.017) < 0.0016 ? 0.8 : 0), 0.2, 0.11, 0.08, 0)
    put(inCrate * (abs(cx) > 0.041 || abs(cy) > 0.041 ? 1 : 0), 0.44, 0.27, 0.15, 0)
    put(inCrate * (abs(abs(cx) - 0.041) < 0.0013 || abs(abs(cy) - 0.041) < 0.0013 ? 0.8 : 0), 0.2, 0.11, 0.08, 0)
    ink(pill(cx, v - 0.1345, 0.055, 0.0075, 0.002), 0.74, 0.52, 0.3)
    // The meat on the bone: a white bone with a knob at each end, through a big roast.
    const my = v - 0.176
    ink(min(dseg(cx, my, -0.078, 0, 0.078, 0) - 0.0062, min(min(oval(cx + 0.081, my - 0.0065, 0.0095, 0.0085), oval(cx + 0.081, my + 0.0065, 0.0095, 0.0085)), min(oval(cx - 0.081, my - 0.0065, 0.0095, 0.0085), oval(cx - 0.081, my + 0.0065, 0.0095, 0.0085)))), 1, 0.97, 0.9)
    const roast = oval(cx, my, 0.052, 0.036)
    ink(roast, 0.66, 0.29, 0.16)
    put(smoothstep(e, -e, roast) * smoothstep(0.016, 0.03, my + 0.4 * cx + 0.012), 0.86, 0.5, 0.27, 0)
    put(smoothstep(e, -e, oval(cx + 0.016, my - 0.014, 0.014, 0.0055)), 0.98, 0.74, 0.48, 0)
    put(smoothstep(e, -e, roast) * (abs(abs(cx) - 0.041) < 0.0013 ? 0.5 : 0), 0.36, 0.13, 0.09, 0)
  }

  if (xr < 0.3 && v > 0.2 && v < 0.72) {
    // The bowsprit, running up and out past the bow.
    const spar = dseg(xr, v, 0.1, railAt(0.1) - 0.006, -0.08, 0.372) - 0.0115
    ink(spar, 0.52, 0.32, 0.18)
    put(smoothstep(e, -e, spar + 0.006) * 0.6, 0.78, 0.53, 0.3, 0)

    // Luffy. "lx" runs from his middle to our right; "ly" runs up from his feet.
    const lx = xa - (wide - HERO_X)
    const ly = v - FEET
    const ax = abs(lx)
    // Sandals, feet, and legs set a little apart.
    ink(pill(ax - 0.045, ly - 0.0055, 0.025, 0.0055, 0.003), 0.5, 0.33, 0.17)
    ink(dseg(ax, ly, 0.029, 0.118, 0.04, 0.026) - 0.0125, 0.97, 0.76, 0.57)
    ink(oval(ax - 0.046, ly - 0.0165, 0.021, 0.0095), 0.97, 0.76, 0.57)
    put(smoothstep(0.0022 + e, 0.0022 - e, dseg(ax, ly, 0.031, 0.021, 0.058, 0.013)), 0.22, 0.12, 0.09, 0)
    // Blue shorts with paler cuffs.
    ink(min(pill(ax - 0.031, ly - 0.15, 0.031, 0.04, 0.006), pill(lx, ly - 0.183, 0.059, 0.016, 0.005)), 0.18, 0.4, 0.78)
    ink(pill(ax - 0.031, ly - 0.1185, 0.0335, 0.0085, 0.004), 0.55, 0.74, 0.93)
    put(smoothstep(0.0013 + e, 0.0013 - e, dseg(lx, ly, 0, 0.17, 0, 0.125)), 0.1, 0.16, 0.36, 0)
    // His chest and shoulders, bare, and the open red vest on either side.
    const half = mix(0.05, 0.063, clamp((ly - 0.19) / 0.1, 0, 1))
    ink(max(max(ax - half, ly - 0.297), 0.19 - ly), 0.97, 0.76, 0.57)
    ink(oval(ax - SHOULDER_X, ly - SHOULDER_Y, 0.0135, 0.0145), 0.97, 0.76, 0.57)
    put(smoothstep(0.0012 + e, 0.0012 - e, dseg(ax, ly, 0.008, 0.262, 0.03, 0.258)), 0.78, 0.5, 0.38, 0)
    put(smoothstep(0.0028 + e, 0.0028 - e, sqrt(lx * lx + (ly - 0.213) * (ly - 0.213))), 0.7, 0.42, 0.32, 0)
    const lapel = mix(0.015, 0.027, clamp((ly - 0.2) / 0.1, 0, 1))
    ink(max(max(lapel - ax, ax - half - 0.004), max(ly - 0.3, 0.199 - ly)), 0.84, 0.13, 0.12)
    // His neck, ears, hair, and head.
    ink(pill(lx, ly - 0.302, 0.0125, 0.013, 0.004), 0.95, 0.72, 0.54)
    ink(oval(lx, ly - 0.36, 0.0525, 0.048), 0.09, 0.08, 0.1)
    ink(oval(ax - 0.047, ly - 0.345, 0.0085, 0.0115), 0.97, 0.76, 0.57)
    ink(oval(lx, ly - 0.347, 0.047, 0.05), 0.98, 0.78, 0.59)
    // Round open eyes, level, with dark pupils and a small light in each.
    ink(oval(ax - EYE_X, ly - EYE_Y, 0.01, 0.012), 1, 1, 1)
    put(smoothstep(0.0052 + e, 0.0052 - e, sqrt((ax - EYE_X) * (ax - EYE_X) + (ly - EYE_Y) * (ly - EYE_Y))), 0.07, 0.06, 0.08, 0)
    put(smoothstep(0.0016 + e, 0.0016 - e, sqrt((lx - EYE_X + 0.0022) * (lx - EYE_X + 0.0022) + (ly - EYE_Y - 0.0024) * (ly - EYE_Y - 0.0024))), 1, 1, 1, 0)
    put(smoothstep(0.0016 + e, 0.0016 - e, sqrt((lx + EYE_X + 0.0022) * (lx + EYE_X + 0.0022) + (ly - EYE_Y - 0.0024) * (ly - EYE_Y - 0.0024))), 1, 1, 1, 0)
    // The small scar under his left eye, which is on our right: a short line and two stitches.
    const scar = min(dseg(lx, ly, 0.0135, 0.3372, 0.0265, 0.3382), min(dseg(lx, ly, 0.0175, 0.3344, 0.0172, 0.3404), dseg(lx, ly, 0.0228, 0.3349, 0.0225, 0.3409)))
    put(smoothstep(0.0011 + e, 0.0011 - e, scar), 0.5, 0.2, 0.16, 0)
    put(smoothstep(0.0011 + e, 0.0011 - e, dseg(lx, ly, -0.0022, 0.3385, 0.002, 0.3368)), 0.6, 0.36, 0.28, 0)
    // The big open grin: a wide crescent of teeth.
    const across = clamp(lx / 0.0265, -1, 1)
    const lip = 0.3235 + 0.006 * across * across
    const jaw = 0.3295 - 0.021 * sqrt(max(1 - across * across, 0))
    const mouth = max(max(ly - lip, jaw - ly), ax - 0.0265)
    ink(mouth, 0.99, 0.98, 0.95)
    put(smoothstep(e, -e, mouth) * smoothstep(0.001 + e, 0.001 - e, abs(ly - (0.5 * (lip + jaw) + 0.0015))), 0.35, 0.25, 0.25, 0)
    // The fringe of black hair under the brim.
    const jag = 0.369 + 0.0085 * abs(fract(lx / 0.0155 + 0.31) - 0.5) * 2
    ink(max(max(jag - ly, ly - 0.393), ax - 0.0455 - 0.1 * (ly - 0.369)), 0.09, 0.08, 0.1)
    // The straw hat: a wide brim, a round crown, and a red band.
    const brim = oval(lx, ly - 0.3955, 0.09, 0.0185)
    ink(brim, 0.97, 0.81, 0.38)
    put(smoothstep(e, -e, brim) * (fract(sqrt((lx * lx) / 0.0081 + ((ly - 0.3955) * (ly - 0.3955)) / 0.00034) * 4.2) < 0.16 ? 0.4 : 0), 0.8, 0.6, 0.24, 0)
    const crown = max(oval(lx, ly - 0.404, 0.0515, 0.046), 0.398 - ly)
    ink(crown, 0.97, 0.81, 0.38)
    put(smoothstep(e, -e, crown) * (fract((ly - 0.404 + 0.25 * lx * lx) / 0.0075) < 0.16 ? 0.4 : 0), 0.8, 0.6, 0.24, 0)
    put(smoothstep(e, -e, crown) * smoothstep(0.02, 0.05, lx + 0.4 * (ly - 0.417)) * 0.22, 0.74, 0.5, 0.2, 0)
    const band = max(crown, max(ly - 0.4155 + 4 * lx * lx, 0.3995 - ly))
    ink(band, 0.82, 0.12, 0.1)
    // The side away from the sun is a shade darker.
    put(0.17 * figure * smoothstep(-0.005, 0.045, lx) * (ly > 0 ? 1 : 0) * (xr < 0.215 ? 1 : 0), 0.35, 0.1, 0.22, 0)
    // His head and hat are marked, so the free arm can pass behind them.
    const headShape = min(min(oval(lx, ly - 0.36, 0.0525, 0.048), oval(lx, ly - 0.347, 0.047, 0.05)), min(min(oval(ax - 0.047, ly - 0.345, 0.0085, 0.0115), brim), crown))
    kind = mix(kind, 2, smoothstep(LINE + e, LINE - e, headShape))
  }
  return vec4(r, g, b, kind)
})

// What the theme remembers, in three texels. Places are parts of the window.
// 0: where the free hand has drifted to (x and y), when a person last pressed (z), and a mark
//    that the buffer has begun (w).
// 1: where the newest punch was aimed (x and y) and when it was thrown (z).
// 2: where the hand was when that punch was thrown (x and y).
const mind: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const hand = mind.at(vec2(0, 0))
  const hit = mind.at(vec2(1, 0))
  const from = mind.at(vec2(2, 0))
  const isNew = first || hand.w < 0.5
  // Where the free hand rests: down by his side.
  const restU = 1 - (HERO_X - SHOULDER_X - 0.018) / wide
  const restV = FEET + SHOULDER_Y - 0.104
  let pressed = 0
  let pressU = hit.x
  let pressV = hit.y
  let overU = restU
  let overV = restV
  let there = 0
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    const isOver = finger.down < 0.5 && finger.gone < 0.001
    pressed = isPress ? 1 : pressed
    pressU = isPress ? finger.at.x / size.x : pressU
    pressV = isPress ? finger.at.y / size.y : pressV
    overU = isOver ? finger.at.x / size.x : overU
    overV = isOver ? finger.at.y / size.y : overV
    there = isOver ? 1 : there
  }
  // One punch at a time: a press while the fist is still out is let go.
  const isPressNow = pressed > 0.5 && time - hit.z > WIND + SHOT + STAY + BACK
  // Now and then he throws two by himself, if nobody has pressed for a while: one straight up,
  // and a few seconds later one up and over his hat.
  const beat = mod(time, STORY)
  const isSecond = beat > 23
  const isStory = time - hand.z > 20 && time - hit.z > 3 && ((beat >= 21.2 && beat < 21.7) || (beat >= 24.8 && beat < 25.3))
  const isThrown = isPressNow || isStory
  // The hand drifts most of the way to the pointer, and back to his side when it leaves.
  const ease = 1 - exp(-dt * 3.2)
  const goalU = mix(restU, overU, 0.66 * there)
  const goalV = mix(restV, overV, 0.66 * there)
  const handU = isNew ? restU : hand.x + (goalU - hand.x) * ease
  const handV = isNew ? restV : hand.y + (goalV - hand.y) * ease
  const aimU = isPressNow ? pressU : 1 - (isSecond ? 0.232 : 0.048) / wide
  const aimV = isPressNow ? pressV : isSecond ? 0.875 : 0.93
  const k = p.cell.x
  return vec4(
    k < 0.5 ? handU : k < 1.5 ? (isThrown ? aimU : hit.x) : isThrown ? (isNew ? restU : hand.x) : from.x,
    k < 0.5 ? handV : k < 1.5 ? (isThrown ? aimV : hit.y) : isThrown ? (isNew ? restV : hand.y) : from.y,
    k < 0.5 ? (isNew ? -99 : isPressNow ? time : hand.z) : k < 1.5 ? (isNew ? -99 : isThrown ? time : hit.z) : 0,
    1,
  )
})

const sea = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const left = 0.165 * wide
  const hand = mind.at(vec2(0, 0))
  const hit = mind.at(vec2(1, 0))
  const from = mind.at(vec2(2, 0))

  const here = scene.sample(vec2(u, v))
  const water = clamp(1 - abs(here.w - 1), 0, 1)
  const sky = clamp(-here.w, 0, 1)
  const head = clamp(here.w - 1, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z
  // Paint: a new color over what is there, where `m` is 1. Shine: light added to it.
  const paint = (m: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
  }
  const shine = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }
  // Ink: a flat shape with a dark line round it, where `m` is 1. `d` is how far outside the
  // shape a spot is.
  const ink = (d: number, cr: number, cg: number, cb: number, m: number) => {
    paint(m * smoothstep(LINE + e, LINE - e, d), 0.13, 0.07, 0.09)
    paint(m * smoothstep(e, -e, d), cr, cg, cb)
  }

  // Rolling waves: rows of swell that close up toward the horizon, pale on their crests, and a
  // path of sun on the water.
  if (v < HORIZON && v > 0.2) {
    const far = 0.3 / (HORIZON - v + 0.018)
    const cx = (xa - 0.5 * wide) * far
    const swell = 0.62 * sin(far * 3.3 + 1.1 * sin(cx * 5.3 + time * 0.3) - time * 0.9) + 0.38 * sin(far * 8.1 - 1.3 * sin(cx * 12.7 - time * 0.45) - time * 1.5 + cx * 1.9)
    const crest = smoothstep(0.42, 0.56, swell)
    const foam = smoothstep(0.8, 0.88, swell)
    const trough = smoothstep(-0.25, -0.5, swell)
    const near = clamp((HORIZON - v) / (HORIZON - RAIL), 0, 1)
    paint(water * 0.42 * crest * (0.4 + 0.6 * near), mix(1, 0.38, near), mix(0.78, 0.66, near), mix(0.6, 0.78, near))
    paint(water * 0.75 * foam * (0.3 + 0.7 * near), mix(1, 0.86, near), mix(0.88, 0.96, near), mix(0.72, 0.97, near))
    paint(water * 0.34 * trough * near, 0.03, 0.12, 0.24)
    const sx = xa - (left + SUN_X)
    const glint = exp(-(sx * sx) / (0.004 + 0.07 * near * near)) * smoothstep(0.2, 0.9, swell) * (0.55 + 0.45 * sin(cx * 9 + far * 5 + time * 2.1))
    shine(water * 0.75 * glint, 1, 0.86, 0.55)
  }

  // A few gulls gliding over the sea, flapping slowly.
  if (v > 0.52 && v < 0.78) {
    let gull = 9
    for (let k = 0; k < 3; k++) {
      const gx = mod(0.22 * wide + k * 0.47 * wide + time * (0.011 + 0.004 * k), wide + 0.2) - 0.1
      const gy = 0.555 + 0.085 * k + 0.012 * sin(time * 0.31 + k * 2.1)
      const span = 0.014 + 0.003 * k
      const flap = 0.006 + 0.006 * sin(time * (5.2 + k) * 0.5 + k)
      const out = abs(xa - gx) / span
      const wing = gy + flap * out + 0.0075 * out * (1 - out)
      gull = min(gull, max(abs(v - wing), (out - 1) * span))
    }
    paint(sky * smoothstep(0.0017 + e, 0.0017 - e, gull), 0.2, 0.14, 0.22)
  }

  // The plain red flag at the mast's top, streaming toward the stern.
  if (xl > -0.01 && xl < 0.112 && v > 0.855 && v < 0.945) {
    const out = MAST_X - 0.0105 - xl
    const along = clamp(out / 0.09, 0, 1)
    const wave = 0.0065 * along * sin(out * 75 - time * 4.6)
    const cloth = max(max(abs(v - FLAG_Y - wave) - 0.024 * (1 - 0.22 * along), out - 0.09), -out)
    const fold = 0.5 + 0.5 * cos(out * 75 - time * 4.6)
    ink(cloth, mix(0.66, 0.93, fold), mix(0.1, 0.2, fold), mix(0.1, 0.16, fold), 1)
  }

  // He blinks now and then.
  const lx = xa - (wide - HERO_X)
  const ly = v - FEET
  if (xr > 0.08 && xr < 0.17 && ly > 0.336 && ly < 0.37) {
    const shut = mod(time, 4.7) < 0.13 ? 1 : 0
    const lid = oval(abs(lx) - EYE_X, ly - EYE_Y, 0.0125, 0.0145)
    paint(shut * smoothstep(e, -e, lid), 0.98, 0.78, 0.59)
    paint(shut * smoothstep(0.0013 + e, 0.0013 - e, dseg(abs(lx), ly, EYE_X - 0.0095, EYE_Y - 0.001, EYE_X + 0.0095, EYE_Y - 0.001)), 0.13, 0.07, 0.09)
  }

  // The punch, if one is under way: the fist winds back, shoots out to its aim, stays a moment,
  // comes back, and wobbles to rest.
  const since = time - hit.z
  const isOut = since < 2.4 ? 1 : 0
  const shoulderX = wide - HERO_X + SHOULDER_X
  const shoulderY = FEET + SHOULDER_Y
  const restX = hand.x * wide
  const restY = hand.y
  const aimX = hit.x * wide
  const aimY = hit.y
  const reachX = aimX - shoulderX
  const reachY = aimY - shoulderY
  const reach = max(sqrt(reachX * reachX + reachY * reachY), 0.001)
  const toX = reachX / reach
  const toY = reachY / reach
  const wound = smoothstep(0, WIND, since)
  const shot = clamp((since - WIND) / SHOT, 0, 1)
  const flown = 1 - (1 - shot) * (1 - shot) * (1 - shot)
  const home = smoothstep(WIND + SHOT + STAY, WIND + SHOT + STAY + BACK, since)
  const after = max(since - (WIND + SHOT + STAY + BACK), 0)
  const wobble = (home > 0.999 ? 1 : 0) * 0.028 * exp(-after * 3.6) * sin(after * 21)
  const startX = from.x * wide
  const startY = from.y
  const fistX = isOut > 0.5 ? mix(mix(mix(startX, min(startX - 0.07 * toX, wide - 0.022), wound), aimX, flown), restX, home) + wobble * toX : restX
  const fistY = isOut > 0.5 ? mix(mix(mix(startY, startY - 0.07 * toY, wound), aimY, flown), restY, home) + wobble * toY : restY
  const taut = isOut * smoothstep(WIND, WIND + SHOT, since) * (1 - smoothstep(WIND + SHOT + STAY, WIND + SHOT + STAY + 0.5 * BACK, since))

  // The long arm: from his right shoulder all the way across to the mast, sagging in the middle,
  // swaying a little, and shaking when a punch goes off.
  const gripX = left + MAST_X + 0.016
  const farX = wide - HERO_X - SHOULDER_X
  const shake = isOut * 0.022 * exp(-since * 2) * sin(since * 13)
  const sag = 0.075 + 0.014 * sin(time * 1.6) + shake
  if (v > 0.44 && v < 0.78) {
    ink(hung(xa, v, gripX, GRIP_Y, farX, shoulderY, sag) - ARM, 0.98, 0.77, 0.58, 1)
  }
  // The hand that grips the mast: four fingers wrapped round it.
  if (xl > 0.07 && xl < 0.16 && v > 0.71 && v < 0.78) {
    const hx = xl - MAST_X - 0.002
    const hy = v - GRIP_Y
    const grip = pill(hx, hy, 0.022, 0.0175, 0.009)
    ink(grip, 0.98, 0.77, 0.58, 1)
    paint(smoothstep(e, -e, grip) * (hx < 0.01 ? 1 : 0) * smoothstep(0.0011 + e, 0.0011 - e, abs(abs(hy) - 0.0045 - (abs(hy) > 0.009 ? 0.0085 : 0)) * (abs(hy) < 0.0155 ? 1 : 9)), 0.55, 0.32, 0.26)
    paint(smoothstep(e, -e, grip) * smoothstep(0.0011 + e, 0.0011 - e, abs(hy)) * (hx < 0.01 ? 1 : 0), 0.55, 0.32, 0.26)
  }

  // The small star where a punch lands.
  const starAge = since - (WIND + 0.7 * SHOT)
  if (starAge > 0 && starAge < 0.34) {
    const dx = xa - aimX
    const dy = v - aimY
    const point = abs(fract(atan(dy, dx) * 1.1141 + 0.2) - 0.5) * 2
    const spikes = 0.34 + 0.66 * point * point
    const burst = (0.045 + 0.16 * starAge) * spikes
    const away = sqrt(dx * dx + dy * dy)
    const fade = 1 - starAge / 0.34
    paint(fade * smoothstep(burst + 0.005 + e, burst + 0.005 - e, away), 0.98, 0.42, 0.14)
    paint(fade * smoothstep(burst + e, burst - e, away), 1, 0.97, 0.72)
  }

  // The free arm and its fist: bent and hanging when it rests, drooping as it reaches, and
  // pulled straight in a punch.
  const spanX = fistX - shoulderX
  const spanY = fistY - shoulderY
  const span = sqrt(spanX * spanX + spanY * spanY)
  const bendX = 0.5 * (shoulderX + fistX) + 0.07 * exp(-span * 7) * (1 - taut)
  const bendY = 0.5 * (shoulderY + fistY) - 0.3 * span * (1 - taut) * smoothstep(0.1, 0.5, span)
  // The arm passes behind his head and hat; a fist that is out in a punch is in front of everything.
  const front = 1 - head
  const fistFront = max(front, taut)
  const free = bend(xa, v, shoulderX, shoulderY, bendX, bendY, fistX, fistY)
  ink(free - ARM, 0.98, 0.77, 0.58, front)
  const fx = xa - fistX
  const fy = v - fistY
  const fist = sqrt(fx * fx + fy * fy) - 0.0175
  ink(fist, 0.98, 0.77, 0.58, fistFront)
  // Knuckles, across the way the arm points.
  const armX = spanX / max(span, 0.001)
  const armY = spanY / max(span, 0.001)
  const alongF = fx * armX + fy * armY
  const acrossF = fy * armX - fx * armY
  paint(fistFront * smoothstep(e, -e, fist + 0.003) * smoothstep(0.0011 + e, 0.0011 - e, abs(abs(acrossF) - 0.006)) * (alongF > -0.002 ? 1 : 0), 0.6, 0.36, 0.28)
  paint(fistFront * smoothstep(e, -e, fist + 0.003) * smoothstep(0.0011 + e, 0.0011 - e, abs(alongF + 0.003)), 0.6, 0.36, 0.28)

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.72 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.28 * (ex * ex + ey * ey))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.02 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [scene, mind, sea] })
