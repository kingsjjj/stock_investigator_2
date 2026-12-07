import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Globe,
  LayoutDashboard,
  Menu,
  Moon,
  Newspaper,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { BigTechTable } from './components/BigTechTable';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { IndicesStrip } from './components/IndicesStrip';
import { MacroRatePanel } from './components/MacroRatePanel';
import { NewsFeedSection } from './components/NewsFeedSection';
import { RiskRadarSection } from './components/RiskRadarSection';
import type { MarketBriefResponse } from './types/market';
import { type ColorConvention, formatKstTimestamp } from './utils/format';

type NavSection = 'overview' | 'markets' | 'macro' | 'news';

const NAV_ITEMS: Array<{ id: NavSection; label: string; breadcrumb: string; Icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: '전체 브리핑', breadcrumb: '미국 · 한국 마감 종합', Icon: LayoutDashboard },
  { id: 'markets', label: '지수 · 빅테크', breadcrumb: '주요 지수 및 빅테크 종가', Icon: BarChart3 },
  { id: 'macro', label: '금리 · 거시 · 리스크', breadcrumb: '거시경제 및 리스크 점검', Icon: Globe },
  { id: 'news', label: '증시 주요 뉴스', breadcrumb: '미국 · 한국 증시 뉴스', Icon: Newspaper },
];

export default function App() {
  const [brief, setBrief] = useState<MarketBriefResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedIndexSymbol, setSelectedIndexSymbol] = useState<string | null>(null);
  const [activeTickerFilter, setActiveTickerFilter] = useState<string | null>(null);

  const [convention, setConvention] = useState<ColorConvention>('KR');
  const [isDark, setIsDark] = useState(false);

  const newsAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const fetchBrief = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const endpoint = forceRefresh ? '/api/market-brief?refresh=1' : '/api/market-brief';
      const res = await fetch(endpoint);
      const rawText = await res.text();
      let payload: (MarketBriefResponse & { error?: string }) | null = null;
      try {
        payload = JSON.parse(rawText) as MarketBriefResponse & { error?: string };
      } catch {
        payload = null;
      }

      if (!res.ok) {
        throw new Error(
          payload?.error || `시장 브리핑 API 응답 오류 (HTTP ${res.status})`
        );
      }

      if (!payload) {
        throw new Error('시장 브리핑 API가 올바른 JSON 데이터를 반환하지 않았습니다.');
      }

      setBrief(payload);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : '네트워크 오류로 시장 브리핑을 불러오지 못했습니다.';
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBrief(false);
  }, [fetchBrief]);

  const handleFilterNewsByTicker = useCallback((ticker: string) => {
    setActiveTickerFilter(ticker);
    if (activeNav !== 'overview' && activeNav !== 'news') {
      setActiveNav('news');
    } else {
      requestAnimationFrame(() => {
        newsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [activeNav]);

  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="h-14 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveNav('overview');
            }}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            MarketPulse
          </a>
        </div>

        <nav aria-label="대시보드 메뉴" className="p-3 space-y-1 flex-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveNav(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Display Preferences */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              등락 색상 기준
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => setConvention('KR')}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  convention === 'KR'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                한국식 (▲빨강)
              </button>
              <button
                type="button"
                onClick={() => setConvention('US')}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  convention === 'US'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                미국식 (▲초록)
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span>{isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}</span>
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                MarketPulse
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="메뉴 닫기"
                className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="p-3 space-y-1 flex-1">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeNav === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveNav(id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                <button
                  type="button"
                  onClick={() => setConvention('KR')}
                  className={`px-2 py-1.5 text-xs font-medium rounded ${
                    convention === 'KR'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  한국식 ▲빨강
                </button>
                <button
                  type="button"
                  onClick={() => setConvention('US')}
                  className={`px-2 py-1.5 text-xs font-medium rounded ${
                    convention === 'US'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  미국식 ▲초록
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <span>{isDark ? '라이트 모드' : '다크 모드'}</span>
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div id="top" className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-14 sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-5 sm:px-8 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="메뉴 열기"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                마켓 브리핑
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavMeta.breadcrumb}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchBrief(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? '브리핑 갱신 중' : '브리핑 새로고침'}</span>
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-8">
          {error && (
            <div
              role="alert"
              className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/70 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    시장 브리핑을 불러오지 못했습니다
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fetchBrief(true)}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 rounded-md hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
              >
                다시 시도
              </button>
            </div>
          )}

          {loading && !brief ? (
            <DashboardSkeleton />
          ) : brief ? (
            <>
              {/* Executive Summary Band */}
              <section aria-label="오늘의 증시 핵심 요약" className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {brief.marketDateLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    업데이트 {formatKstTimestamp(brief.generatedAt)} KST
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>미국 · 한국 증시 및 거시경제 브리핑</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance max-w-4xl">
                  {brief.headline}
                </h1>
                <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 max-w-4xl">
                  {brief.subheadline}
                </p>
              </section>

              {/* Indices Strip */}
              {(activeNav === 'overview' || activeNav === 'markets') && (
                <IndicesStrip
                  indices={brief.indices}
                  convention={convention}
                  selectedSymbol={selectedIndexSymbol}
                  onSelectSymbol={setSelectedIndexSymbol}
                  onFilterNewsByTicker={handleFilterNewsByTicker}
                />
              )}

              {/* Big Tech + Macro & Rates 2-Column Split */}
              {activeNav === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div className="lg:col-span-7">
                    <BigTechTable
                      stocks={brief.bigTech}
                      convention={convention}
                      onFilterNewsByTicker={handleFilterNewsByTicker}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <MacroRatePanel
                      macroMetrics={brief.macroMetrics}
                      rateOutlooks={brief.rateOutlooks}
                      macroSignals={brief.macroSignals}
                      convention={convention}
                    />
                  </div>
                </div>
              )}

              {activeNav === 'markets' && (
                <BigTechTable
                  stocks={brief.bigTech}
                  convention={convention}
                  onFilterNewsByTicker={handleFilterNewsByTicker}
                />
              )}

              {activeNav === 'macro' && (
                <MacroRatePanel
                  macroMetrics={brief.macroMetrics}
                  rateOutlooks={brief.rateOutlooks}
                  macroSignals={brief.macroSignals}
                  convention={convention}
                />
              )}

              {/* Risk Radar */}
              {(activeNav === 'overview' || activeNav === 'macro') && (
                <RiskRadarSection risks={brief.risks} />
              )}

              {/* News Feed with Verified Links */}
              {(activeNav === 'overview' || activeNav === 'news') && (
                <div ref={newsAnchorRef} className="scroll-mt-20">
                  <NewsFeedSection
                    news={brief.news}
                    groundingSources={brief.groundingSources}
                    activeTickerFilter={activeTickerFilter}
                    onClearTickerFilter={() => setActiveTickerFilter(null)}
                  />
                </div>
              )}
            </>
          ) : null}
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 mt-8">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {brief?.dataSources?.length
                ? `데이터 출처: ${brief.dataSources.join(' · ')}`
                : 'MarketPulse Desk · 미국 및 한국 증시 · 거시경제 브리핑'}
            </span>
            <span>공개 시세·공식 기관 고시 및 언론 보도 기반 정보이며 투자 자문이 아닙니다.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
