/**
 * DESAYUNOS MAÑANITAS — Generador de páginas de producto
 * Uso: node generate.js
 *
 * Lee js/products.js y genera productos/[slug]/index.html por cada producto.
 */

const fs   = require('fs');
const path = require('path');

const PRODUCTS   = require('./js/products.js');
const TEXTOS     = require('./js/textos.js');
const CARD       = require('./js/card.js');
const WA_NUMBER  = CARD.WA;
const BASE_URL   = 'https://desayunosmananitas.com';   // igual que CNAME: con www, Google recibe una redirección
const ROOT       = __dirname;
const OUTPUT_DIR = path.join(ROOT, 'productos');

// ── Helpers ──────────────────────────────────────────────────────────────────

const IMG_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

/** Escanea productos/[id]/img/ y devuelve los nombres de archivo ordenados */
function scanPhotos(productId) {
  const imgDir = path.join(OUTPUT_DIR, productId, 'img');
  if (!fs.existsSync(imgDir)) return [];
  const files = fs.readdirSync(imgDir)
    .filter(f => IMG_EXTENSIONS.includes(path.extname(f).toLowerCase()))
    .sort();
  // La foto principal elegida en js/textos.js va primero
  const cover = TEXTOS[productId] && TEXTOS[productId].foto;
  if (cover && !files.includes(cover)) throw new Error(`js/textos.js: no existe la foto "${cover}" de ${productId}`);
  return files
    .sort((a, b) => (b === cover) - (a === cover))
    .map(f => encodeURIComponent(f).replace(/%20/g, '%20'));
}

/** Cuadrito de la galería (200 px); si no existe, la miniatura normal */
function miniFor(productId, photo) {
  const name = path.parse(decodeURIComponent(photo)).name + '.webp';
  return fs.existsSync(path.join(OUTPUT_DIR, productId, 'img', 'mini', name)) ? 'mini/' + encodeURIComponent(name) : thumbFor(productId, photo);
}

/** Miniatura WebP (creada con `npm run miniaturas`) o, si no existe, la foto original */
function thumbFor(productId, photo) {
  const name = path.parse(decodeURIComponent(photo)).name + '.webp';
  return fs.existsSync(path.join(OUTPUT_DIR, productId, 'img', 'thumb', name))
    ? 'thumb/' + encodeURIComponent(name)
    : photo;
}

/** ¿La edición de temporada ya terminó? (`until` = AAAA-MM-DD, incluido) */
function isExpired(product) {
  return Boolean(product.until) && new Date() > new Date(`${product.until}T23:59:59`);
}

/** ¿Se ofrece hoy? (activo y sin edición vencida) — igual que isVisible en js/catalog.js */
function isAvailable(product) {
  return product.active !== false && !isExpired(product);
}

const { formatPrice, esc, waUrl: waLink } = CARD;

// Ediciones terminadas: se consulta disponibilidad en vez de pedir directo
function waAskLink(product) {
  const text = encodeURIComponent(`Hola, vi el ${product.name} en la página. ¿Todavía lo pueden preparar o me recomiendan algo parecido?`);
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
}

// ── Piezas del pedido (tarifas y ocasiones vienen de js/card.js) ─────────────

const ZONA_ICONOS = { cali: '🏙️', 'ciudad-del-campo': '🏘️', jamundi: '🌿', yumbo: '🏭', candelaria: '🌾' };
const zonasTexto = CARD.ZONAS.map(z => `${z.nombre} ${formatPrice(z.precio)}`).join(' · ');
const zonasOptions = '<option value="">Elige el municipio</option>' +
  CARD.ZONAS.map(z => `<option value="${z.id}">${z.nombre} (+${formatPrice(z.precio)})</option>`).join('') +
  '<option value="otro">Otro lugar</option>';

/** Horas de entrega cada media hora; data-ini/data-fin sirven para avisar si falta poco */
function horasOptions() {
  const texto = min => {
    const h = Math.floor(min / 60), m = String(min % 60).padStart(2, '0');
    return `${h > 12 ? h - 12 : h}:${m} ${h < 12 ? 'a.m.' : 'p.m.'}`;
  };
  const reloj = min => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  const grupo = (label, franja, ini, fin) => {
    let html = `<optgroup label="${label}"><option value="${franja}" data-ini="${reloj(ini)}" data-fin="${reloj(fin)}">Cualquier hora, ${texto(ini)} a ${texto(fin)}</option>`;
    for (let t = ini; t <= fin; t += 30) html += `<option value="${texto(t)}" data-ini="${reloj(t)}" data-fin="${reloj(t)}">${texto(t)}</option>`;
    return html + '</optgroup>';
  };
  return '<option value="">Sin definir</option>' +
    grupo('En la mañana', 'en la mañana, entre 5:30 y 11:00 a.m.', 330, 660) +
    grupo('En la tarde', 'en la tarde, entre 2:00 y 4:30 p.m.', 840, 990);
}

