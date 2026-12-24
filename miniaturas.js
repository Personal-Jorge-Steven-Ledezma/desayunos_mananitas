/**
 * DESAYUNOS MAÑANITAS — Miniaturas WebP de las fotos de producto
 * Uso: npm run miniaturas   (requiere `npm install` una vez)
 *
 * Por cada foto en productos/[id]/img/ crea productos/[id]/img/thumb/[nombre].webp
 * (600 px de ancho) para el catálogo y los productos relacionados, e img/mini/[nombre].webp
 * (200 px) para las miniaturas de la galería; si una miniatura no existe, usa la foto original.
 * Además crea img/portada/[nombre].webp (1000 px) de la foto principal, para que la página abra rápido.
 */

const fs    = require('fs');
const path  = require('path');
const sharp = require('sharp');
const TEXTOS = require('./js/textos.js');

const OUTPUT_DIR = path.join(__dirname, 'productos');
const IMG_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

async function main() {
  let created = 0, skipped = 0, removed = 0;

  for (const id of fs.readdirSync(OUTPUT_DIR)) {
    const imgDir = path.join(OUTPUT_DIR, id, 'img');
    if (!fs.existsSync(imgDir)) continue;

    const thumbDir = path.join(imgDir, 'thumb');
    const photos = fs.readdirSync(imgDir)
      .filter(f => IMG_EXTENSIONS.includes(path.extname(f).toLowerCase()));
    const expected = new Set(photos.map(f => path.parse(f).name + '.webp'));

    if (photos.length && !fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir);

    for (const f of photos) {
      const src  = path.join(imgDir, f);
      const dest = path.join(thumbDir, path.parse(f).name + '.webp');
      const mini = path.join(imgDir, 'mini', path.parse(f).name + '.webp');
      if (!fs.existsSync(mini) || fs.statSync(mini).mtimeMs < fs.statSync(src).mtimeMs) {
        fs.mkdirSync(path.dirname(mini), { recursive: true });
        await sharp(src).rotate().resize({ width: 200, height: 200, fit: 'cover' }).webp({ quality: 70 }).toFile(mini);
        created++;
      }
      if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) {
        skipped++;
        continue;
      }
      await sharp(src).rotate().resize({ width: 600, withoutEnlargement: true }).webp({ quality: 72 }).toFile(dest);
      created++;
    }

    // Foto principal: la misma regla de generate.js (la elegida en textos.js o la primera)
    const cover = (TEXTOS[id] && TEXTOS[id].foto) || [...photos].sort()[0];
    const coverDir = path.join(imgDir, 'portada');
    if (cover) {
      const src = path.join(imgDir, cover), name = path.parse(cover).name + '.webp', dest = path.join(coverDir, name);
      if (!fs.existsSync(dest) || fs.statSync(dest).mtimeMs < fs.statSync(src).mtimeMs) {
        fs.mkdirSync(coverDir, { recursive: true });
        await sharp(src).rotate().resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 74 }).toFile(dest);
        created++;
      }
      for (const t of fs.readdirSync(coverDir)) {
        if (t !== name) { fs.unlinkSync(path.join(coverDir, t)); removed++; }
      }
    }

    // Borra miniaturas de fotos que ya no existen
    for (const d of [thumbDir, path.join(imgDir, 'mini')]) {
      if (!fs.existsSync(d)) continue;
      for (const t of fs.readdirSync(d)) {
        if (!expected.has(t)) { fs.unlinkSync(path.join(d, t)); removed++; }
      }
    }
  }

  console.log(`✅ Miniaturas: ${created} creadas, ${skipped} al día, ${removed} borradas.`);
  console.log('   Ahora corre: node generate.js');
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
