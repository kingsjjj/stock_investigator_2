import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  GroundingSource,
  MacroDirection,
  MacroSignal,
  MarketBriefResponse,
  MarketQuote,
  MarketSessionState,
  NewsCategory,
  NewsItem,
  RateDirection,
  RateOutlook,
  RiskItem,
} from '../src/types/market';

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes for fresher live quotes

interface SymbolConfig {
  symbol: string;
  displaySymbol: string;
  nameKo: string;
  region: 'US' | 'KR' | 'MACRO';
  category: 'index' | 'bigtech' | 'macro';
  currency: string;
}

const SYMBOLS: SymbolConfig[] = [
  // Core Indices
  { symbol: '^GSPC', displaySymbol: 'S&P 500', nameKo: '미국 대형주 지수', region: 'US', category: 'index', currency: 'PTS' },
  { symbol: '^IXIC', displaySymbol: 'NASDAQ', nameKo: '나스닥 종합', region: 'US', category: 'index', currency: 'PTS' },
  { symbol: '^SOX', displaySymbol: 'SOX', nameKo: '필라델피아 반도체', region: 'US', category: 'index', currency: 'PTS' },
  { symbol: '^KS11', displaySymbol: 'KOSPI', nameKo: '코스피 지수', region: 'KR', category: 'index', currency: 'PTS' },
  { symbol: '^KQ11', displaySymbol: 'KOSDAQ', nameKo: '코스닥 지수', region: 'KR', category: 'index', currency: 'PTS' },

  // Major Big Tech
  { symbol: 'NVDA', displaySymbol: 'NVDA', nameKo: '엔비디아', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'AAPL', displaySymbol: 'AAPL', nameKo: '애플', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'MSFT', displaySymbol: 'MSFT', nameKo: '마이크로소프트', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'GOOGL', displaySymbol: 'GOOGL', nameKo: '알파벳 (구글)', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'AMZN', displaySymbol: 'AMZN', nameKo: '아마존', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'META', displaySymbol: 'META', nameKo: '메타 플랫폼스', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'TSLA', displaySymbol: 'TSLA', nameKo: '테슬라', region: 'US', category: 'bigtech', currency: 'USD' },
  { symbol: 'AVGO', displaySymbol: 'AVGO', nameKo: '브로드컴', region: 'US', category: 'bigtech', currency: 'USD' },

  // Macro Benchmarks
  { symbol: '^TNX', displaySymbol: 'US 10Y', nameKo: '미국 10년물 금리', region: 'MACRO', category: 'macro', currency: '%' },
  { symbol: 'KRW=X', displaySymbol: 'USD/KRW', nameKo: '원/달러 환율', region: 'MACRO', category: 'macro', currency: 'KRW' },
  { symbol: '^VIX', displaySymbol: 'VIX', nameKo: '변동성 지수 (VIX)', region: 'MACRO', category: 'macro', currency: 'PTS' },
];

interface RssArticle {
  id: string;
  feed: 'US' | 'KR' | 'TECH' | 'MACRO' | 'RISK';
  title: string;
  publisher: string;
  publishedAt: string;
  publishedTs: number;
  url: string;
}

const RSS_QUERIES: Array<{ feed: RssArticle['feed']; query: string; limit: number }> = [
  { feed: 'US', query: '미국 증시 OR S&P500 OR 나스닥 마감 when:7d', limit: 6 },
  { feed: 'KR', query: '코스피 OR 코스닥 한국 증시 마감 when:7d', limit: 6 },
  { feed: 'TECH', query: '필라델피아 반도체 OR 엔비디아 OR 빅테크 주가 when:7d', limit: 6 },
  { feed: 'MACRO', query: '연준 FOMC OR 한국은행 기준금리 OR 미국 국채금리 when:7d', limit: 6 },
  { feed: 'RISK', query: '증시 리스크 OR 관세 우려 OR 인플레이션 OR 환율 불안 when:7d', limit: 6 },
];

const REGION_LABEL_MAP: Record<NewsCategory, string> = {
  US: '미국 증시',
  KR: '한국 증시',
  MACRO: '거시경제 · 금리',
  TECH: '반도체 · 빅테크',
};

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .trim();
}

function sanitizeUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function formatRssDateKst(rawDate: string): { formatted: string; ts: number } {
  const ts = Date.parse(rawDate);
  if (!Number.isFinite(ts)) {
    return { formatted: '', ts: 0 };
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(ts));

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const formatted = `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
  return { formatted, ts };
}

interface FredSeriesInfo {
  latestDate: string;
  latestValue: number;
  prevChangeDate: string | null;
  prevDistinctValue: number | null;
}

async function fetchFredSeries(seriesId: string): Promise<FredSeriesInfo | null> {
  try {
    const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(seriesId)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const text = await res.text();
    const rows = text
      .trim()
      .split('\n')
      .slice(1)
      .map((line) => {
        const [date, rawVal] = line.split(',');
        const val = Number(rawVal);
        return { date: date?.trim() ?? '', val };
      })
      .filter((r) => r.date && Number.isFinite(r.val));

    if (rows.length === 0) return null;
    const latest = rows[rows.length - 1];
    let prevDistinctValue: number | null = null;
    let prevChangeDate: string | null = null;

    for (let i = rows.length - 2; i >= 0; i--) {
      if (Math.abs(rows[i].val - latest.val) > 0.0001) {
        prevDistinctValue = rows[i].val;
        prevChangeDate = rows[i + 1].date;
        break;
      }
    }

    return {
      latestDate: latest.date,
      latestValue: latest.val,
      prevChangeDate,
      prevDistinctValue,
    };
  } catch {
    return null;
  }
}

interface BokRateInfo {
  currentRate: number;
  decisionDate: string;
  previousRate: number | null;
  previousDate: string | null;
}

async function fetchBokOfficialRate(): Promise<BokRateInfo | null> {
  try {
    const res = await fetch('https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const tbody = html.match(/<tbody[\s\S]*?<\/tbody>/i)?.[0] ?? '';
    const rowRegex = /<tr[^>]*>\s*<td[^>]*>\s*(\d{4})\s*<\/td>\s*<td[^>]*>\s*(\d{1,2})월\s*(\d{1,2})일\s*<\/td>\s*<td[^>]*>\s*([\d.]+)\s*<\/td>\s*<\/tr>/gi;

    const entries: Array<{ date: string; rate: number }> = [];
    for (const match of tbody.matchAll(rowRegex)) {
      const year = match[1];
      const month = match[2].padStart(2, '0');
      const day = match[3].padStart(2, '0');
      const rate = Number(match[4]);
      if (Number.isFinite(rate)) {
        entries.push({ date: `${year}-${month}-${day}`, rate });
      }
      if (entries.length >= 2) break;
    }

    if (entries.length === 0) return null;
    return {
      currentRate: entries[0].rate,
      decisionDate: entries[0].date,
      previousRate: entries[1]?.rate ?? null,
      previousDate: entries[1]?.date ?? null,
    };
  } catch {
    return null;
  }
}

async function fetchRssFeed(feed: RssArticle['feed'], query: string, limit: number): Promise<RssArticle[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
    const results: RssArticle[] = [];

    for (let i = 0; i < matches.length && results.length < limit; i++) {
      const block = matches[i][1];
      const rawTitle = decodeXmlEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
      const rawLink = decodeXmlEntities(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '');
      const rawPubDate = decodeXmlEntities(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
      const rawSource = decodeXmlEntities(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? '');

      const safeUrl = sanitizeUrl(rawLink);
      if (!rawTitle || !safeUrl) continue;

      let cleanTitle = rawTitle;
      if (rawSource && cleanTitle.endsWith(` - ${rawSource}`)) {
        cleanTitle = cleanTitle.slice(0, -(` - ${rawSource}`).length).trim();
      }

      const { formatted, ts } = formatRssDateKst(rawPubDate);
      results.push({
        id: `${feed}-${i}`,
        feed,
        title: cleanTitle,
        publisher: rawSource || '주요 언론',
        publishedAt: formatted,
        publishedTs: ts,
        url: safeUrl,
      });
    }

    return results.sort((a, b) => b.publishedTs - a.publishedTs);
  } catch {
    return [];
  }
}

interface YahooChartResult {
  meta?: {
    regularMarketPrice?: number;
    previousClose?: number;
    chartPreviousClose?: number;
    regularMarketDayHigh?: number;
    regularMarketDayLow?: number;
    regularMarketTime?: number;
    gmtoffset?: number;
    currentTradingPeriod?: {
      regular?: {
        start?: number;
        end?: number;
      };
    };
  };
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      close?: Array<number | null>;
    }>;
  };
}

async function fetchYahooQuote(cfg: SymbolConfig): Promise<MarketQuote> {
  const base: MarketQuote = {
    symbol: cfg.symbol,
    displaySymbol: cfg.displaySymbol,
    nameKo: cfg.nameKo,
    region: cfg.region,
    category: cfg.category,
    price: null,
    previousClose: null,
    change: null,
    changePercent: null,
    currency: cfg.currency,
    dayHigh: null,
    dayLow: null,
    tradingDate: '',
    marketState: 'CLOSED',
    marketStateLabel: '마감 종가',
    history: [],
    driver: '',
    source: 'yahoo',
  };

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(cfg.symbol)}?interval=1d&range=1mo`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return base;
    const json = (await res.json()) as { chart?: { result?: YahooChartResult[] } };
    const result = json?.chart?.result?.[0];
    if (!result?.meta) return base;

    const meta = result.meta;
    const timestamps = result.timestamp ?? [];
    const rawCloses = result.indicators?.quote?.[0]?.close ?? [];
    const pairs: Array<{ ts: number; close: number }> = [];

    for (let i = 0; i < Math.min(timestamps.length, rawCloses.length); i++) {
      const c = rawCloses[i];
      if (typeof c === 'number' && Number.isFinite(c)) {
        pairs.push({ ts: timestamps[i], close: c });
      }
    }

    const price =
      typeof meta.regularMarketPrice === 'number' && Number.isFinite(meta.regularMarketPrice)
        ? meta.regularMarketPrice
        : pairs.length > 0
          ? pairs[pairs.length - 1].close
          : null;

    if (price === null) return base;

    const nowSec = Math.floor(Date.now() / 1000);
    const regStart = meta.currentTradingPeriod?.regular?.start;
    const regEnd = meta.currentTradingPeriod?.regular?.end;
    const isLive =
      typeof regStart === 'number' && typeof regEnd === 'number' && nowSec >= regStart && nowSec <= regEnd;
    const marketState: MarketSessionState = isLive ? 'LIVE' : 'CLOSED';
    const marketStateLabel = isLive ? '장중 실시간' : '마감 종가';

    const gmtOffset = typeof meta.gmtoffset === 'number' ? meta.gmtoffset : 0;
    const marketTime =
      typeof meta.regularMarketTime === 'number' ? meta.regularMarketTime : pairs[pairs.length - 1]?.ts ?? 0;

    let prevClose: number | null = null;
    if (pairs.length >= 2) {
      const lastDay = Math.floor((pairs[pairs.length - 1].ts + gmtOffset) / 86400);
      const marketDay = Math.floor((marketTime + gmtOffset) / 86400);
      prevClose = lastDay === marketDay ? pairs[pairs.length - 2].close : pairs[pairs.length - 1].close;
    } else if (typeof meta.previousClose === 'number' && Number.isFinite(meta.previousClose)) {
      prevClose = meta.previousClose;
    } else if (typeof meta.chartPreviousClose === 'number' && Number.isFinite(meta.chartPreviousClose)) {
      prevClose = meta.chartPreviousClose;
    }

    const change = prevClose !== null ? price - prevClose : null;
    const changePercent =
      prevClose !== null && prevClose !== 0 && change !== null ? (change / prevClose) * 100 : null;

    const history = pairs.map((p) => Number(p.close.toFixed(2)));
    if (history.length > 0 && Math.abs(history[history.length - 1] - price) > 0.0001) {
      history[history.length - 1] = Number(price.toFixed(2));
    }

    const tradingDate = marketTime
      ? new Date((marketTime + gmtOffset) * 1000).toISOString().slice(0, 10)
      : '';

    return {
      ...base,
      price: Number(price.toFixed(2)),
      previousClose: prevClose !== null ? Number(prevClose.toFixed(2)) : null,
      change: change !== null ? Number(change.toFixed(2)) : null,
      changePercent: changePercent !== null ? Number(changePercent.toFixed(2)) : null,
      dayHigh: typeof meta.regularMarketDayHigh === 'number' ? Number(meta.regularMarketDayHigh.toFixed(2)) : null,
      dayLow: typeof meta.regularMarketDayLow === 'number' ? Number(meta.regularMarketDayLow.toFixed(2)) : null,
      tradingDate,
      marketState,
      marketStateLabel,
      history,
      source: 'yahoo',
    };
  } catch {
    return base;
  }
}

