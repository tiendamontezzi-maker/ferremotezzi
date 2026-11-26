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

export function getBoldApiKey(): string {
  return import.meta.env.VITE_BOLD_API_KEY || '';
}

export function getBoldSecretKey(): string {
  return import.meta.env.VITE_BOLD_LLAVE_SECRETA || '';
}

export function isBoldConfigured(): boolean {
  return Boolean(getBoldApiKey() && getBoldSecretKey());
}

/**
 * Dynamically loads the official Bold Checkout script if not already present
 */
export function loadBoldScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      return resolve();
    }

    if (window.BoldCheckout) {
      return resolve();
    }

    const existingScript = document.querySelector('script[src*="checkout.bold.co/library/boldPaymentButton.js"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve());
      existingScript.addEventListener('error', (e) => reject(e));
      // In case it already finished loading
      if (window.BoldCheckout) return resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.bold.co/library/boldPaymentButton.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = (err) => reject(err);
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
 * Opens Bold Checkout modal for the given order details
 */
export async function openBoldCheckout(options: BoldCheckoutOptions): Promise<{ success: boolean; error?: string }> {
  try {
    const apiKey = getBoldApiKey();
    const secretKey = getBoldSecretKey();

    if (!apiKey || !secretKey) {
      console.warn('Bold keys not configured. Falling back.');
      return { success: false, error: 'Las llaves de Bold no están configuradas en el entorno.' };
    }

    await loadBoldScript();

    if (!window.BoldCheckout) {
      throw new Error('No se pudo inicializar la librería BoldCheckout.');
    }

    const currency = options.currency || 'COP';
    const amountStr = String(Math.round(options.amount));
    const integritySignature = await calculateBoldIntegritySignature(
      options.orderId,
      amountStr,
      currency,
      secretKey
    );

    const defaultRedirection = typeof window !== 'undefined'
      ? `${window.location.origin}/carrito?bold-order-id=${encodeURIComponent(options.orderId)}`
      : undefined;

    const checkoutInstance = new window.BoldCheckout({
      orderId: options.orderId,
      currency,
      amount: amountStr,
      apiKey,
      integritySignature,
      description: options.description || `Montezzi Luxury Hardware · Pedido ${options.orderId}`,
      redirectionUrl: options.redirectionUrl || defaultRedirection,
      tax: options.tax
    });

    checkoutInstance.open();
    return { success: true };
  } catch (err: any) {
    console.error('Error al abrir pasarela Bold:', err);
    return { success: false, error: err?.message || 'Error al conectar con la pasarela de pagos Bold.' };
  }
}
