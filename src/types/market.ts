export type MarketRegion = 'US' | 'KR' | 'MACRO';
export type QuoteCategory = 'index' | 'bigtech' | 'macro';
export type MarketSessionState = 'LIVE' | 'CLOSED';
export type RateDirection = 'cut' | 'hold' | 'hike';
export type MacroDirection = 'easing' | 'neutral' | 'tightening';
export type RiskSeverity = 'high' | 'medium' | 'watch';
export type NewsCategory = 'US' | 'KR' | 'MACRO' | 'TECH';

export interface MarketQuote {
  symbol: string;
  displaySymbol: string;
  nameKo: string;
  region: MarketRegion;
  category: QuoteCategory;
  price: number | null;
  previousClose: number | null;
  change: number | null;
  changePercent: number | null;
  currency: string;
  dayHigh: number | null;
  dayLow: number | null;
  tradingDate: string;
  marketState: MarketSessionState;
  marketStateLabel: string;
  history: number[];
  driver: string;
  source: 'yahoo';
}

export interface RateOutlook {
  bank: 'FED' | 'BOK';
  bankNameKo: string;
  currentRate: string;
  lastChangeLabel: string;
  direction: RateDirection;
  directionLabelKo: string;
  nextMeeting: string;
  summary: string;
  officialSourceUrl?: string;
  officialSourceLabel?: string;
}

export interface MacroSignal {
  id: string;
  topic: string;
  direction: MacroDirection;
  directionLabel: string;
  summary: string;
  impactOnEquities: string;
  sourceUrl?: string;
  sourceTitle?: string;
}

export interface RiskItem {
  id: string;
  title: string;
  category: string;
  severity: RiskSeverity;
  severityLabel: string;
  publisher: string;
  publishedAt: string;
  summary: string;
  affectedSectors: string[];
  sourceUrl?: string;
  sourceTitle?: string;
}

export interface NewsItem {
  id: string;
  region: NewsCategory;
  regionLabel: string;
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string;
  url: string;
  relatedTickers: string[];
  isDirectLink: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
  domain: string;
}

export interface MarketBriefResponse {
  generatedAt: string;
  marketDateLabel: string;
  headline: string;
  subheadline: string;
  dataSources: string[];
  indices: MarketQuote[];
  bigTech: MarketQuote[];
  macroMetrics: MarketQuote[];
  rateOutlooks: RateOutlook[];
  macroSignals: MacroSignal[];
  risks: RiskItem[];
  news: NewsItem[];
  groundingSources: GroundingSource[];
}
