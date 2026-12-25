const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');
const PUBLIC_KEY_ID = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID ?? '';

export interface CreatedRazorpayOrder {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  serverCreated: boolean;
}

export interface VerificationResult {
  verified: boolean;
  reason?: string;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(PUBLIC_KEY_ID && !PUBLIC_KEY_ID.includes('xxxx'));
}

/**
 * Calls the trusted Vercel serverless endpoint (/api/create-razorpay-order)
 * so RAZORPAY_KEY_SECRET never leaves the server.
 */
export async function createRazorpayOrder(
  amountInRupees: number,
  receipt: string,
): Promise<CreatedRazorpayOrder> {
  if (!API_BASE_URL || API_BASE_URL.includes('your-califnco-admin')) {
    throw new Error(
      'EXPO_PUBLIC_API_BASE_URL is not configured. Deploy admin/ to Vercel first to create verified Razorpay orders.',
    );
  }

  const response = await fetch(`${API_BASE_URL}/api/create-razorpay-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amountInPaise: Math.round(amountInRupees * 100),
      currency: 'INR',
      receipt,
    }),
  });

  const data = (await response.json()) as Partial<CreatedRazorpayOrder> & { error?: string };
  if (!response.ok || !data.orderId) {
    throw new Error(data.error ?? 'Failed to initialize Razorpay order on server.');
  }

  return {
    orderId: data.orderId,
    amount: data.amount ?? Math.round(amountInRupees * 100),
    currency: data.currency ?? 'INR',
    keyId: data.keyId ?? PUBLIC_KEY_ID,
    serverCreated: true,
  };
}

/**
 * Verifies Razorpay HMAC-SHA256 signature on Vercel (/api/verify-razorpay-payment).
 */
export async function verifyRazorpayPayment(params: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerificationResult> {
  if (!API_BASE_URL || API_BASE_URL.includes('your-califnco-admin')) {
    return {
      verified: false,
      reason: 'Server verification URL not configured.',
    };
  }

  const response = await fetch(`${API_BASE_URL}/api/verify-razorpay-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json()) as { verified?: boolean; error?: string };
  if (!response.ok || !data.verified) {
    return {
      verified: false,
      reason: data.error ?? 'Signature verification failed.',
    };
  }

  return { verified: true };
}