/** Municipio, total y datos opcionales; js/pedido.js los lleva al mensaje de WhatsApp */
function pedidoForm(product) {
  return `<form class="pedido" id="pedido" data-name="${esc(product.name)}" data-price="${product.price}" autocomplete="off">
        <div class="campo">
          <label for="pedidoZona">¿Dónde entregamos tu sorpresa?</label>
          <select id="pedidoZona" class="sort-select">${zonasOptions}</select>
        </div>
        <div aria-live="polite">
          <div id="pedidoCuenta" hidden>
            <dl class="pedido-cuenta">
              <div><dt>Domicilio estimado</dt><dd id="pedidoDomicilio"></dd></div>
              <div class="pedido-total"><dt>Total estimado</dt><dd id="pedidoTotal"></dd></div>
            </dl>
            <p class="campo-nota">El domicilio puede variar según la dirección exacta.</p>
          </div>
          <p class="campo-nota" id="pedidoOtraZona" hidden>Escríbenos tu barrio y te confirmamos si llegamos y cuánto cuesta.</p>
        </div>
        <details class="pedido-mas">
          <summary>Personalizar mi sorpresa <span>(opcional)</span></summary>
          <div class="pedido-campos">
            <div class="campo">
              <label for="pedidoFecha">Fecha deseada</label>
              <input type="date" id="pedidoFecha" aria-describedby="pedidoFechaError">
            </div>
            <div class="campo">
              <label for="pedidoHora">Hora deseada</label>
              <select id="pedidoHora" class="sort-select">${horasOptions()}</select>
            </div>
            <p class="campo-error" id="pedidoFechaError" role="alert" hidden></p>
            <div class="campo campo-ancho">
              <label for="pedidoOcasion">Ocasión</label>
              <select id="pedidoOcasion" class="sort-select"><option value="">Sin definir</option>${CARD.OCASIONES.map(o => `<option value="${o.id}">${o.nombre}</option>`).join('')}</select>
            </div>
            <div class="campo campo-ancho">
              <label for="pedidoMensaje">Mensaje para la tarjeta</label>
              <textarea id="pedidoMensaje" rows="2" maxlength="300" placeholder="¡Feliz cumpleaños! Te queremos mucho."></textarea>
            </div>
            <p class="campo-nota campo-ancho">Te confirmamos la fecha y la hora por WhatsApp. Lo que escribas aquí no se guarda.</p>
          </div>
        </details>
        <p class="pedido-aviso" id="pedidoAviso" role="status" hidden></p>
      </form>`;
}

const WA_INFO = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Hola, quiero más información sobre los desayunos')}`;

const WA_SVG = '<svg class="wa-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.4-.5.3-.5v-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.4 13.4 0 0 0 5.2 4.6c.7.3 1.3.5 1.7.6a4.2 4.2 0 0 0 1.9.1 3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.2-.3-.2-.6-.4zM12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.2 24l6.4-1.7a11.8 11.8 0 0 0 5.4 1.4h.1A11.8 11.8 0 0 0 20.5 3.5z"/></svg>';

function waShareLink(product) {
  const text = encodeURIComponent(
    `¡Mira este increíble desayuno sorpresa! 🎁\n${product.name} por ${formatPrice(product.price)}\n${BASE_URL}/productos/${product.id}/`
  );
  return `https://wa.me/?text=${text}`;
}

const DIA_NINO_IDS = [
  'princesa-peach-dulce-galaxy',
  'galaxy-girl-nivel-estrella',
  'nivel-1-aventura-mario',
  'power-up-bros-desayuno-pro',
];

