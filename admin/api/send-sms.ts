import type { IncomingMessage, ServerResponse } from 'node:http';

interface SmsBody {
  recipient?: string;
  message?: string;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<SmsBody> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as SmsBody) : {};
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

  const apiKey = process.env.TEXTBEE_API_KEY;
  const deviceId = process.env.TEXTBEE_DEVICE_ID;
  if (!apiKey || !deviceId) {
    sendJson(res, 501, {
      sent: false,
      error: 'TextBee SMS is not configured on Vercel yet (missing TEXTBEE_API_KEY / TEXTBEE_DEVICE_ID).',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const recipient = body.recipient?.trim();
    const message = body.message?.trim();
    if (!recipient || !message) {
      sendJson(res, 400, { sent: false, error: 'Missing recipient or message.' });
      return;
    }

    const response = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipients: [recipient],
        message,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      sendJson(res, response.status, { sent: false, error: 'TextBee SMS request failed.', details: data });
      return;
    }

    sendJson(res, 200, { sent: true, details: data });
  } catch (err) {
    sendJson(res, 500, {
      sent: false,
      error: err instanceof Error ? err.message : 'Unexpected SMS error',
    });
  }
}
