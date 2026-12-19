// Redesenha a foto no navegador: diminui o peso e descarta localização e outros dados do arquivo.
const LIMITE = 260000

export async function prepararFoto(arquivo) {
  let img
  try { img = await createImageBitmap(arquivo) } catch { throw new Error('Não deu para abrir essa foto. Use JPEG, PNG ou WebP.') }
  for (const [lado, qualidade] of [[1000, 0.8], [1000, 0.65], [820, 0.6], [640, 0.55]]) {
    const escala = Math.min(1, lado / Math.max(img.width, img.height))
    const tela = document.createElement('canvas')
    tela.width = Math.round(img.width * escala)
    tela.height = Math.round(img.height * escala)
    const ctx = tela.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, tela.width, tela.height)
    ctx.drawImage(img, 0, 0, tela.width, tela.height)
    const gerar = (tipo) => new Promise((ok) => tela.toBlob(ok, tipo, qualidade))
    let blob = await gerar('image/webp')
    if (blob?.type !== 'image/webp') blob = await gerar('image/jpeg') // Safari não grava WebP
    if (blob && blob.size <= LIMITE) return paraBase64(blob)
  }
  throw new Error('Essa foto é pesada demais. Tente outra.')
}

function paraBase64(blob) {
  return new Promise((ok, falha) => {
    const l = new FileReader()
    l.onload = () => ok(l.result.split(',')[1])
    l.onerror = () => falha(new Error('Não deu para ler a foto.'))
    l.readAsDataURL(blob)
  })
}
