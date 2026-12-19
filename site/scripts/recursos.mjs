// Gera fotos otimizadas, sprite de ícones e fontes em public/. Rode com: npm run recursos
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const ORIGEM = '../LandingPage/src/assets/'
const UPLOADS = '../Back/static/uploads/'
const fotos = {
  // corta a borda direita, onde há entulho
  'pula-pula-festa': { de: UPLOADS + 'Pula_pula_medio.jpg', corte: { left: 0, top: 0, width: 945, height: 1103 } },
  'pula-pula-medio': { de: ORIGEM + 'pula_pula.jpg' },
  'pula-pula-grande': { de: ORIGEM + 'Pula_pula_grande.jpg' },
  'casa-bolinha-pequena': { de: ORIGEM + 'casa_bolinha.jpg' },
  'casa-bolinha-grande': { de: ORIGEM + 'piscina_bolinha.jpg' },
  // corta a borda direita, onde aparece uma pessoa
  toboga: { de: ORIGEM + 'toboga.jpg', corte: { left: 0, top: 0, width: 826, height: 1080 } },
}
for (const [nome, { de, corte }] of Object.entries(fotos)) {
  for (const largura of [480, 820]) {
    let img = sharp(de)
    if (corte) img = img.extract(corte)
    img = img.resize({ width: largura, withoutEnlargement: true })
    await img.clone().avif({ quality: 52 }).toFile(`public/fotos/${nome}-${largura}.avif`)
    await img.clone().webp({ quality: 74 }).toFile(`public/fotos/${nome}-${largura}.webp`)
  }
}

await sharp(ORIGEM + 'logo_castro.png').trim({ threshold: 20 }).resize({ height: 168 })
  .webp({ quality: 88 }).toFile('public/logo.webp')
await sharp(ORIGEM + 'play.png').resize(64, 64, { fit: 'contain', background: '#0000' }).png().toFile('public/favicon.png')
await sharp(ORIGEM + 'play.png').resize(180, 180, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' })
  .png().toFile('public/apple-touch-icon.png')

const icones = ['whatsapp', 'instagram', 'plus', 'minus', 'map-marker',
  'home', 'calendar', 'list', 'box', 'wallet', 'cog', 'sign-out', 'trash', 'pencil', 'chevron-left', 'chevron-right', 'times', 'ban']
const simbolos = await Promise.all(icones.map(async (nome) => {
  const svg = await readFile(`node_modules/primeicons/raw-svg/${nome}.svg`, 'utf8')
  const miolo = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace('</svg>', '').replace(/ id="[^"]*"/g, '')
  return `<symbol id="${nome}" viewBox="0 0 24 24">${miolo}</symbol>`
}))
await writeFile('public/icones.svg', `<svg xmlns="http://www.w3.org/2000/svg">${simbolos.join('')}</svg>\n`)

for (const f of ['fredoka', 'figtree']) {
  await copyFile(`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`, `public/fontes/${f}.woff2`)
}
