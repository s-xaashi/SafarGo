import type { BodyType } from '../types'

/**
 * Side-profile illustrations used as SAMPLE vehicle images until real photos
 * come from the backend. Each returns a normal image URL, so the interface
 * treats them exactly as it will treat uploaded photos.
 */
interface Shape {
  body: string
  glass: string[]
  /** Door cuts and creases. */
  lines: string
  handles: [number, number][]
  wheels: [number, number]
  radius: number
  head: string
  tail: string
  extra?: string
}

const GROUND = 146

const shapes: Record<BodyType, Shape> = {
  sedan: {
    body: 'M20 108C17 98 18 86 24 79C34 74 56 72 80 70C104 50 128 40 166 39C204 38 230 48 262 70C304 74 344 80 364 92C376 99 380 110 377 122C375 128 370 129 362 129L32 129C22 128 21 118 20 108Z',
    glass: ['M94 71C112 55 131 47 160 46L163 72Z', 'M169 46C202 46 222 54 247 73L172 72Z'],
    lines: 'M166 73C169 92 168 112 162 126M104 74C100 84 108 92 118 104M252 75C260 92 258 112 250 126M28 90C120 84 250 86 352 96',
    handles: [[124, 84], [186, 85]],
    wheels: [84, 308], radius: 25,
    head: 'M340 88C356 91 368 97 373 104C360 104 348 100 340 88Z',
    tail: 'M22 82L46 80C46 87 34 91 19 91Z',
  },
  hatchback: {
    body: 'M40 112C36 98 38 82 46 72C56 54 70 44 92 41C132 36 176 36 204 40C230 45 250 58 274 74C312 78 342 84 356 96C364 104 366 114 363 123C361 128 356 129 348 129L52 129C43 128 42 120 40 112Z',
    glass: ['M66 71C74 56 88 49 104 48L150 46L152 73Z', 'M158 46C196 45 218 50 256 75L161 73Z'],
    lines: 'M155 74C158 92 157 112 152 126M262 78C268 92 266 112 258 126M44 88C140 82 260 86 342 98',
    handles: [[104, 84], [174, 85]],
    wheels: [94, 298], radius: 25,
    head: 'M326 86C342 89 354 96 358 106C344 106 332 100 326 86Z',
    tail: 'M44 74L62 76C62 88 52 94 39 94Z',
  },
  coupe: {
    body: 'M18 110C15 100 17 88 24 82C44 76 66 74 86 71C118 54 146 46 178 46C212 46 234 56 262 74C310 77 352 85 372 98C381 105 383 115 380 123C378 129 372 130 364 130L30 130C21 129 20 120 18 110Z',
    glass: ['M112 72C130 60 146 54 160 53L156 75Z', 'M167 53C204 51 222 60 246 77L163 75Z'],
    lines: 'M158 77C148 92 150 112 158 128M250 78C262 92 262 112 254 128M26 94C80 84 130 92 170 100C230 106 300 98 362 102',
    handles: [[166, 88]],
    wheels: [84, 312], radius: 27,
    head: 'M346 93C362 96 374 102 378 110C364 110 352 105 346 93Z',
    tail: 'M20 88L52 84C50 92 36 96 18 96Z',
    extra: '<path d="M18 80L56 72L54 76L24 84Z" fill="PAINT"/>',
  },
  suv: {
    body: 'M28 110C25 94 26 74 32 60C36 42 44 33 60 31C110 27 176 27 212 31C232 34 248 48 266 66C308 69 346 73 362 82C372 90 374 106 371 121C369 127 364 128 356 128L40 128C31 127 30 120 28 110Z',
    glass: ['M44 63C46 47 52 41 62 40L98 38L99 64Z', 'M106 38L164 37L166 65L107 64Z', 'M172 37C212 37 222 44 248 67L174 65Z'],
    lines: 'M169 67C172 88 172 108 166 124M102 66C100 84 104 92 112 104M254 70C262 88 260 110 252 124M32 80C130 74 260 78 356 88',
    handles: [[116, 78], [182, 79]],
    wheels: [88, 304], radius: 29,
    head: 'M336 78L364 85C368 91 368 96 366 99C350 98 340 92 336 78Z',
    tail: 'M32 60L44 66L42 90L28 90C28 78 29 68 32 60Z',
    extra: '<path d="M64 28L206 28" stroke="#2b2d31" stroke-width="3" stroke-linecap="round"/>',
  },
  pickup: {
    body: 'M16 110L17 68C17 65 19 64 22 64L150 66C154 48 160 37 174 35C200 32 224 33 236 37C252 44 264 56 276 69C316 72 352 76 368 86C376 93 377 108 374 121C372 127 368 128 360 128L28 128C18 127 16 120 16 110Z',
    glass: ['M163 67C166 50 172 43 182 42L204 41L205 68Z', 'M211 41C232 41 242 50 258 70L213 68Z'],
    lines: 'M152 68L152 126M208 70C211 90 210 110 204 124M264 74C270 90 268 110 260 124M20 80L148 82M156 84C220 80 300 82 360 92',
    handles: [[168, 80], [220, 81]],
    wheels: [84, 312], radius: 29,
    head: 'M342 80L369 88C373 94 373 99 371 102C356 101 346 95 342 80Z',
    tail: 'M17 68L28 68L28 94L16 94Z',
  },
  van: {
    body: 'M20 112L22 38C23 24 30 19 44 18L262 18C290 19 306 36 326 66C348 72 362 78 368 88C373 98 373 110 371 121C369 127 364 128 356 128L32 128C22 127 20 120 20 112Z',
    glass: ['M36 58L38 34C39 30 42 29 46 29L108 29L108 59Z', 'M116 29L186 29L186 60L116 59Z', 'M194 29L240 29L242 62L194 60Z', 'M250 29C276 29 290 42 308 66L254 63Z'],
    lines: 'M190 22L190 126M112 22L112 104M246 66L246 126M24 78C120 74 260 76 362 92M116 70L190 70',
    handles: [[198, 76], [252, 78]],
    wheels: [84, 306], radius: 26,
    head: 'M340 76C356 80 366 86 369 95C354 96 344 90 340 76Z',
    tail: 'M22 56L32 56L31 88L21 88Z',
  },
}

