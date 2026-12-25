import type { IncomingMessage, ServerResponse } from 'node:http';

interface RequestBody {
  amountInPaise?: number;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<RequestBody> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as RequestBody) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    sendJson(res, 500, { error: 'Razorpay test credentials are not configured on the server.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const amountInPaise = Number(body.amountInPaise);

    if (!Number.isInteger(amountInPaise) || amountInPaise < 100) {
      sendJson(res, 400, { error: 'Invalid amount. Minimum is 100 paise (INR 1).' });
      return;
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: body.currency ?? 'INR',
        receipt: (body.receipt ?? `clf_${Date.now()}`).slice(0, 40),
        notes: body.notes ?? {},
      }),
    });

    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      sendJson(res, response.status, { error: 'Failed to create Razorpay order.', details: data });
      return;
    }

    sendJson(res, 200, {
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    sendJson(res, 500, { error: message });
  }
}
