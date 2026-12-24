/**
 * DESAYUNOS MAÑANITAS — Generador de páginas de producto
 * Uso: node generate.js
 *
 * Lee js/products.js y genera productos/[slug]/index.html por cada producto.
 */

const fs   = require('fs');
const path = require('path');

const PRODUCTS   = require('./js/products.js');
const WA_NUMBER  = '573045236602';
const BASE_URL   = 'https://www.desayunosmananitas.com';
const ROOT       = __dirname;
const OUTPUT_DIR = path.join(ROOT, 'productos');

// ── Helpers ──────────────────────────────────────────────────────────────────

const IMG_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

/** Escanea productos/[id]/img/ y devuelve los nombres de archivo ordenados */
function scanPhotos(productId) {
  const imgDir = path.join(OUTPUT_DIR, productId, 'img');
  if (!fs.existsSync(imgDir)) return [];
  return fs.readdirSync(imgDir)
    .filter(f => IMG_EXTENSIONS.includes(path.extname(f).toLowerCase()))
    .sort()
    .map(f => encodeURIComponent(f).replace(/%20/g, '%20'));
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

function formatPrice(n) {
  return '$' + n.toLocaleString('es-CO');
}

// Mensaje con los datos que siempre hay que preguntar (igual que js/catalog.js)
function waLink(product) {
  const text = encodeURIComponent(
    `Hola, quiero pedir el ${product.name} (${formatPrice(product.price)} + domicilio).\n\n` +
    'Fecha de entrega: \n' +
    'Franja (5:30–11:00 a.m. o 2:00–4:30 p.m.): \n' +
    'Barrio o municipio: \n' +
    'Mensaje para la tarjeta: '
  );
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
}

// Ediciones terminadas: se consulta disponibilidad en vez de pedir directo
function waAskLink(product) {
  const text = encodeURIComponent(`Hola, vi el ${product.name} en la página. ¿Todavía lo pueden preparar o me recomiendan algo parecido?`);
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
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
  const descText = product.includes.slice(0, 3).join(', ');
  const canonicalUrl = `${BASE_URL}/productos/${product.id}/`;

  const includesHTML = product.includes.map(item =>
    `<li><span class="item-icon">✦</span>${item}</li>`
  ).join('\n        ');

  const hasPhotos = photos.length > 0;

  // ── Hero: con foto real o con gradiente ──────────────────────
  const heroHTML = hasPhotos ? `
<section class="product-hero product-hero--photo" id="productHero">
  <div class="hero-photo-bg" id="heroBg" style="background-image:url('img/${photos[0]}')"></div>
  <div class="hero-photo-overlay"></div>

  <div class="product-breadcrumb">
    <a href="../../#catalogo">← Volver al catálogo</a>
  </div>

  <div class="hero-photo-content">
    ${product.badge ? `<div class="product-hero-badge">${product.badge}</div>` : ''}
    <h1 class="product-hero-name">${product.name}</h1>
    <div class="product-hero-price-wrap">
      <span class="product-hero-price">${formatPrice(product.price)}</span>
      <span class="product-hero-price-note">+ domicilio</span>
    </div>
    ${product.priceAlt ? `<p class="product-hero-price-alt">Sin libro de citas: ${formatPrice(product.priceAlt)}</p>` : ''}
    <a href="${orderUrl}" class="btn-wa-hero" target="_blank" rel="noopener">
      ${WA_SVG} ${orderCta}
    </a>
  </div>
</section>` :

`<section class="product-hero product-hero--gradient">
  <div class="product-hero-bg" style="background:${product.gradient};background-size:400% 400%;"></div>
  <div class="hero-bubble"></div><div class="hero-bubble"></div>
  <div class="hero-bubble"></div><div class="hero-bubble"></div>
  <div class="hero-bubble"></div>
  <div class="product-breadcrumb">
    <a href="../../#catalogo">← Volver al catálogo</a>
  </div>
  <div class="product-hero-emoji">${product.emoji}</div>
  <div class="product-hero-card">
    ${product.badge ? `<div class="product-hero-badge">${product.badge}</div>` : ''}
    <h1 class="product-hero-name">${product.name}</h1>
    <div class="product-hero-price-wrap">
      <span class="product-hero-price">${formatPrice(product.price)}</span>
      <span class="product-hero-price-note">+ domicilio</span>
    </div>
    ${product.priceAlt ? `<p class="product-hero-price-alt">Sin libro de citas: ${formatPrice(product.priceAlt)}</p>` : ''}
  </div>
</section>`;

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
  window.GALLERY_NAME   = "${product.name}";
</script>` : '';



  const relatedHTML = related.map(r => {
    const previewItems = r.includes.slice(0, 2).join(' · ');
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

  const noteHTML = product.note
    ? `<div class="product-note">📌 ${product.note}</div>`
    : '';

  // Edición de temporada: product-page.js muestra el aviso cuando pasa la fecha
  const seasonHTML = product.until
    ? `<p class="product-season-note" data-until="${product.until}" ${isExpired(product) ? '' : 'hidden'}>Esta edición de temporada ya terminó. Escríbenos y te contamos si podemos prepararla o te recomendamos una opción parecida.</p>`
    : '';

  // Datos de entrega y pago junto al botón, donde se decide la compra (mismos del home)
  const deliveryHTML = `
          <dl class="product-delivery">
            <div><dt>Entregas</dt><dd>5:30–11:00 a.m. y 2:00–4:30 p.m.</dd></div>
            <div><dt>Domicilio</dt><dd>Cali $12.000 · Ciudad del Campo $20.000 · Jamundí $30.000 · Yumbo $35.000 · Candelaria $40.000</dd></div>
            <div><dt>Anticipación</dt><dd>Pide con 24 horas; en temporada alta, con 2 o 3 días.</dd></div>
            <div><dt>Pago</dt><dd>Nequi o transferencia Bancolombia, antes de preparar el pedido.</dd></div>
          </dl>`;

  // Schema.org Product + BreadcrumbList
  const categoryLabel = { clasico: 'clásico', especial: 'especial', premium: 'premium' }[product.category] || '';
  const metaTitle = `${product.name} a Domicilio en Cali | Desayunos Mañanitas`;
  const metaDesc  = `${product.name}: ${descText}. Desayuno sorpresa ${categoryLabel} desde ${formatPrice(product.price)} + domicilio en Cali, Jamundí, Yumbo, Candelaria y Ciudad del Campo. ¡Pide ahora por WhatsApp!`;
  const productImage = hasPhotos
    ? `${BASE_URL}/productos/${product.id}/img/${photos[0]}`
    : `${BASE_URL}/img/logo-horizontal-rosado.png`;

  const schemaProduct = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": metaDesc,
    "brand": { "@type": "Brand", "name": "Desayunos Mañanitas" },
    "image": [productImage],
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
        "shippingRate": { "@type": "MonetaryAmount", "currency": "COP", "minValue": 12000, "maxValue": 40000 },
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
<title>${metaTitle}</title>
<meta name="description" content="${metaDesc}">
<meta name="keywords" content="${product.name}, desayunos a domicilio Cali, brunch Cali, desayunos sorpresa Cali, ${product.name} Cali, desayunos Jamundí, desayunos Candelaria, desayunos Ciudad del Campo">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="geo.region" content="CO-VAC">
<meta name="geo.placename" content="Cali, Valle del Cauca, Colombia">
<link rel="canonical" href="${canonicalUrl}">

<!-- Open Graph -->
<meta property="og:type" content="product">
<meta property="og:title" content="${metaTitle}">
<meta property="og:description" content="${metaDesc}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="${productImage}">
<meta property="og:image:alt" content="${product.name} - Desayunos Mañanitas Cali">
<meta property="og:site_name" content="Desayunos Mañanitas">
<meta property="og:locale" content="es_CO">
<meta property="product:price:amount" content="${product.price}">
<meta property="product:price:currency" content="COP">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${metaTitle}">
<meta name="twitter:description" content="${metaDesc}">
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
${hasPhotos ? `<link rel="preload" href="img/${photos[0]}" as="image" fetchpriority="high">` : ''}

<!-- Favicon -->
<link rel="icon" type="image/x-icon" href="../../img/favicon.ico">
<link rel="apple-touch-icon" sizes="60x60" href="../../img/apple-icon-60x60.png">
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
</head>
<body>

<!-- NAVBAR -->
<nav class="navbar" id="navbar">
  <div class="nav-inner">
    <a href="../../" aria-label="Inicio - Desayunos Mañanitas">
      <img src="../../img/logo-horizontal-rosado.png" alt="Desayunos Mañanitas" class="nav-logo" width="280" height="65" loading="eager">
    </a>
    <ul class="nav-links" id="navLinks">
      <li><a href="../../#catalogo">Catálogo</a></li>
      <li><a href="../../#envios">Envíos</a></li>
      <li><a href="../../#nosotros">Nosotros</a></li>
      <li><a href="../../#faq">Preguntas</a></li>
      <li><a href="https://wa.me/${WA_NUMBER}?text=Hola%2C%20quiero%20hacer%20un%20pedido" class="nav-cta" target="_blank" rel="noopener">Pedir Ahora</a></li>
    </ul>
    <button class="mobile-toggle" id="mobileToggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="navLinks">
      <span></span><span></span><span></span>
    </button>
  </div>
</nav>

${heroHTML}
${lightboxHTML}

<!-- CONTENIDO PRINCIPAL -->
<section class="product-main">
  <div class="product-main-container">
    <div class="product-main-grid">

      <!-- Columna izquierda: ¿Qué incluye? -->
      <div class="product-left">
        <div class="product-includes-title">¿Qué incluye?</div>
        <div class="product-includes-subtitle">Todo lo que viene en tu pedido</div>
        <ul class="product-includes-list">
          ${includesHTML}
        </ul>
        <div class="product-decoration-box">
          <div class="product-decoration-title">🎀 Decoración especial</div>
          <p class="product-decoration-text">${product.decoration}</p>
        </div>
        ${noteHTML}
      </div>

      <!-- Columna derecha: galería + acción -->
      <div class="product-right">

        ${hasPhotos ? `
        <!-- Galería de fotos -->
        <div class="product-gallery-panel">
          <div class="gallery-main" id="galleryMain">
            <button type="button" class="gallery-open" id="galleryOpen" aria-label="Ampliar foto de ${product.name}">
              <img src="img/${photos[0]}" alt="${product.name}" class="gallery-main-img" id="galleryMainImg" loading="eager" fetchpriority="high" decoding="async">
            </button>
            ${photos.length > 1 ? `
            <button class="gallery-arrow gallery-prev" id="galleryPrev" aria-label="Anterior">‹</button>
            <button class="gallery-arrow gallery-next" id="galleryNext" aria-label="Siguiente">›</button>
            <div class="gallery-counter"><span id="galleryIdx">1</span> / ${photos.length}</div>` : ''}
          </div>
          ${photos.length > 1 ? `
          <div class="gallery-thumbs">
            ${photos.map((p, i) => `
            <button class="gallery-thumb ${i === 0 ? 'active' : ''}" data-idx="${i}" aria-label="Foto ${i + 1}">
              <img src="img/${thumbFor(product.id, p)}" alt="${product.name} foto ${i + 1}" loading="lazy" decoding="async">
            </button>`).join('')}
          </div>` : ''}
        </div>` : ''}

        <!-- Acción: un solo botón + compartir compacto -->
        <div class="product-action-panel">
          <a href="${orderUrl}" class="btn-wa-product" target="_blank" rel="noopener">
            ${WA_SVG}
            ${orderCta}
          </a>
          ${seasonHTML}
          ${deliveryHTML}
          <a href="../../#catalogo" class="btn-back-catalog">
            ← Ver todos los desayunos
          </a>
          <div class="product-share-row">
            <span class="product-share-label">Compartir</span>
            <a href="${waShareLink(product)}" class="share-icon-btn" target="_blank" rel="noopener" title="Compartir por WhatsApp" aria-label="Compartir por WhatsApp">💬</a>
            <button class="share-icon-btn" id="shareCopyBtn" title="Copiar enlace" aria-label="Copiar enlace">🔗</button>
          </div>
        </div>

      </div>

    </div>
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
      <a href="${WA_INFO}" target="_blank" rel="noopener" aria-label="WhatsApp">💬</a>
      <a href="https://www.instagram.com/desayunosmananitasoficial" target="_blank" rel="noopener" aria-label="Instagram">📸</a>
    </div>
    <div class="footer-copy">© ${new Date().getFullYear()} Desayunos Mañanitas · Cali, Valle del Cauca · Tel: (304) 523-6602</div>
  </div>
</footer>

<!-- STICKY CTA MÓVIL -->
<div class="sticky-cta-bar">
  <div class="sticky-price-wrap">
    <span class="sticky-price">${formatPrice(product.price)}</span>
    <span class="sticky-price-note">+ domicilio</span>
  </div>
  <a href="${orderUrl}" class="sticky-wa-btn" target="_blank" rel="noopener">
    ${WA_SVG} ${orderCta}
  </a>
</div>

<!-- WhatsApp flotante -->
<a href="${WA_INFO}" class="whatsapp-float" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">${WA_SVG}</a>

<script src="../../js/product-page.js"></script>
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
<link rel="icon" type="image/x-icon" href="../../img/favicon.ico">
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
  <a href="../../" aria-label="Inicio - Desayunos Mañanitas"><img src="../../img/logo-horizontal-rosado.png" alt="Desayunos Mañanitas" class="nav-logo" width="280" height="65"></a>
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

// ── Main ─────────────────────────────────────────────────────────────────────

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

let generated = 0;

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

  fs.writeFileSync(file, html, 'utf8');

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

// Sitemap: quita los despublicados y agrega los nuevos (conserva las fechas de los demás)
const sitemapFile = path.join(ROOT, 'sitemap.xml');
let sitemap = fs.readFileSync(sitemapFile, 'utf8');
PRODUCTS.forEach(p => {
  const loc = `<loc>${BASE_URL}/productos/${p.id}/</loc>`;
  if (p.active === false) {
    sitemap = sitemap.replace(new RegExp(`  <url>\\s*${loc}[\\s\\S]*?</url>\\n\\n?`), '');
  } else if (isAvailable(p) && !sitemap.includes(loc)) {
    const today = new Date().toISOString().slice(0, 10);
    sitemap = sitemap.replace('</urlset>', `  <url>\n    ${loc}\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.85</priority>\n  </url>\n\n</urlset>`);
  }
});
fs.writeFileSync(sitemapFile, sitemap, 'utf8');

// Generar js/photos-map.js para que catalog.js muestre fotos en el catálogo
const mapContent = `// Generado automáticamente por generate.js — no editar\nvar PHOTOS_MAP = ${JSON.stringify(photosMap, null, 2)};\n`;
fs.writeFileSync(path.join(ROOT, 'js', 'photos-map.js'), mapContent, 'utf8');

console.log(`\n✅ ${generated} páginas generadas en /productos/`);
console.log(`   Para publicar: haz commit y push a GitHub.\n`);