function wheel(cx: number, r: number) {
  const cy = GROUND - r
  const rim = r * 0.7
  const spokes = [0, 72, 144, 216, 288]
    .map((a) => `<path transform="rotate(${a} ${cx} ${cy})" d="M${cx - 2.2} ${cy}L${cx - 4.6} ${cy - rim + 1}L${cx + 4.6} ${cy - rim + 1}L${cx + 2.2} ${cy}Z" fill="url(#rim)"/>`)
    .join('')
  return `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="#101114"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#1d1f23"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${rim}" fill="#34373d"/><circle cx="${cx}" cy="${cy}" r="${rim}" fill="none" stroke="#c9ccd1" stroke-width="1.8"/>` +
    `${spokes}<circle cx="${cx}" cy="${cy}" r="3.6" fill="#8b8f96"/>`
}

export type ArtView = 'side' | 'front' | 'rear' | 'wheel'

const viewBoxes: Record<ArtView, string> = {
  side: '0 0 400 164',
  front: '214 36 180 117',
  rear: '6 36 180 117',
  wheel: '246 68 124 81',
}

export function carArt(type: BodyType, paint: string, view: ArtView = 'side') {
  const s = shapes[type]
  const [rear, front] = s.wheels
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBoxes[view]}" width="800" height="${view === 'side' ? 328 : 520}">
<defs>
<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".4" stop-color="#fff" stop-opacity=".1"/><stop offset=".56" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".46"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#59626c"/><stop offset=".45" stop-color="#252a30"/><stop offset="1" stop-color="#14171a"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset="1" stop-color="#a6abb2"/></linearGradient>
<radialGradient id="ground"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".7" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<clipPath id="clip"><path d="${s.body}"/></clipPath>
</defs>
<ellipse cx="198" cy="147" rx="192" ry="10" fill="url(#ground)"/>
${(s.extra ?? '').replace('PAINT', paint)}
<path d="${s.body}" fill="${paint}"/>
<path d="${s.body}" fill="url(#shade)"/>
<g clip-path="url(#clip)">
<rect x="0" y="119" width="400" height="14" fill="#17181b"/>
<path d="${s.lines}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.3"/>
<path d="${s.lines}" transform="translate(0 1.4)" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".8"/>
<path d="${s.head}" fill="#f6f8fa" stroke="#2b2d31" stroke-opacity=".5"/>
<path d="${s.tail}" fill="#c3131b" stroke="#5c070b" stroke-opacity=".6"/>
<circle cx="${rear}" cy="${GROUND - s.radius}" r="${s.radius + 6}" fill="#0c0d0f"/><circle cx="${front}" cy="${GROUND - s.radius}" r="${s.radius + 6}" fill="#0c0d0f"/>
</g>
${s.glass.map((g) => `<path d="${g}" fill="url(#glass)" stroke="#0d0f11" stroke-width="1.6" stroke-linejoin="round"/>`).join('')}
${s.handles.map(([x, y]) => `<rect x="${x}" y="${y}" width="14" height="3" rx="1.5" fill="#000" fill-opacity=".35"/><rect x="${x}" y="${y - 0.8}" width="14" height="2" rx="1" fill="#fff" fill-opacity=".5"/>`).join('')}
${wheel(rear, s.radius)}${wheel(front, s.radius)}
</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\n/g, ''))}`
}
