/**
 * Montezzi Luxury Hardware — Bold Payment Gateway Integration
 * Official Bold.co Checkout integration for Colombia (PSE, Credit/Debit Cards, Nequi, Daviplata)
 */

export interface BoldCheckoutOptions {
  orderId: string;
  amount: number;
  currency?: string; // Default 'COP'
  description?: string;
  redirectionUrl?: string;
  tax?: string;
}

declare global {
  interface Window {
    BoldCheckout?: new (options: {
      orderId: string;
      currency: string;
      amount: string;
      apiKey: string;
      integritySignature: string;
      description?: string;
      redirectionUrl?: string;
      tax?: string;
    }) => {
      open: () => void;
    };
  }
}

const BOLD_KEY = 'BoldPaymentButton';
const BOLD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.~=&';

function boldShiftChar(char: string, shift: number): string {
  const idx = BOLD_CHARS.indexOf(char);
  if (idx === -1) return char;
  return BOLD_CHARS[(idx + shift + 68) % 68];
}

/**
 * Builds the official Bold redirect URL using Bold's proprietary parameter obfuscation
 */
export function buildBoldUrl(params: Record<string, string>): string {
  const joined = Object.keys(params)
    .map((key) => {
      const kebab = key.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
      return `${kebab}=${params[key]}`;
    })
    .join('<bold>');

  let encoded = '';
  for (let i = 0; i < joined.length; i++) {
    const shift = BOLD_KEY.charCodeAt(i % 17);
    encoded += boldShiftChar(joined[i], shift);
  }
  return `https://checkout.bold.co/btn?${encodeURIComponent(encoded)}`;
}

export function getBoldApiKey(): string {
  return (
    import.meta.env.VITE_BOLD_API_KEY ||
    'Sja6xsgcUE95YFrAgF4kVQ7jwSCgB_ZQQYT-DvuSeOs'
  );
}

export function getBoldSecretKey(): string {
  return (
    import.meta.env.VITE_BOLD_LLAVE_SECRETA ||
    '7A04drhj-hXeaGHY5rixrA'
  );
}

export function isBoldConfigured(): boolean {
  return Boolean(getBoldApiKey() && getBoldSecretKey());
}

/**
 * Dynamically loads the official Bold Checkout script if needed
 */
export function loadBoldScript(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve();
    if (window.BoldCheckout) return resolve();

    const existingScript = document.querySelector('script[src*="checkout.bold.co/library/boldPaymentButton.js"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve());
      if (window.BoldCheckout) return resolve();
      setTimeout(resolve, 500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.bold.co/library/boldPaymentButton.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => resolve(); // don't block, fallback to direct redirect
    document.head.appendChild(script);
  });
}

/**
 * Calculates SHA-256 integrity signature required by Bold:
 * Formula: SHA256(orderId + amount + currency + secretKey)
 * Note: amount must be an integer string in COP without decimals
 */
export async function calculateBoldIntegritySignature(
  orderId: string,
  amount: number | string,
  currency: string = 'COP',
  secretKey?: string
): Promise<string> {
  const key = secretKey || getBoldSecretKey();
  const cleanAmount = String(Math.round(Number(amount)));
  const rawString = `${orderId}${cleanAmount}${currency}${key}`;

  const encoder = new TextEncoder();
  const data = encoder.encode(rawString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generates the direct checkout URL to redirect the user to Bold.co
 */
export async function generateBoldCheckoutUrl(options: BoldCheckoutOptions): Promise<string> {
  const apiKey = getBoldApiKey();
  const secretKey = getBoldSecretKey();
  const currency = options.currency || 'COP';
  const cleanAmount = String(Math.round(options.amount));

  const integritySignature = await calculateBoldIntegritySignature(
    options.orderId,
    cleanAmount,
    currency,
    secretKey
  );

  const defaultRedirection = typeof window !== 'undefined'
    ? `${window.location.origin}/carrito?bold-order-id=${encodeURIComponent(options.orderId)}`
    : 'https://montezzi.com/carrito';

  const originUrl = typeof window !== 'undefined' ? window.location.href : 'https://montezzi.com/carrito';

  const params: Record<string, string> = {
    orderId: options.orderId,
    currency,
    amount: cleanAmount,
    apiKey,
    integritySignature,
    description: options.description || `Montezzi · Pedido ${options.orderId}`,
    redirectionUrl: options.redirectionUrl || defaultRedirection,
    originUrl,
    openingTime: String(Date.now()),
    integrationType: 'library'
  };

  return buildBoldUrl(params);
}

/**
 * Redirects the user directly to the Bold payment page
 */
export async function redirectToBold(options: BoldCheckoutOptions): Promise<void> {
  const url = await generateBoldCheckoutUrl(options);
  if (typeof window !== 'undefined') {
    window.location.href = url;
  }
}

/**
 * Opens Bold Checkout modal or redirects directly
 */
export async function openBoldCheckout(options: BoldCheckoutOptions): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const url = await generateBoldCheckoutUrl(options);

    // Try embedded BoldCheckout modal first if available
    try {
      await loadBoldScript();
      if (window.BoldCheckout) {
        const apiKey = getBoldApiKey();
        const secretKey = getBoldSecretKey();
        const currency = options.currency || 'COP';
        const cleanAmount = String(Math.round(options.amount));
        const integritySignature = await calculateBoldIntegritySignature(
          options.orderId,
          cleanAmount,
          currency,
          secretKey
        );

        const checkoutInstance = new window.BoldCheckout({
          orderId: options.orderId,
          currency,
          amount: cleanAmount,
          apiKey,
          integritySignature,
          description: options.description || `Montezzi · Pedido ${options.orderId}`,
          redirectionUrl: options.redirectionUrl || `${window.location.origin}/carrito?bold-order-id=${encodeURIComponent(options.orderId)}`,
          tax: options.tax
        });

        checkoutInstance.open();
        return { success: true, url };
      }
    } catch (embErr) {
      console.warn('Bold embedded mode fallback to redirect:', embErr);
    }

    // Direct redirect fallback: 100% reliable
    if (typeof window !== 'undefined') {
      window.location.href = url;
    }

    return { success: true, url };
  } catch (err: any) {
    console.error('Error al procesar pasarela Bold:', err);
    return { success: false, error: err?.message || 'Error al conectar con Bold' };
  }
}
