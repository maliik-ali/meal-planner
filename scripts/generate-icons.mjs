import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

function icon(size, maskable) {
  const radius = maskable ? 0 : Math.round(size * 0.22)
  const scale = maskable ? 0.58 : 0.72
  const shift = ((1 - scale) / 2) * 512
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="#1B6B45"/>
  <g transform="translate(${(shift * size) / 512} ${(shift * size) / 512}) scale(${(scale * size) / 512})">
    <circle cx="256" cy="280" r="168" fill="#F6F1E7"/>
    <ellipse cx="256" cy="318" rx="118" ry="40" fill="#E08A2C"/>
    <ellipse cx="256" cy="306" rx="118" ry="22" fill="#F6D7A8"/>
    <path d="M176 230c28-62 58-86 80-86 12 48 40 72 74 74-36 10-86 10-154 12z" fill="#1B6B45"/>
    <path d="M214 168c10 28 10 48 0 70" fill="none" stroke="#F6F1E7" stroke-width="10" stroke-linecap="round"/>
    <path d="M248 150c10 34 10 56 0 82" fill="none" stroke="#F6F1E7" stroke-width="10" stroke-linecap="round"/>
  </g>
</svg>`
}

await mkdir('public/icons', { recursive: true })

const files = [
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
  ['public/apple-touch-icon.png', 180, false],
]

for (const [file, size, maskable] of files) {
  await sharp(Buffer.from(icon(size, maskable))).png().toFile(file)
}