function getRelated(product, allProducts) {
  const all = allProducts.filter(p => p.id === product.id || !isExpired(p));
  // Productos de la edición Día del Niño: siempre recomiendan los otros 3 de la edición primero
  if (DIA_NINO_IDS.includes(product.id)) {
    const edicion = all.filter(p => p.id !== product.id && DIA_NINO_IDS.includes(p.id));
    const resto   = all.filter(p => p.id !== product.id && !DIA_NINO_IDS.includes(p.id));
    return [...edicion, ...resto].slice(0, 3);
  }
  // Resto: prefiere misma categoría, distinto producto
  const sameCat = all.filter(p => p.id !== product.id && p.category === product.category);
  const others  = all.filter(p => p.id !== product.id && p.category !== product.category);
  const pool    = [...sameCat, ...others];
  const seed = product.id.charCodeAt(0);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = (seed * (i + 1)) % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

// ── Template HTML ────────────────────────────────────────────────────────────

function buildHTML(product, related, photos, photosMap) {
  const expired  = isExpired(product);
  const orderUrl = expired ? waAskLink(product) : waLink(product);
  const orderCta = expired ? 'Consultar por WhatsApp' : 'Pedir por WhatsApp';
  // js/pedido.js mantiene al día todos los enlaces marcados con data-pedido
  const orderAttr = expired ? '' : ' data-pedido';
  const texto = TEXTOS[product.id] || {};
  const canonicalUrl = `${BASE_URL}/productos/${product.id}/`;
  const hasPhotos = photos.length > 0;

  const includesHTML = product.includes.map(item => `<li>${esc(item)}</li>`).join('\n          ');

  // Las miniaturas miden 600 px de ancho; las originales, casi siempre 960 o más
  const mainThumb = hasPhotos ? thumbFor(product.id, photos[0]) : null;
  const coverWebp = hasPhotos && 'portada/' + encodeURIComponent(path.parse(decodeURIComponent(photos[0])).name + '.webp');
  const bigPhoto  = hasPhotos && fs.existsSync(path.join(OUTPUT_DIR, product.id, 'img', decodeURIComponent(coverWebp))) ? coverWebp : photos[0];
  const mainSrcset = hasPhotos && mainThumb !== photos[0] ? `img/${mainThumb} 600w, img/${bigPhoto} 1000w` : '';
  const mainSizes = '(min-width: 900px) 520px, 100vw';

  // ── Lightbox (siempre presente si hay fotos) ─────────────────
  const lightboxHTML = hasPhotos ? `
<div class="gallery-lightbox" id="galleryLightbox" role="dialog" aria-modal="true" aria-label="Fotos de ${product.name}">
  <div class="lightbox-overlay" id="lightboxOverlay"></div>
  <div class="lightbox-content">
    <button class="lightbox-close" id="lightboxClose" aria-label="Cerrar fotos">✕</button>
    <img alt="${product.name}" class="lightbox-img" id="lightboxImg">
    ${photos.length > 1 ? `
    <button class="lightbox-nav lightbox-prev" id="lightboxPrev" aria-label="Foto anterior">‹</button>
    <button class="lightbox-nav lightbox-next" id="lightboxNext" aria-label="Foto siguiente">›</button>` : ''}
  </div>
</div>
<script>
  window.GALLERY_PHOTOS = ${JSON.stringify(photos.map(p => `img/${p}`))};
</script>` : '';



  const relatedHTML = related.map(r => {
    const previewItems = TEXTOS[r.id] ? TEXTOS[r.id].gancho : r.includes.slice(0, 2).join(' · ');
    const rPhoto = photosMap[r.id];
    const rVisual = rPhoto
      ? `<img src="../../${rPhoto}" alt="${r.name}" class="related-card-photo" loading="lazy" decoding="async"><div class="related-card-photo-overlay"></div>`
      : `<span class="related-card-emoji">${r.emoji}</span>`;
    return `
    <a href="../../productos/${r.id}/" class="related-card fade-related">
      <div class="related-card-visual" style="${rPhoto ? '' : (r.gradient ? `background: ${r.gradient}` : '')}">
        ${rVisual}
      </div>
      <div class="related-card-body">
        <div class="related-card-name">${r.name}</div>
        <div class="related-card-includes">${previewItems}</div>
        <div class="related-card-footer">
          <span class="related-card-price">${formatPrice(r.price)}</span>
          <span class="related-card-cta">Ver más →</span>
        </div>
      </div>
    </a>`;
  }).join('');

  // Edición de temporada: product-page.js muestra el aviso cuando pasa la fecha
  const seasonHTML = product.until
    ? `<p class="product-season-note" data-until="${product.until}" ${isExpired(product) ? '' : 'hidden'}>Esta edición de temporada ya terminó. Escríbenos y te contamos si podemos prepararla o te recomendamos una opción parecida.</p>`
    : '';

  // Datos de entrega y pago junto al botón, donde se decide la compra (mismos del home)
  const deliveryHTML = `
          <dl class="product-delivery">
            <div><dt>Entregas</dt><dd>5:30–11:00 a.m. y 2:00–4:30 p.m.</dd></div>
            <div><dt>Domicilio</dt><dd>${zonasTexto}. Puede variar según la dirección exacta.</dd></div>
            <div><dt>Anticipación</dt><dd>Pide con 24 horas; en temporada alta, con 2 o 3 días.</dd></div>
            <div><dt>Pago</dt><dd>Nequi o transferencia Bancolombia, antes de preparar el pedido.</dd></div>
            <div><dt>Cambios</dt><dd><a href="${CARD.waAsk('Hola, quiero saber las condiciones para cambiar la fecha o cancelar un pedido')}" target="_blank" rel="noopener">Pregunta las condiciones</a> antes de pagar.</dd></div>
          </dl>`;

  // Schema.org Product + BreadcrumbList
  const metaTitle = `${product.name} a domicilio en Cali | Desayunos Mañanitas`;
  const metaDesc  = `${texto.gancho || product.includes.slice(0, 3).join(', ').replace(/\.(?=,|$)/g, '')}. Desayuno sorpresa a domicilio en Cali por ${formatPrice(product.price)}. Pide por WhatsApp, entregas desde las 5:30 a.m.`;
  const productImage = hasPhotos
    ? `${BASE_URL}/productos/${product.id}/img/${photos[0]}`
    : `${BASE_URL}/img/logo-horizontal-rosado.png`;

  const schemaProduct = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": texto.intro || metaDesc,
    "category": "Desayunos sorpresa a domicilio",
    "brand": { "@type": "Brand", "name": "Desayunos Mañanitas" },
    "image": hasPhotos ? photos.slice(0, 5).map(p => `${BASE_URL}/productos/${product.id}/img/${p}`) : [productImage],
    "sku": product.id,
    "offers": {
      "@type": "Offer",
      "price": product.price,
      "priceCurrency": "COP",
      "availability": isExpired(product) ? "https://schema.org/Discontinued" : "https://schema.org/InStock",
      "url": canonicalUrl,
      "priceValidUntil": `${new Date().getFullYear() + 1}-12-31`,
      "seller": {
        "@type": "LocalBusiness",
        "name": "Desayunos Mañanitas",
        "telephone": "+573045236602",
        "address": { "@type": "PostalAddress", "addressLocality": "Cali", "addressRegion": "Valle del Cauca", "addressCountry": "CO" }
      },
      "hasMerchantReturnPolicy": {
        "@type": "MerchantReturnPolicy",
        "applicableCountry": "CO",
        "returnPolicyCategory": "https://schema.org/MerchantReturnNotPermitted"
      },
      "shippingDetails": {
        "@type": "OfferShippingDetails",
        "shippingRate": { "@type": "MonetaryAmount", "currency": "COP", "minValue": Math.min(...CARD.ZONAS.map(z => z.precio)), "maxValue": Math.max(...CARD.ZONAS.map(z => z.precio)) },
        "shippingDestination": {
          "@type": "DefinedRegion",
          "addressCountry": "CO",
          "addressRegion": ["Valle del Cauca"]
        },
        "deliveryTime": {
          "@type": "ShippingDeliveryTime",
          "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
          "transitTime":  { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 0, "unitCode": "DAY" }
        }
      }
    }
  }, null, 2);

  const schemaBreadcrumb = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Inicio", "item": `${BASE_URL}/` },
      { "@type": "ListItem", "position": 2, "name": "Catálogo de Desayunos", "item": `${BASE_URL}/#catalogo` },
      { "@type": "ListItem", "position": 3, "name": product.name, "item": canonicalUrl }
    ]
  }, null, 2);

  return `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<!-- SEO LOCAL CALI -->
<title>${esc(metaTitle)}</title>
<meta name="description" content="${esc(metaDesc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="geo.region" content="CO-VAC">
<meta name="geo.placename" content="Cali, Valle del Cauca, Colombia">
<link rel="canonical" href="${canonicalUrl}">

<!-- Open Graph -->
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(metaTitle)}">
<meta property="og:description" content="${esc(metaDesc)}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="${productImage}">
<meta property="og:image:alt" content="${product.name} - Desayunos Mañanitas Cali">
<meta property="og:site_name" content="Desayunos Mañanitas">
<meta property="og:locale" content="es_CO">
<meta property="product:price:amount" content="${product.price}">
<meta property="product:price:currency" content="COP">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(metaTitle)}">
<meta name="twitter:description" content="${esc(metaDesc)}">
<meta name="twitter:image" content="${productImage}">

<!-- Schema.org Product -->
<script type="application/ld+json">
${schemaProduct}
</script>

<!-- Schema.org BreadcrumbList -->
<script type="application/ld+json">
${schemaBreadcrumb}
</script>

<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-RBQKCWQLMN"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-RBQKCWQLMN');
</script>

<!-- Preload LCP image -->
${hasPhotos ? `<link rel="preload" href="img/${photos[0]}" as="image"${mainSrcset ? ` imagesrcset="${mainSrcset}" imagesizes="${mainSizes}"` : ''} fetchpriority="high">` : ''}

<!-- Favicon -->
<link rel="icon" href="../../img/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" href="../../img/icono-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="../../img/icono-192.png">
<meta name="theme-color" content="#c4507a">

<!-- Fonts -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://www.googletagmanager.com">
<link rel="preload" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Quicksand:wght@400;500;600;700&family=Great+Vibes&display=swap" as="style" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Quicksand:wght@400;500;600;700&family=Great+Vibes&display=swap"></noscript>

<!-- CSS -->
<link rel="stylesheet" href="../../css/base.css">
<link rel="stylesheet" href="../../css/components.css">
<link rel="stylesheet" href="../../css/sections.css">
<link rel="stylesheet" href="../../css/responsive.css">
<link rel="stylesheet" href="../../css/product.css">
<noscript><style>.pedido { display: none; }</style></noscript>
</head>
<body>
<a class="skip-link" href="#contenido">Saltar al contenido</a>

<!-- NAVBAR -->
<nav class="navbar" id="navbar">
  <div class="nav-inner">
    <a href="../../" aria-label="Inicio - Desayunos Mañanitas">
      <img src="../../img/logo-nav.webp" alt="Desayunos Mañanitas" class="nav-logo" width="127" height="65" loading="eager">
    </a>
    <button class="mobile-toggle" id="mobileToggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="navLinks">
      <span></span><span></span><span></span>
    </button>
    <ul class="nav-links" id="navLinks">
      <li><a href="../../#catalogo">Catálogo</a></li>
      <li><a href="../../#envios">Envíos</a></li>
      <li><a href="../../#nosotros">Nosotros</a></li>
      <li><a href="../../#faq">Preguntas</a></li>
      <li><a href="${orderUrl}" class="nav-cta"${orderAttr} target="_blank" rel="noopener">${orderCta}</a></li>
    </ul>
  </div>
</nav>

<main id="contenido" tabindex="-1">
${lightboxHTML}

<section class="pdp">
  <nav class="pdp-crumbs" aria-label="Ruta">
    <a href="../../">Inicio</a> <span aria-hidden="true">›</span>
    <a href="../../#catalogo">Desayunos</a> <span aria-hidden="true">›</span>
    <span aria-current="page">${product.name}</span>
  </nav>

  <div class="pdp-top">
    <div class="pdp-gallery">
      ${hasPhotos ? `<div class="gallery-main" id="galleryMain">
        <button type="button" class="gallery-open" id="galleryOpen" aria-label="Ampliar foto de ${esc(product.name)}">
          <img src="img/${photos[0]}"${mainSrcset ? ` srcset="${mainSrcset}" sizes="${mainSizes}"` : ''} alt="${esc(product.name)}, desayuno sorpresa a domicilio en Cali" class="gallery-main-img" id="galleryMainImg" loading="eager" fetchpriority="high" decoding="async">
        </button>
        ${photos.length > 1 ? `<button class="gallery-arrow gallery-prev" id="galleryPrev" aria-label="Foto anterior">‹</button>
        <button class="gallery-arrow gallery-next" id="galleryNext" aria-label="Foto siguiente">›</button>
        <div class="gallery-counter"><span id="galleryIdx">1</span> / ${photos.length}</div>` : ''}
      </div>
      ${photos.length > 1 ? `<div class="gallery-thumbs">${photos.map((p, i) => `
        <button class="gallery-thumb${i === 0 ? ' active' : ''}" data-idx="${i}" aria-label="Ver foto ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}>
          <img src="img/${miniFor(product.id, p)}" alt="" width="72" height="72" loading="lazy" fetchpriority="low" decoding="async">
        </button>`).join('')}
      </div>` : ''}` : `<div class="pdp-nophoto" style="background:${product.gradient}" aria-hidden="true">${product.emoji}</div>`}
    </div>

    <div class="pdp-info">
      ${product.badge ? `<span class="pdp-badge">${esc(product.badge)}</span>` : ''}
      <h1 class="pdp-name">${product.name}</h1>
      <p class="pdp-price">${formatPrice(product.price)} <span>+ domicilio</span></p>
      ${product.priceAlt ? `<p class="pdp-price-alt">${esc(product.priceAltLabel || 'Sin libro de citas')}: ${formatPrice(product.priceAlt)}</p>` : ''}
      ${texto.intro ? `<p class="pdp-intro">${esc(texto.intro)}</p>` : ''}
      ${texto.destacados ? `<ul class="pdp-extras">${texto.destacados.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${seasonHTML}
      ${expired ? '' : pedidoForm(product)}
      <a href="${orderUrl}" class="btn-wa-product"${orderAttr} target="_blank" rel="noopener">
        ${WA_SVG}
        ${orderCta}
      </a>
      <p class="pdp-reassure">${expired ? 'Te respondemos con opciones parecidas.' : 'El mensaje ya va escrito: completas en el chat lo que falte (barrio, fecha, hora o dedicatoria).'}</p>
      ${deliveryHTML}
      <div class="product-share-row">
        <span class="product-share-label">Compartir</span>
        <a href="${waShareLink(product)}" class="share-icon-btn" target="_blank" rel="noopener" title="Compartir por WhatsApp" aria-label="Compartir por WhatsApp">💬</a>
        <button class="share-icon-btn" id="shareCopyBtn" title="Copiar enlace" aria-label="Copiar enlace">🔗</button>
      </div>
    </div>
  </div>

  <div class="pdp-details">
    <section class="pdp-card" aria-labelledby="incluye">
      <h2 id="incluye">Qué incluye</h2>
      <ul class="pdp-includes">
          ${includesHTML}
      </ul>
    </section>
    <section class="pdp-card" aria-labelledby="decoracion">
      <h2 id="decoracion">Decoración y detalles</h2>
      <p>${esc(product.decoration)}</p>
      ${product.note ? `<p class="pdp-note">${esc(product.note)}</p>` : ''}
      ${texto.ideal ? `<h3>Ideal para</h3>
      <ul class="pdp-ideal">${texto.ideal.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    </section>
  </div>
</section>

<!-- PRODUCTOS RELACIONADOS -->
<section class="product-related">
  <div class="product-related-header">
    <div class="product-related-label">También te puede gustar</div>
    <h2 class="product-related-title">Más desayunos sorpresa</h2>
  </div>
  <div class="product-related-grid">
    ${relatedHTML}
  </div>
  <div class="product-related-cta">
    <a href="../../#catalogo" class="related-catalog-btn">
      ✨ Ver todo el catálogo
    </a>
  </div>
</section>

</main>

<!-- FOOTER -->
<footer>
  <div class="footer-inner">
    <div class="footer-brand">Desayunos Mañanitas</div>
    <p style="font-size:0.88rem; margin-bottom:16px;">Los regalos y desayunos más encantadores de Cali 🐰</p>
    <div class="footer-links">
      <a href="../../#catalogo">Catálogo</a>
      <a href="../../#envios">Envíos</a>
      <a href="../../#nosotros">Nosotros</a>
      <a href="../../#faq">Preguntas</a>
    </div>
    <div class="footer-social">
      <a href="${WA_INFO}" target="_blank" rel="noopener" aria-label="Consulta general por WhatsApp">💬</a>
      <a href="https://www.instagram.com/desayunosmananitasoficial" target="_blank" rel="noopener" aria-label="Instagram">📸</a>
    </div>
    <div class="footer-copy">© ${new Date().getFullYear()} Desayunos Mañanitas · Cali, Valle del Cauca · Tel: (304) 523-6602</div>
  </div>
</footer>

<!-- STICKY CTA MÓVIL -->
<aside class="sticky-cta-bar" aria-label="Pedir este desayuno">
  <div class="sticky-price-wrap">
    <span class="sticky-price">${formatPrice(product.price)}</span>
    <span class="sticky-price-note" data-nota-precio>+ domicilio</span>
  </div>
  <a href="${orderUrl}" class="sticky-wa-btn"${orderAttr} target="_blank" rel="noopener">
    ${WA_SVG} ${expired ? 'Consultar' : 'Pedir'} <span class="sticky-largo">por WhatsApp</span>
  </a>
</aside>

<!-- WhatsApp flotante -->
<aside aria-label="WhatsApp"><a href="${orderUrl}" class="whatsapp-float"${orderAttr} target="_blank" rel="noopener" aria-label="${expired ? 'Consultar por' : 'Pedir'} ${esc(product.name)}${expired ? '' : ' por WhatsApp'}">${WA_SVG}</a></aside>

<script src="../../js/menu.js" defer></script>
<script src="../../js/card.js" defer></script>
<script src="../../js/pedido.js" defer></script>
<script src="../../js/product-page.js" defer></script>
</body>
</html>`;
}

/** Página de un producto despublicado: el enlace viejo sigue sirviendo y lleva a opciones vigentes */
function buildRetiredHTML(product, related, photosMap) {
  const cards = related.map(r => `
    <a href="../${r.id}/" class="related-card visible">
      <div class="related-card-visual"${photosMap[r.id] ? '' : ` style="background: ${r.gradient}"`}>
        ${photosMap[r.id] ? `<img src="../../${photosMap[r.id]}" alt="" class="related-card-photo" loading="lazy" decoding="async">` : `<span class="related-card-emoji">${r.emoji}</span>`}
      </div>
      <div class="related-card-body">
        <div class="related-card-name">${r.name}</div>
        <div class="related-card-footer">
          <span class="related-card-price">${formatPrice(r.price)}</span>
          <span class="related-card-cta">Ver más →</span>
        </div>
      </div>
    </a>`).join('');

  return `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${product.name} ya no está disponible | Desayunos Mañanitas</title>
<meta name="robots" content="noindex, follow">
<link rel="icon" href="../../img/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" href="../../img/icono-192.png" sizes="192x192">
<meta name="theme-color" content="#c4507a">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Quicksand:wght@400;500;600;700&family=Great+Vibes&display=swap">
<link rel="stylesheet" href="../../css/base.css">
<link rel="stylesheet" href="../../css/components.css">
<link rel="stylesheet" href="../../css/sections.css">
<link rel="stylesheet" href="../../css/responsive.css">
<link rel="stylesheet" href="../../css/product.css">
</head>
<body>
<main class="product-retired">
  <a href="../../" aria-label="Inicio - Desayunos Mañanitas"><img src="../../img/logo-nav.webp" alt="Desayunos Mañanitas" class="nav-logo" width="127" height="65"></a>
  <h1 class="section-title">El ${product.name} ya no está disponible</h1>
  <p class="section-desc">Lo retiramos del menú, pero tenemos otros desayunos de precio parecido.</p>
  <div class="product-related-grid">${cards}
  </div>
  <a href="../../#catalogo" class="related-catalog-btn">Ver todos los desayunos</a>
  <a href="${WA_INFO}" class="hero-link" target="_blank" rel="noopener">o escríbenos por WhatsApp</a>
</main>
</body>
</html>`;
}

/** Reemplaza lo que haya entre dos marcas de un archivo; falla si las marcas no están */
function replaceBetween(file, start, end, content) {
  const src = fs.readFileSync(file, 'utf8');
  const a = src.indexOf(start);
  const b = src.indexOf(end, a);
  if (a === -1 || b === -1) throw new Error(`No encuentro las marcas "${start}" en ${path.basename(file)}`);
  fs.writeFileSync(file, src.slice(0, a + start.length) + content + src.slice(b), 'utf8');
}

/** Escribe solo si cambió; devuelve true si hubo cambios (define el lastmod del sitemap) */
function writeIfChanged(file, content) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return false;
  fs.writeFileSync(file, content, 'utf8');
  return true;
}

