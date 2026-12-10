import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getGatewayConfig } from '../gateway';

export const dynamic = 'force-dynamic';

const modelListSchema = z.object({
  data: z.array(z.object({ id: z.string().refine((id) => Boolean(id.trim())), owned_by: z.string() })),
});

const responseHeaders = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const config = getGatewayConfig();
  if (!config) {
    return NextResponse.json({ configured: false, models: [] }, { headers: responseHeaders });
  }

  try {
    const response = await fetch(`${config.baseURL}/models`, {
      headers: { Authorization: `Bearer ${config.apiKey}`, Accept: 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `AI Gateway model list request failed (HTTP ${response.status}).` },
        { status: 502, headers: responseHeaders }
      );
    }

    const { data } = modelListSchema.parse(await response.json());
    const models = data.map(({ id, owned_by }) => ({ id, name: id, owned_by }));
    const preferred = models.filter(({ id }) => id === config.defaultModel);
    const others = models.filter(({ id }) => id !== config.defaultModel);
    return NextResponse.json(
      { configured: true, models: [...preferred, ...others] },
      { headers: responseHeaders }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to load models from AI Gateway.' },
      { status: 502, headers: responseHeaders }
    );
  }
}
