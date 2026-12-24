/**
 * DESAYUNOS MAÑANITAS — Textos de venta de cada desayuno
 *
 * Va aparte de products.js porque import-excel.js reescribe ese archivo.
 *   foto        foto principal (nombre exacto en productos/[id]/img/); sin ella, la primera en orden alfabético
 *   gancho      frase corta de la tarjeta y de la descripción en Google (máx. 65 caracteres)
 *   destacados  2 detalles que lo diferencian
 *   intro       2 o 3 frases de la página del producto; solo lo que de verdad incluye
 *   ideal       ocasiones
 */

const TEXTOS = {
  "mini-brunch": {
    "foto": "WhatsApp Image 2026-04-12 at 2.42.44 PM.jpeg",
    "gancho": "Croissant, parfait y cupcake en una caja con moño y tarjeta",
    "destacados": [
      "Cupcake decorado",
      "Caja con tarjeta"
    ],
    "intro": "Un detalle pequeño que llega completo: sándwich de croissant, parfait con fruta, cupcake y bebida natural, servidos en una caja con tapa transparente. Es la forma más económica de sorprender a alguien con un desayuno hecho a su medida.",
    "ideal": [
      "Cumpleaños",
      "Agradecimientos",
      "Un detalle porque sí"
    ]
  },
  "petit-brunch": {
    "foto": "WhatsApp Image 2026-04-12 at 3.04.39 PM.jpeg",
    "gancho": "Wrap, waffles y cupcake en caja de madera, con globo",
    "destacados": [
      "1 globo en helio",
      "Caja de madera"
    ],
    "intro": "Wrap de huevitos, tres waffles con fruta, parfait y cupcake en una caja de madera que después se puede guardar. Llega con un globo en helio y la tarjeta con tu mensaje.",
    "ideal": [
      "Cumpleaños",
      "Grados",
      "Un detalle para compartir"
    ]
  },
  "brunch-capitulo-de-amor": {
    "foto": "WhatsApp Image 2026-04-12 at 12.15.24 PM.jpeg",
    "gancho": "Una caja en forma de libro que se abre y trae el desayuno",
    "destacados": [
      "Caja tipo libro",
      "2 globos en helio"
    ],
    "intro": "Parece un libro, pero al abrirlo aparece el desayuno: sándwich, waffles con fruta, parfait, cupcake y un mini charcutero. Lo preparamos pensando en mamá, con dos globos en helio.",
    "ideal": [
      "Cumpleaños de mamá",
      "Día de la Madre"
    ]
  },
  "royal-brunch": {
    "foto": "WhatsApp Image 2026-04-12 at 3.11.55 PM.jpeg",
    "gancho": "Astromelias, waffles y parfait en bandeja de madera",
    "destacados": [
      "Ramillete de astromelias",
      "2 globos en helio"
    ],
    "intro": "Flores frescas y desayuno en la misma bandeja: wrap de huevitos, waffles, fruta, cupcake y parfait en copa de cristal, junto a un ramillete de astromelias. Incluye bebida natural y bebida caliente.",
    "ideal": [
      "Cumpleaños",
      "Aniversarios",
      "Día de la Madre"
    ]
  },
  "brunch-coquette-clasico": {
    "foto": "WhatsApp Image 2026-04-12 at 1.28.23 PM.jpeg",
    "gancho": "Sándwich de waffles y botella de vidrio con moño, para ella",
    "destacados": [
      "Botella de vidrio coquette",
      "Canastilla dorada"
    ],
    "intro": "Un desayuno con estilo coquette: sándwich de waffles con huevitos y jamón, mini parfait, bebida natural y platanitos. Viene en una canastilla dorada con moño y una botella de vidrio que queda de recuerdo.",
    "ideal": [
      "Cumpleaños de una amiga",
      "Regalo para ella"
    ]
  },
  "brunch-le-petit-waffle": {
    "foto": "WhatsApp Image 2026-04-12 at 2.14.27 PM.jpeg",
    "gancho": "Torre de waffles con fruta, flores y 2 globos",
    "destacados": [
      "Torre de waffles",
      "Ramillete de astromelias"
    ],
    "intro": "Para quien siempre pide waffles: una torre completa con fruta y sirope o chocolate, acompañada de wrap de huevitos y mix de frutas. La bandeja lleva astromelias y dos globos en helio.",
    "ideal": [
      "Cumpleaños",
      "Amantes de los waffles"
    ]
  },
  "brunch-oliva": {
    "foto": "WhatsApp Image 2026-04-12 at 2.38.15 PM (1).jpeg",
    "gancho": "Croissant, waffles y fruta fresca, con 3 globos",
    "destacados": [
      "3 globos en helio",
      "Parfait en copa de cristal"
    ],
    "intro": "Sándwich de croissant, waffles, un bowl grande de fruta y parfait en copa de cristal. Una bandeja fresca y elegante que funciona igual de bien para él o para ella.",
    "ideal": [
      "Cumpleaños",
      "Regalo para él o para ella",
      "Felicitaciones"
    ]
  },
  "brunch-mes-amies": {
    "foto": "WhatsApp Image 2026-04-12 at 2.19.30 PM.jpeg",
    "gancho": "Con tu foto impresa en portarretrato, flores y mini torta",
    "destacados": [
      "Tu foto en portarretrato",
      "Mini torta vintage"
    ],
    "intro": "El más personal de su rango: nos envías una foto y la entregamos impresa en un portarretrato, al lado del desayuno. Trae wrap, waffles, fruta, parfait, alfajores y una mini torta vintage para soplar la vela.",
    "ideal": [
      "Cumpleaños de una amiga",
      "Aniversarios",
      "Regalos con foto"
    ]
  },
  "brunch-chic": {
    "foto": "WhatsApp Image 2026-04-12 at 12.28.24 PM.jpeg",
    "gancho": "Mini torta vintage, alfajores, astromelias y 3 globos",
    "destacados": [
      "Mini torta vintage",
      "Ramillete de astromelias"
    ],
    "intro": "Desayuno y torta en una sola entrega: wrap de huevitos, waffles, fruta en bowl de cerámica, parfait, alfajores y una mini torta vintage personal. La bandeja va con astromelias y tres globos en helio.",
    "ideal": [
      "Cumpleaños",
      "Aniversarios"
    ]
  },
  "brunch-amelie": {
    "foto": "WhatsApp Image 2026-04-12 at 11.58.47 AM (3).jpeg",
    "gancho": "Con vaso termo para el café, flores y 3 globos",
    "destacados": [
      "Vaso termo para café",
      "Ramillete de astromelias"
    ],
    "intro": "Un regalo que sigue después del desayuno: incluye un vaso termo para el café de todos los días. En la bandeja van wrap, waffles, fruta, cupcake y parfait en copa de cristal, con astromelias.",
    "ideal": [
      "Cumpleaños",
      "Amantes del café",
      "Día de la Madre"
    ]
  },
  "brunch-cherie": {
    "foto": "WhatsApp Image 2026-04-12 at 12.26.30 PM.jpeg",
    "gancho": "Botella de vino rosado, torta vintage y 4 globos",
    "destacados": [
      "Botella de vino rosado",
      "4 globos en helio"
    ],
    "intro": "Pensado para dos: botella de vino rosado, torta vintage, waffles, fruta y parfait, todo en una bandeja redonda de madera. Es una de nuestras opciones más románticas.",
    "ideal": [
      "Aniversarios",
      "San Valentín",
      "Amor y Amistad"
    ]
  },
  "brunch-clasicc": {
    "foto": "WhatsApp Image 2026-04-12 at 12.32.35 PM (2).jpeg",
    "gancho": "Ramillete de 20 a 25 rosas, charcutería y torta vintage",
    "destacados": [
      "20 a 25 rosas",
      "Bowl de charcutería"
    ],
    "intro": "Rosas y desayuno completo en una sola entrega: un ramillete de 20 a 25 rosas acompaña el wrap, los waffles, la charcutería, la fruta, el parfait y una torta vintage. Llega listo para dejar sin palabras a quien lo recibe.",
    "ideal": [
      "Aniversarios",
      "Cumpleaños de mi pareja",
      "Día de la Madre"
    ]
  },
  "brunch-amor-de-pelicula": {
    "foto": "WhatsApp Image 2026-04-12 at 12.06.24 PM (1).jpeg",
    "gancho": "Libro de citas para dos, sangría y torta vintage",
    "destacados": [
      "Libro de citas",
      "Sangría de vino tinto"
    ],
    "intro": "Desayuno y plan en pareja: incluye un libro de citas con ideas para seguir celebrando después. Trae croissant, waffles, parfait, torta vintage y sangría de vino tinto, con tres globos en helio.",
    "ideal": [
      "Aniversarios",
      "San Valentín",
      "Amor y Amistad"
    ]
  },
  "brunch-premium": {
    "foto": "WhatsApp Image 2026-04-12 at 2.40.16 PM (2).jpeg",
    "gancho": "Vino tinto, omelette y portarretrato en mesa de madera",
    "destacados": [
      "Botella de vino tinto",
      "Bandeja tipo mesa"
    ],
    "intro": "Baguette artesanal con pavo y queso Gouda, omelette, waffle, parfait y alfajores, servidos en una bandeja tipo mesa para desayunar en la cama. La botella de vino tinto y el portarretrato completan el regalo.",
    "ideal": [
      "Aniversarios",
      "Cumpleaños especiales",
      "Regalo para él"
    ]
  },
  "brunch-criollo-chic": {
    "foto": "WhatsApp Image 2026-04-12 at 1.44.21 PM (1).jpeg",
    "gancho": "Chicharrón, chorizo y arepas, con hortensias y termo",
    "destacados": [
      "Sabor criollo",
      "Ramillete de hortensias"
    ],
    "intro": "Para quien prefiere el desayuno bien colombiano: chicharrón, arepas y chorizos, wrap de huevos, charcutería, parfait y torta artesanal. Va con un ramillete de hortensias y un termo de café.",
    "ideal": [
      "Cumpleaños",
      "Día del Padre",
      "Quien prefiere lo salado"
    ]
  },
  "brunch-dulce-amanecer": {
    "foto": "WhatsApp Image 2026-04-12 at 1.47.38 PM (1).jpeg",
    "gancho": "Con tetera, taza y plato de cerámica para guardar",
    "destacados": [
      "Tetera y taza de cerámica",
      "Globo burbuja"
    ],
    "intro": "Una hora del té en la cama: tetera, plato y taza de cerámica que se quedan en casa, junto a croissant, waffles con fruta, parfait, cupcake y mini charcutero. Lleva globo burbuja y globos en helio.",
    "ideal": [
      "Día de la Madre",
      "Cumpleaños de mamá",
      "Regalo para la abuela"
    ]
  },
  "brunch-coquette": {
    "foto": "WhatsApp Image 2026-04-12 at 1.43.00 PM (1).jpeg",
    "gancho": "Ramillete de rosas y taza con plato en forma de corazón",
    "destacados": [
      "Ramillete de rosas",
      "Taza y plato corazón"
    ],
    "intro": "Rosas, una taza con plato de corazón y el desayuno servido en bandeja de madera: wrap, waffles, fruta en cerámica, parfait y galleta decorada. Puedes pedirlo con una pulserita artesanal de recuerdo.",
    "ideal": [
      "Aniversarios",
      "San Valentín",
      "Regalo para ella"
    ]
  },
  "brunch-je-taime": {
    "foto": "WhatsApp Image 2026-04-12 at 2.08.18 PM (2).jpeg",
    "gancho": "Tortera de cristal con galletas, omelette y croissant",
    "destacados": [
      "Tortera de cristal",
      "Portarretrato"
    ],
    "intro": "Un \"te amo\" servido en mesa de madera: omelette con croissant, waffles, parfait y una tortera de cristal con galletas artesanales o alfajores. Incluye portarretrato y vaso de vidrio con tapa de bambú.",
    "ideal": [
      "Aniversarios",
      "San Valentín",
      "Cumpleaños de mi pareja"
    ]
  },
  "brunch-kk": {
    "foto": "WhatsApp Image 2026-04-12 at 2.11.54 PM.jpeg",
    "gancho": "Jarrón con 20 a 25 rosas, prensa francesa y café Oma",
    "destacados": [
      "20 a 25 rosas en jarrón",
      "Prensa francesa y café"
    ],
    "intro": "Nuestro desayuno más completo: jarrón con 20 a 25 rosas, prensa francesa y bolsa de café Oma para seguir preparándolo en casa. Lo acompañan wrap, charcutería, waffles, parfait y torta vintage personal.",
    "ideal": [
      "Aniversarios",
      "Pedidas de mano",
      "Amantes del café"
    ]
  },
  "brunch-le-petit-tresor": {
    "foto": "WhatsApp Image 2026-04-12 at 3.19.42 PM.jpeg",
    "gancho": "Con joyerito, panqueque de fruta y globo burbuja",
    "destacados": [
      "Joyerito de regalo",
      "Globo burbuja"
    ],
    "intro": "Trae un joyerito para guardar sus tesoros, además de wrap de pollo, panqueque con fresa, melocotón y chocolate, parfait y mix de fruta. La bandeja va con globo burbuja y dos globos en helio.",
    "ideal": [
      "Cumpleaños",
      "15 años",
      "Regalo para ella"
    ]
  },
  "brunch-aventure-matinale": {
    "foto": "WhatsApp Image 2026-04-12 at 3.35.48 PM.jpeg",
    "gancho": "Desayuno infantil con su personaje favorito",
    "destacados": [
      "Personaje a elección",
      "Globo burbuja"
    ],
    "intro": "El cumpleaños empieza desde que abre los ojos: tú eliges el personaje y nosotros armamos el escenario. Trae torre de waffles, fruta, cupcake, gomitas y bebida natural o Milo.",
    "ideal": [
      "Cumpleaños infantiles",
      "Día del Niño"
    ]
  }
};

if (typeof module !== 'undefined') module.exports = TEXTOS;
