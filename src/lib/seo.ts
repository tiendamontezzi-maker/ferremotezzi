import { Product } from '../types/database';

const SITE_ORIGIN = 'https://montezzi.com';
const DEFAULT_TITLE = 'Montezzi | Detalles que definen lujo — Herrajes y Organización de Alta Gama';
const DEFAULT_DESCRIPTION =
  'Montezzi eleva la experiencia del mueble con herrajes y soluciones de organización de alta gama para cocinas contemporáneas, clósets y herrajes especiales en Colombia.';

function setMetaTag(selector: string, attr: 'name' | 'property', attrValue: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalUrl(url: string) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

const ROUTE_SEO: Record<string, { title: string; description: string; noindex?: boolean }> = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION
  },
  '/catalogo': {
    title: 'Catálogo Oficial de Herrajes para Cocina y Clóset | Montezzi Colombia',
    description:
      'Explora los 48 herrajes arquitectónicos Montezzi: condimenteros, alacenas, esquinas mágicas, loceros elevables, pantaloneros y joyeros con clave y huella.'
  },
  '/distribucion': {
    title: 'Aliados, Carpinteros, Arquitectos & Mayoristas | Montezzi',
    description:
      'Programa oficial B2B de Montezzi para carpinteros, diseñadores, estudios de arquitectura y distribuidores en toda Colombia.'
  },
  '/nosotros': {
    title: 'Nosotros · Ingeniería y Lujo para Mobiliario | Montezzi',
    description:
      'Conoce la historia, misión y estándares de calidad de Montezzi Luxury Hardware en Medellín y toda Colombia.'
  },
  '/garantias': {
    title: 'Política de Garantías y Cambios (2 Meses) | Montezzi',
    description:
      'Términos oficiales de garantía de fábrica de 2 meses, revisión en entrega y procedimiento de respaldo Montezzi.'
  },
  '/envios': {
    title: 'Política de Envíos Nacionales ($25.000 COP) | Montezzi',
    description:
      'Cobertura nacional desde Medellín hacia toda Colombia con tarifa fija de $25.000 COP y tiempos de entrega estimados.'
  },
  '/preguntas-frecuentes': {
    title: 'Preguntas Frecuentes · Herrajes, Medidas y Envíos | Montezzi',
    description:
      'Resuelve tus dudas sobre medidas externas e internas, aglomerado de 1.5 cm, instalación, pagos con Bold y envíos nacionales.'
  },
  '/carrito': {
    title: 'Bolsa de Compra & Checkout | Montezzi',
    description: 'Finaliza tu pedido en Montezzi con pagos seguros mediante Bold (PSE, Tarjetas, Nequi).' ,
    noindex: true
  }
};

export function applyRouteSeo(pathname: string) {
  if (typeof document === 'undefined') return;
  if (pathname.startsWith('/producto/')) return; // Handled by applyProductSeo

  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const config = ROUTE_SEO[cleanPath];
  const canonical = `${SITE_ORIGIN}${cleanPath}`;

  if (config) {
    document.title = config.title;
    setMetaTag('meta[name="description"]', 'name', 'description', config.description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', config.title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', config.description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonical);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'website');
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      config.noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
  }
  setCanonicalUrl(canonical);
}

export function applyProductSeo(product: Product) {
  if (typeof document === 'undefined') return;

  const canonical = `${SITE_ORIGIN}/producto/${product.code}`;
  const title =
    product.seo_title ||
    `${product.name} | Herraje Montezzi ${product.code}`;
  const description =
    product.seo_description ||
    `${product.short_description} Módulo externo: ${product.technical_specs?.modulo || 'estándar'}. Medida interna: ${product.technical_specs?.modulo_interno || 'estándar'}. Garantía 2 meses. Envío nacional Colombia.`;
  const keywords = [
    product.code,
    product.sku,
    product.technical_specs?.alias_busqueda,
    ...(product.tags || [])
  ]
    .filter(Boolean)
    .join(', ');

  document.title = title;
  setCanonicalUrl(canonical);
  setMetaTag(
    'meta[name="robots"]',
    'name',
    'robots',
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
  setMetaTag('meta[name="description"]', 'name', 'description', description);
  setMetaTag('meta[name="keywords"]', 'name', 'keywords', keywords);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonical);
  setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'product');
  if (product.image_url) {
    const imgUrl = product.image_url.startsWith('http')
      ? product.image_url
      : `${SITE_ORIGIN}${product.image_url}`;
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', imgUrl);
  }

  // Schema.org JSON-LD (Product + BreadcrumbList) for Google Rich Snippets
  const scriptId = 'montezzi-product-jsonld';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }

  const availability =
    product.stock > 0
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock';

  const productSchema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    alternateName: product.technical_specs?.alias_busqueda,
    sku: product.code,
    mpn: product.technical_specs?.ref_fabricante || product.sku || product.code,
    brand: {
      '@type': 'Brand',
      name: 'Montezzi Luxury Hardware'
    },
    category: product.category_name,
    description,
    image: (product.gallery_urls && product.gallery_urls.length > 0
      ? product.gallery_urls
      : [product.image_url]
    ).map((u) => (u.startsWith('http') ? u : `${SITE_ORIGIN}${u}`)),
    additionalProperty: [
      product.technical_specs?.modulo
        ? {
            '@type': 'PropertyValue',
            name: 'Módulo Externo Compatible (Aglomerado 1.5 cm)',
            value: product.technical_specs.modulo
          }
        : null,
      product.technical_specs?.modulo_interno
        ? {
            '@type': 'PropertyValue',
            name: 'Medida Interna Útil',
            value: product.technical_specs.modulo_interno
          }
        : null,
      product.technical_specs?.tolerancia
        ? {
            '@type': 'PropertyValue',
            name: 'Rango de Tolerancia Estética',
            value: product.technical_specs.tolerancia
          }
        : null
    ].filter(Boolean),
    offers: {
      '@type': 'Offer',
      url: canonical,
      priceCurrency: 'COP',
      price: product.price,
      availability,
      itemCondition: 'https://schema.org/NewCondition'
    }
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Inicio',
        item: `${SITE_ORIGIN}/`
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Catálogo',
        item: `${SITE_ORIGIN}/catalogo`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: canonical
      }
    ]
  };

  script.textContent = JSON.stringify([productSchema, breadcrumbSchema]);
}

export function resetDefaultSeo() {
  if (typeof document === 'undefined') return;
  document.title = DEFAULT_TITLE;
  setCanonicalUrl(`${SITE_ORIGIN}/`);
  setMetaTag('meta[name="description"]', 'name', 'description', DEFAULT_DESCRIPTION);
  const existingJsonLd = document.getElementById('montezzi-product-jsonld');
  if (existingJsonLd) existingJsonLd.remove();
}