// ── Main ─────────────────────────────────────────────────────────────────────

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

let generated = 0;
const changed = new Set();

const activeProducts = PRODUCTS.filter(p => p.active !== false);

// Primera pasada: escanear todas las fotos (solo productos activos)
const photosMap = {};
activeProducts.forEach(product => {
  const photos = scanPhotos(product.id);
  photosMap[product.id] = photos.length > 0
    ? `productos/${product.id}/img/${thumbFor(product.id, photos[0])}`
    : null;
});

// Segunda pasada: generar HTML con photosMap completo
activeProducts.forEach(product => {
  const dir = path.join(OUTPUT_DIR, product.id);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const photos  = scanPhotos(product.id);
  const related = getRelated(product, activeProducts);
  const html    = buildHTML(product, related, photos, photosMap);
  const file    = path.join(dir, 'index.html');

  if (writeIfChanged(file, html)) changed.add(product.id);

  const photoInfo = photos.length > 0 ? ` (${photos.length} foto${photos.length > 1 ? 's' : ''})` : '';
  console.log(`✓ productos/${product.id}/${photoInfo}`);
  generated++;
});

// Productos despublicados (active: false): página de aviso con los 3 vigentes de precio más cercano
const available = PRODUCTS.filter(isAvailable);
PRODUCTS.filter(p => p.active === false).forEach(product => {
  const dir = path.join(OUTPUT_DIR, product.id);
  if (!fs.existsSync(dir)) return;
  const similar = [...available]
    .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
    .slice(0, 3);
  fs.writeFileSync(path.join(dir, 'index.html'), buildRetiredHTML(product, similar, photosMap), 'utf8');
  console.log(`– productos/${product.id}/ (despublicado)`);
});