function detectTickersFromText(text: string): string[] {
  const checks: Array<[RegExp, string]> = [
    [/S&P\s?500/i, 'S&P 500'],
    [/나스닥|NASDAQ/i, 'NASDAQ'],
    [/필라델피아|반도체|SOX/i, 'SOX'],
    [/코스피|KOSPI/i, 'KOSPI'],
    [/코스닥|KOSDAQ/i, 'KOSDAQ'],
    [/엔비디아|NVDA/i, 'NVDA'],
    [/애플|AAPL/i, 'AAPL'],
    [/마이크로소프트|MSFT/i, 'MSFT'],
    [/구글|알파벳|GOOGL/i, 'GOOGL'],
    [/아마존|AMZN/i, 'AMZN'],
    [/메타|META/i, 'META'],
    [/테슬라|TSLA/i, 'TSLA'],
    [/브로드컴|AVGO/i, 'AVGO'],
    [/삼성전자|하이닉스/i, 'KR 반도체'],
    [/연준|FOMC|파월/i, 'Fed'],
    [/한국은행|금통위/i, 'BOK'],
  ];
  const found: string[] = [];
  for (const [re, label] of checks) {
    if (re.test(text) && !found.includes(label)) {
      found.push(label);
    }
  }
  return found.slice(0, 3);
}

