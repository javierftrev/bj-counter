/**
 * Genera los iconos PWA desde SVG con sharp:
 *   public/icons/icon-192.png · icon-512.png · icon-maskable.png ·
 *   apple-touch-icon.png (180, fondo sólido) · favicon.svg
 *
 * Correr: node scripts/generate-icons.mjs
 */
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'icons')
mkdirSync(outDir, { recursive: true })

const BG = '#0B1017'
const ACCENT = '#4C8DFF'
const CARD = '#F4F7FB'
const INK = '#101623'

/** Pica clásica centrada en (0,0), ~200 de alto. */
const SPADE_PATH =
  'M0,-104 C-34,-52 -88,-20 -88,28 C-88,62 -62,86 -32,86 C-20,86 -9,82 0,74 ' +
  'C-4,104 -14,122 -30,134 L30,134 C14,122 4,104 0,74 C9,82 20,86 32,86 ' +
  'C62,86 88,62 88,28 C88,-20 34,-52 0,-104 Z'

/**
 * Arte principal: dos naipes en abanico (dorso accent detrás, As de picas al
 * frente) sobre fondo oscuro con halo del accent.
 * `scale` < 1 encoge el arte hacia el centro (safe zone del maskable).
 * `rounded` false = fondo cuadrado full-bleed (maskable / apple).
 */
function artSvg({ scale = 1, rounded = true } = {}) {
  const r = rounded ? 100 : 0
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="halo" cx="0.32" cy="0.22" r="1.05">
      <stop offset="0" stop-color="${ACCENT}" stop-opacity="0.28"/>
      <stop offset="0.55" stop-color="${ACCENT}" stop-opacity="0.06"/>
      <stop offset="1" stop-color="${ACCENT}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cardback" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${ACCENT}"/>
      <stop offset="1" stop-color="#2E6BDF"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${r}" fill="${BG}"/>
  <rect width="512" height="512" rx="${r}" fill="url(#halo)"/>
  <g transform="translate(256 262) scale(${scale})">
    <g transform="rotate(-16) translate(-46 -12)">
      <rect x="-104" y="-150" width="208" height="300" rx="24" fill="url(#cardback)"/>
      <rect x="-84" y="-130" width="168" height="260" rx="14" fill="none"
            stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="7"/>
    </g>
    <g transform="rotate(7) translate(34 4)">
      <rect x="-104" y="-150" width="208" height="300" rx="24" fill="${CARD}"/>
      <text x="-84" y="-96" font-family="Georgia, 'Times New Roman', serif" font-size="64"
            font-weight="bold" fill="${INK}">A</text>
      <g transform="translate(10 22) scale(0.62)">
        <path d="${SPADE_PATH}" fill="${INK}"/>
      </g>
    </g>
  </g>
</svg>`
}

/** Favicon: pica sola sobre rounded square — legible a 16px. */
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${BG}"/>
  <g transform="translate(32 33) scale(0.20)">
    <path d="${SPADE_PATH}" fill="${ACCENT}"/>
  </g>
</svg>`

async function rasterize(svg, size, file) {
  await sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size)
    .png()
    .toFile(join(outDir, file))
  console.log(`✓ ${file} (${size}px)`)
}

await rasterize(artSvg(), 192, 'icon-192.png')
await rasterize(artSvg(), 512, 'icon-512.png')
await rasterize(artSvg({ scale: 0.72, rounded: false }), 512, 'icon-maskable.png')
await rasterize(artSvg({ scale: 0.88, rounded: false }), 180, 'apple-touch-icon.png')
writeFileSync(join(outDir, 'favicon.svg'), faviconSvg)
console.log('✓ favicon.svg')