// Datos estructurados del catálogo en el home: solo lo que se puede pedir hoy
const catalogSchema = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'OfferCatalog',
  name: 'Catálogo de Desayunos y Brunch a Domicilio Cali',
  numberOfItems: available.length,
  itemListElement: available.map(p => ({
    '@type': 'Offer',
    price: p.price,
    priceCurrency: 'COP',
    availability: 'https://schema.org/InStock',
    url: `${BASE_URL}/productos/${p.id}/`,
    itemOffered: { '@type': 'Product', name: p.name },
  })),
}, null, 2);
replaceBetween(path.join(ROOT, 'index.html'), '<!-- catalogo-schema:inicio -->', '<!-- catalogo-schema:fin -->',
  `\n<script type="application/ld+json">\n${catalogSchema}\n</script>\n`);

// Tarjetas escritas en el home: el catálogo se lee sin ejecutar JavaScript
replaceBetween(path.join(ROOT, 'index.html'), '<!-- catalogo:inicio -->', '<!-- catalogo:fin -->',
  '\n' + available.map(p => CARD.render(p, photosMap[p.id], TEXTOS[p.id])).join('\n') + '\n    ');

// Municipios del selector y tarjetas de domicilio
replaceBetween(path.join(ROOT, 'index.html'), '<!-- zonas:inicio -->', '<!-- zonas:fin -->', zonasOptions);
replaceBetween(path.join(ROOT, 'index.html'), '<!-- tarifas:inicio -->', '<!-- tarifas:fin -->', '\n' + CARD.ZONAS.map(z => `      <div class="delivery-card">
        <div class="delivery-icon" aria-hidden="true">${ZONA_ICONOS[z.id] || '📍'}</div>
        <div class="delivery-city">${z.nombre}</div>
        <div class="delivery-price">${formatPrice(z.precio)}</div>
      </div>`).join('\n') + '\n      ');