function buildBaselineBriefFromLiveFeeds(
  quotes: MarketQuote[],
  rssArticles: RssArticle[],
  fedLower: FredSeriesInfo | null,
  fedUpper: FredSeriesInfo | null,
  us2yFred: FredSeriesInfo | null,
  bokRate: BokRateInfo | null
): MarketBriefResponse {
  const quoteBySymbol = new Map(quotes.map((q) => [q.symbol, q]));
  const sp = quoteBySymbol.get('^GSPC');
  const nq = quoteBySymbol.get('^IXIC');
  const sox = quoteBySymbol.get('^SOX');
  const kospi = quoteBySymbol.get('^KS11');
  const us10y = quoteBySymbol.get('^TNX');
  const usdkrw = quoteBySymbol.get('KRW=X');
  const vix = quoteBySymbol.get('^VIX');

  const latestTradingDate =
    sp?.tradingDate || kospi?.tradingDate || new Date().toISOString().slice(0, 10);

  const usSessionWord = sp?.marketState === 'LIVE' ? '장중' : '마감';
  const spPct = sp?.changePercent ?? 0;
  const soxPct = sox?.changePercent ?? 0;
  const kospiPct = kospi?.changePercent ?? 0;

  const usTone = spPct >= 0.4 ? `${usSessionWord} 강세` : spPct <= -0.4 ? `${usSessionWord} 약세` : `${usSessionWord} 혼조`;
  const krTone = kospiPct >= 0.4 ? '상승 마감' : kospiPct <= -0.4 ? '하락 마감' : '보합권 마감';
  const soxTone = soxPct >= 0.5 ? '반도체 강세' : soxPct <= -0.5 ? '반도체 약세' : '반도체 보합';

  const headline = `미국 증시 ${usTone} 속 ${soxTone} · 코스피 ${krTone}`;
  const subheadline = [
    sp && sp.price !== null && sp.changePercent !== null
      ? `S&P 500 ${sp.price.toLocaleString('en-US')} (${sp.changePercent >= 0 ? '+' : ''}${sp.changePercent.toFixed(2)}%, ${sp.marketStateLabel})`
      : null,
    nq && nq.price !== null && nq.changePercent !== null
      ? `나스닥 ${nq.price.toLocaleString('en-US')} (${nq.changePercent >= 0 ? '+' : ''}${nq.changePercent.toFixed(2)}%)`
      : null,
    sox && sox.price !== null && sox.changePercent !== null
      ? `필라델피아 반도체 ${sox.price.toLocaleString('en-US')} (${sox.changePercent >= 0 ? '+' : ''}${sox.changePercent.toFixed(2)}%)`
      : null,
    kospi && kospi.price !== null && kospi.changePercent !== null
      ? `코스피 ${kospi.price.toLocaleString('en-US')} (${kospi.changePercent >= 0 ? '+' : ''}${kospi.changePercent.toFixed(2)}%, ${kospi.marketStateLabel})`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const macroArticles = rssArticles.filter((a) => a.feed === 'MACRO');
  const riskArticles = rssArticles.filter((a) => a.feed === 'RISK');
  const usArticles = rssArticles.filter((a) => a.feed === 'US');
  const krArticles = rssArticles.filter((a) => a.feed === 'KR');
  const techArticles = rssArticles.filter((a) => a.feed === 'TECH');

  const fedDiff =
    fedUpper && fedUpper.prevDistinctValue !== null
      ? Number((fedUpper.latestValue - fedUpper.prevDistinctValue).toFixed(2))
      : null;
  const fedDirFromData: RateDirection =
    fedDiff !== null && fedDiff > 0 ? 'hike' : fedDiff !== null && fedDiff < 0 ? 'cut' : 'hold';
  const fedCurrentRate =
    fedLower && fedUpper
      ? `${fedLower.latestValue.toFixed(2)}% – ${fedUpper.latestValue.toFixed(2)}%`
      : 'FRED 공식 데이터 조회 실패';
  const fedLastChangeLabel =
    fedDiff !== null && fedUpper?.prevChangeDate
      ? `최근 조정 ${fedUpper.prevChangeDate} (${fedDiff > 0 ? '+' : ''}${fedDiff.toFixed(2)}%p)`
      : fedUpper
        ? `FRED 기준일 ${fedUpper.latestDate}`
        : '';

  const bokDiff =
    bokRate && bokRate.previousRate !== null
      ? Number((bokRate.currentRate - bokRate.previousRate).toFixed(2))
      : null;
  const bokDirFromData: RateDirection =
    bokDiff !== null && bokDiff > 0 ? 'hike' : bokDiff !== null && bokDiff < 0 ? 'cut' : 'hold';
  const bokCurrentRate = bokRate ? `${bokRate.currentRate.toFixed(2)}%` : '한국은행 공식 데이터 조회 실패';
  const bokLastChangeLabel =
    bokRate && bokDiff !== null
      ? `최근 결정 ${bokRate.decisionDate} (${bokDiff > 0 ? '+' : ''}${bokDiff.toFixed(2)}%p)`
      : bokRate
        ? `결정일 ${bokRate.decisionDate}`
        : '';

  const dirLabelMap: Record<RateDirection, string> = {
    cut: '금리 인하 기조',
    hold: '동결 · 신중론',
    hike: '금리 인상 기조',
  };

  const fedHeadline = macroArticles.find((a) => /연준|FOMC|美|미국/.test(a.title));
  const bokHeadline = macroArticles.find((a) => /한은|한국은행|금통위/.test(a.title));

  const rateOutlooks: RateOutlook[] = [
    {
      bank: 'FED',
      bankNameKo: '미국 연준 (Fed)',
      currentRate: fedCurrentRate,
      lastChangeLabel: fedLastChangeLabel,
      direction: fedDirFromData,
      directionLabelKo: dirLabelMap[fedDirFromData],
      nextMeeting: fedLastChangeLabel || 'FRED 공식 기준금리 연동',
      summary: fedHeadline
        ? `관련 보도(${fedHeadline.publisher}): "${fedHeadline.title}"`
        : `미 10년물 국채금리 ${us10y?.price?.toFixed(2) ?? '—'}% · 2년물 ${us2yFred ? `${us2yFred.latestValue.toFixed(2)}%` : '—'} 수준입니다.`,
      officialSourceUrl: 'https://fred.stlouisfed.org/series/DFEDTARU',
      officialSourceLabel: 'FRED 공식',
    },
    {
      bank: 'BOK',
      bankNameKo: '한국은행 (BOK)',
      currentRate: bokCurrentRate,
      lastChangeLabel: bokLastChangeLabel,
      direction: bokDirFromData,
      directionLabelKo: dirLabelMap[bokDirFromData],
      nextMeeting: bokLastChangeLabel || '한국은행 공식 기준금리 연동',
      summary: bokHeadline
        ? `관련 보도(${bokHeadline.publisher}): "${bokHeadline.title}"`
        : bokRate && bokRate.previousRate !== null
          ? `직전 ${bokRate.previousRate.toFixed(2)}%(${bokRate.previousDate})에서 ${bokRate.currentRate.toFixed(2)}%(${bokRate.decisionDate})로 조정되었습니다.`
          : '한국은행 공식 기준금리 고시 기준입니다.',
      officialSourceUrl: 'https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643',
      officialSourceLabel: '한국은행 공식',
    },
  ];

  const yieldDir: MacroDirection =
    (us10y?.change ?? 0) > 0.03 ? 'tightening' : (us10y?.change ?? 0) < -0.03 ? 'easing' : 'neutral';
  const fxDir: MacroDirection =
    (usdkrw?.changePercent ?? 0) > 0.3 ? 'tightening' : (usdkrw?.changePercent ?? 0) < -0.3 ? 'easing' : 'neutral';
  const vixDir: MacroDirection =
    (vix?.price ?? 0) >= 20 ? 'tightening' : (vix?.price ?? 0) <= 14 ? 'easing' : 'neutral';

  const us10yDeltaStr =
    us10y && us10y.change !== null ? `${us10y.change >= 0 ? '+' : ''}${us10y.change.toFixed(2)}%p` : '변동 확인';
  const spread10y2y =
    us10y && us10y.price !== null && us2yFred
      ? Number((us10y.price - us2yFred.latestValue).toFixed(2))
      : null;

  const macroSignals: MacroSignal[] = [
    {
      id: 'macro-yield',
      topic: '미국 국채금리 (10Y / 2Y)',
      direction: yieldDir,
      directionLabel:
        yieldDir === 'tightening' ? '금리 상방 압력' : yieldDir === 'easing' ? '금리 하방 압력' : '보합권',
      summary: `미 10년물 ${us10y?.price?.toFixed(2) ?? '—'}% (${us10yDeltaStr})${us2yFred ? ` · 2년물 ${us2yFred.latestValue.toFixed(2)}% (장단기차 ${spread10y2y !== null ? `${spread10y2y >= 0 ? '+' : ''}${spread10y2y.toFixed(2)}%p` : '—'})` : ''}`,
      impactOnEquities:
        (us10y?.price ?? 0) >= 4.8
          ? '5% 안팎 고금리 구간으로 기술주 밸류에이션 부담 지속'
          : yieldDir === 'easing'
            ? '장기금리 안정으로 성장주 할인율 부담 완화'
            : '국채금리 방향성에 따른 업종별 차별화',
      sourceUrl: 'https://fred.stlouisfed.org/series/DGS10',
      sourceTitle: 'FRED',
    },
    {
      id: 'macro-fx',
      topic: '원/달러 환율 (USD/KRW)',
      direction: fxDir,
      directionLabel:
        fxDir === 'tightening' ? '원화 약세' : fxDir === 'easing' ? '원화 강세' : '보합권',
      summary: `현재 ${usdkrw?.price?.toLocaleString('ko-KR') ?? '—'}원 (${usdkrw && usdkrw.changePercent !== null ? `${usdkrw.changePercent >= 0 ? '+' : ''}${usdkrw.changePercent.toFixed(2)}%` : '—'}) · 기준일 ${usdkrw?.tradingDate || latestTradingDate}`,
      impactOnEquities:
        fxDir === 'tightening'
          ? '외국인 수급 경계 및 수입 물가 부담 주시'
          : '환율 안정 시 코스피 외국인 수급 여건 우호적',
      sourceUrl: krArticles[0]?.url,
      sourceTitle: krArticles[0]?.publisher,
    },
    {
      id: 'macro-vix',
      topic: 'CBOE 변동성 지수 (VIX)',
      direction: vixDir,
      directionLabel:
        vixDir === 'tightening' ? '변동성 확대 (20+)' : vixDir === 'easing' ? '안정 구간 (<15)' : '보통 구간',
      summary: `현재 ${vix?.price?.toFixed(2) ?? '—'}pt (${vix && vix.changePercent !== null ? `${vix.changePercent >= 0 ? '+' : ''}${vix.changePercent.toFixed(2)}%` : '—'})`,
      impactOnEquities:
        vixDir === 'tightening'
          ? '20pt 상회 구간으로 단기 주가 변동성 경계 필요'
          : '위험자산 전반의 변동성 압력 제한적',
      sourceUrl: usArticles[0]?.url,
      sourceTitle: usArticles[0]?.publisher,
    },
  ];

  const riskSeen = new Set<string>();
  const riskPool = [...riskArticles, ...macroArticles].filter((a) => {
    const key = a.title.slice(0, 24);
    if (riskSeen.has(key)) return false;
    riskSeen.add(key);
    return true;
  }).slice(0, 4);

  const risks: RiskItem[] = riskPool.map((art, idx) => {
    const isHigh = /긴축|인상|충격|급락|급등|관세|전쟁|위기|경고|폭락|사이드카/.test(art.title);
    const category = /금리|연준|한은|FOMC|긴축/.test(art.title)
      ? '통화정책'
      : /관세|무역|중국|지정학/.test(art.title)
        ? '지정학 · 무역'
        : /환율|달러|외국인/.test(art.title)
          ? '환율 · 수급'
          : '시장 리스크';
    return {
      id: `risk-${idx}`,
      title: art.title,
      category,
      severity: isHigh ? 'high' : 'medium',
      severityLabel: isHigh ? '높음' : '주의',
      publisher: art.publisher,
      publishedAt: art.publishedAt || latestTradingDate,
      summary: '',
      affectedSectors: detectTickersFromText(art.title),
      sourceUrl: art.url,
      sourceTitle: art.publisher,
    };
  });

  const seenTitles = new Set<string>();
  const feedOrder: Array<{ items: RssArticle[]; region: NewsCategory }> = [
    { items: usArticles.slice(0, 4), region: 'US' },
    { items: krArticles.slice(0, 4), region: 'KR' },
    { items: techArticles.slice(0, 3), region: 'TECH' },
    { items: macroArticles.slice(0, 3), region: 'MACRO' },
  ];

  const news: NewsItem[] = [];
  for (const group of feedOrder) {
    for (const art of group.items) {
      const key = art.title.slice(0, 28);
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      news.push({
        id: `news-${news.length}`,
        region: group.region,
        regionLabel: REGION_LABEL_MAP[group.region],
        title: art.title,
        summary: '',
        publisher: art.publisher,
        publishedAt: art.publishedAt || latestTradingDate,
        url: art.url,
        relatedTickers: detectTickersFromText(art.title),
        isDirectLink: true,
      });
    }
  }

  const enrichedQuotes = quotes.map((q) => {
    const matcher = new RegExp(
      q.displaySymbol === 'S&P 500'
        ? 'S&P|미국 증시|뉴욕증시'
        : q.displaySymbol === 'NASDAQ'
          ? '나스닥|기술주'
          : q.displaySymbol === 'SOX'
            ? '반도체|필라델피아|엔비디아'
            : q.displaySymbol === 'KOSPI'
              ? '코스피|한국 증시'
              : q.displaySymbol === 'KOSDAQ'
                ? '코스닥'
                : `${q.displaySymbol}|${q.nameKo.split(' ')[0]}`,
      'i'
    );
    const match = rssArticles.find((a) => matcher.test(a.title));
    const factualFallback =
      q.previousClose !== null
        ? `전일 마감 종가 ${q.currency === 'USD' ? `$${q.previousClose.toFixed(2)}` : q.previousClose.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : '';
    return {
      ...q,
      driver: match ? match.title : factualFallback,
    };
  });

  const groundingSources: GroundingSource[] = rssArticles.slice(0, 12).map((a) => ({
    title: a.title,
    uri: a.url,
    domain: a.publisher,
  }));

  const dataSources = [
    'Yahoo Finance 실시간 시세',
    fedUpper ? `FRED 미 연준 기준금리 (${fedUpper.latestDate})` : null,
    bokRate ? `한국은행 공식 기준금리 (${bokRate.decisionDate})` : null,
    'Google News 실시간 한국어 피드',
  ].filter((x): x is string => Boolean(x));

  return {
    generatedAt: new Date().toISOString(),
    marketDateLabel: `${latestTradingDate} 기준 (${sp?.marketState === 'LIVE' ? '미국 장중 · 한국 마감' : '미국 · 한국 마감'})`,
    headline,
    subheadline,
    dataSources,
    indices: enrichedQuotes.filter((q) => q.category === 'index'),
    bigTech: enrichedQuotes.filter((q) => q.category === 'bigtech'),
    macroMetrics: enrichedQuotes.filter((q) => q.category === 'macro'),
    rateOutlooks,
    macroSignals,
    risks,
    news,
    groundingSources,
  };
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  }
  return JSON.parse(cleaned) as Record<string, unknown>;
}

async function enrichBriefWithGemini(
  baseline: MarketBriefResponse,
  rssArticles: RssArticle[]
): Promise<MarketBriefResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return baseline;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const quotesText = [...baseline.indices, ...baseline.bigTech, ...baseline.macroMetrics]
    .map(
      (q) =>
        `${q.displaySymbol}(${q.nameKo}): ${q.price ?? 'N/A'} ${q.currency} (${q.changePercent !== null ? `${q.changePercent >= 0 ? '+' : ''}${q.changePercent}%` : 'N/A'}, ${q.marketStateLabel}, 전일종가 ${q.previousClose ?? 'N/A'})`
    )
    .join('\n');

  const ratesText = baseline.rateOutlooks
    .map((r) => `${r.bankNameKo}: 현재 ${r.currentRate} (${r.lastChangeLabel})`)
    .join('\n');

  const articlesText = rssArticles
    .slice(0, 24)
    .map((a, idx) => `[${idx}] (${a.feed} | ${a.publisher} | ${a.publishedAt}) ${a.title}`)
    .join('\n');

  const prompt = `아래는 공식 소스에서 방금 수집한 실시간 시세, 공식 기준금리, 최신 금융 뉴스 헤드라인입니다.
절대 수치를 변경하거나 임의의 숫자를 지어내지 마세요. 주어진 사실과 헤드라인만 근거로 간결한 한국어 요약을 작성하세요.

[실시간 시세]
${quotesText}

[공식 기준금리]
${ratesText}

[최신 뉴스 헤드라인]
${articlesText}

순수 JSON만 출력:
{
  "headline": "미국·한국 증시 흐름을 1문장으로 압축 (38자 내외)",
  "subheadline": "핵심 지수·반도체·금리·환율 맥락 1~2문장",
  "fedSummary": "제공된 공식 기준금리와 헤드라인을 근거로 연준 금리 방향성 1~2문장 요약",
  "bokSummary": "제공된 공식 기준금리와 헤드라인을 근거로 한국은행 금리 방향성 1~2문장 요약",
  "riskSummaries": {
    "0": "목록 0번 리스크 헤드라인이 증시에 주는 영향 1문장"
  }
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          '당신은 금융 리서치 에디터입니다. 제공된 공식 수치와 실제 뉴스 헤드라인만 바탕으로 간결한 한국어 JSON을 출력하세요. 수치를 절대 임의로 변경하지 마세요.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    if (!response.text) return baseline;
    const aiData = extractJsonObject(response.text) as {
      headline?: string;
      subheadline?: string;
      fedSummary?: string;
      bokSummary?: string;
      riskSummaries?: Record<string, string>;
    };

    const rateOutlooks = baseline.rateOutlooks.map((r) => {
      if (r.bank === 'FED' && aiData.fedSummary?.trim()) {
        return { ...r, summary: aiData.fedSummary.trim() };
      }
      if (r.bank === 'BOK' && aiData.bokSummary?.trim()) {
        return { ...r, summary: aiData.bokSummary.trim() };
      }
      return r;
    });

    const riskSummaries = aiData.riskSummaries ?? {};
    const risks = baseline.risks.map((risk, idx) => {
      const s = riskSummaries[String(idx)];
      return s && s.trim() ? { ...risk, summary: s.trim() } : risk;
    });

    return {
      ...baseline,
      headline: aiData.headline?.trim() || baseline.headline,
      subheadline: aiData.subheadline?.trim() || baseline.subheadline,
      rateOutlooks,
      risks,
    };
  } catch (err) {
    console.warn('[gemini summary skipped, serving exact official & live feeds]', err instanceof Error ? err.message : err);
    return baseline;
  }
}

let cachedBrief: { data: MarketBriefResponse; expiresAt: number } | null = null;
let inFlightBrief: Promise<MarketBriefResponse> | null = null;

async function generateMarketBrief(): Promise<MarketBriefResponse> {
  const [liveQuotes, fedLower, fedUpper, us2yFred, bokRate, ...rssGroups] = await Promise.all([
    Promise.all(SYMBOLS.map((cfg) => fetchYahooQuote(cfg))),
    fetchFredSeries('DFEDTARL'),
    fetchFredSeries('DFEDTARU'),
    fetchFredSeries('DGS2'),
    fetchBokOfficialRate(),
    ...RSS_QUERIES.map((q) => fetchRssFeed(q.feed, q.query, q.limit)),
  ]);

  const allRss = rssGroups.flat();
  const hasAnyQuote = liveQuotes.some((q) => q.price !== null);
  if (!hasAnyQuote && allRss.length === 0) {
    throw new Error('실시간 시세 및 뉴스 피드에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }

  const baseline = buildBaselineBriefFromLiveFeeds(
    liveQuotes,
    allRss,
    fedLower,
    fedUpper,
    us2yFred,
    bokRate
  );
  return await enrichBriefWithGemini(baseline, allRss);
}

/**
 * Returns the cached market brief or fetches fresh data when expired or forced.
 */
export async function getCachedMarketBrief(forceRefresh = false): Promise<MarketBriefResponse> {
  if (!forceRefresh && cachedBrief && Date.now() < cachedBrief.expiresAt) {
    return cachedBrief.data;
  }

  if (!inFlightBrief || forceRefresh) {
    inFlightBrief = generateMarketBrief().finally(() => {
      inFlightBrief = null;
    });
  }

  const data = await inFlightBrief;
  cachedBrief = {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  return data;
}
