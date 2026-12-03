import { Product } from '../types/database';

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

export function applyProductSeo(product: Product) {
  if (typeof document === 'undefined') return;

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
  setMetaTag('meta[name="description"]', 'name', 'description', description);
  setMetaTag('meta[name="keywords"]', 'name', 'keywords', keywords);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'product');
  if (product.image_url) {
    const imgUrl = product.image_url.startsWith('http')
      ? product.image_url
      : `${window.location.origin}${product.image_url}`;
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', imgUrl);
  }

  // Schema.org JSON-LD for Google Rich Snippets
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

  const jsonLd = {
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
    ).map((u) => (u.startsWith('http') ? u : `${window.location.origin}${u}`)),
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
      url: window.location.href,
      priceCurrency: 'COP',
      price: product.price,
      availability,
      itemCondition: 'https://schema.org/NewCondition'
    }
  };

  script.textContent = JSON.stringify(jsonLd);
}

export function resetDefaultSeo() {
  if (typeof document === 'undefined') return;
  document.title = DEFAULT_TITLE;
  setMetaTag('meta[name="description"]', 'name', 'description', DEFAULT_DESCRIPTION);
  const existingJsonLd = document.getElementById('montezzi-product-jsonld');
  if (existingJsonLd) existingJsonLd.remove();
}