// Textos escritos a mano que citan precios: si quedan viejos, se avisa aquí y no lo descubre un cliente
const minimo = formatPrice(Math.min(...available.map(p => p.price)));
const sinEtiquetas = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<\/?strong>/g, '');
const homeTxt = sinEtiquetas('index.html');
if (!homeTxt.includes(`Desde ${minimo}`)) throw new Error(`index.html: la portada debe decir "Desde ${minimo}"`);
CARD.ZONAS.forEach(z => {
  if (homeTxt.split(`${z.nombre} (${formatPrice(z.precio)})`).length < 3) throw new Error(`index.html: revisa la tarifa de ${z.nombre} en la pregunta de domicilios y en su JSON-LD`);
  const llms = sinEtiquetas('llms.txt');
  if (!llms.includes(`${z.nombre} ${formatPrice(z.precio)}`) || !llms.includes(`${z.nombre}: ${formatPrice(z.precio)}`)) throw new Error(`llms.txt: revisa la tarifa de ${z.nombre}`);
});

// Sitemap: home + lo que se puede pedir hoy, con sus fotos. lastmod solo cambia si cambió la página
const sitemapFile = path.join(ROOT, 'sitemap.xml');
const oldSitemap  = fs.existsSync(sitemapFile) ? fs.readFileSync(sitemapFile, 'utf8') : '';
const today       = new Date().toISOString().slice(0, 10);
const oldDate     = loc => (oldSitemap.match(new RegExp(`<loc>${loc}</loc>\\s*<lastmod>([^<]+)`)) || [])[1];
const xmlEsc      = u => u.replace(/&/g, '&amp;').replace(/'/g, '&apos;');
const urls = available.map(p => {
  const loc = `${BASE_URL}/productos/${p.id}/`;
  return { loc, lastmod: changed.has(p.id) ? today : oldDate(loc) || today,
    images: scanPhotos(p.id).slice(0, 5).map(f => `${loc}img/${f}`) };
});
urls.unshift({ loc: `${BASE_URL}/`, lastmod: urls.map(u => u.lastmod).sort().pop(), images: [] });
writeIfChanged(sitemapFile, `<?xml version="1.0" encoding="UTF-8"?>
<!-- Lo escribe generate.js, no editar -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>${u.images.map(i => `
    <image:image><image:loc>${xmlEsc(i)}</image:loc></image:image>`).join('')}
  </url>`).join('\n')}
