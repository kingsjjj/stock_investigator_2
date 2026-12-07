import type { IncomingMessage, ServerResponse } from 'node:http';
import { getCachedMarketBrief } from '../lib/marketBrief';

interface VercelRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

/**
 * Vercel Serverless Function handler for GET /api/market-brief.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const refreshParam = req.query?.refresh;
  const forceRefresh = refreshParam === '1' || refreshParam === 'true';

  try {
    const data = await getCachedMarketBrief(forceRefresh);
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
    res.status(200).json(data);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : '시장 브리핑을 불러오는 중 오류가 발생했습니다.';
    console.error('[api/market-brief error]', err);
    res.status(500).json({ error: message });
  }
}