</urlset>
`);

// llms.txt: el catálogo sale de los mismos datos, así las IA no citan precios viejos
const prices = available.map(p => p.price);
replaceBetween(path.join(ROOT, 'llms.txt'), '<!-- catalogo:inicio -->', '<!-- catalogo:fin -->', `
${available.length} desayunos disponibles, de ${formatPrice(Math.min(...prices))} a ${formatPrice(Math.max(...prices))} COP más domicilio. Actualizado: ${urls[0].lastmod}.

${[...available].sort((a, b) => a.price - b.price).map(p => {
  const t = TEXTOS[p.id] || {};
  const clean = x => x.trim().replace(/\.$/, '');
  return `### [${p.name}](${BASE_URL}/productos/${p.id}/)

- Precio: ${formatPrice(p.price)} COP${p.priceAlt ? ` (${p.priceAltLabel || 'sin libro de citas'}: ${formatPrice(p.priceAlt)})` : ''}, más domicilio
${t.ideal ? `- Ideal para: ${t.ideal.join(', ')}\n` : ''}- Incluye: ${p.includes.map(clean).join('; ')}
- Decoración: ${clean(p.decoration)}${p.note && !/alusiva/.test(p.note) ? `\n- Nota: ${clean(p.note)}` : ''}`;
}).join('\n\n')}
`);

console.log(`\n✅ ${generated} páginas generadas en /productos/`);
console.log(`   Para publicar: haz commit y push a GitHub.\n`);
