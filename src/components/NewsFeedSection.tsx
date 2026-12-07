import { useMemo, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import type { GroundingSource, NewsCategory, NewsItem } from '../types/market';

type CategoryFilter = 'ALL' | NewsCategory;

interface NewsFeedSectionProps {
  news: NewsItem[];
  groundingSources: GroundingSource[];
  activeTickerFilter: string | null;
  onClearTickerFilter: () => void;
}

const FILTER_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'ALL', label: '전체 뉴스' },
  { id: 'US', label: '미국 증시' },
  { id: 'KR', label: '한국 증시' },
  { id: 'TECH', label: '반도체 · 빅테크' },
  { id: 'MACRO', label: '거시경제 · 금리' },
];

export function NewsFeedSection({
  news,
  groundingSources,
  activeTickerFilter,
  onClearTickerFilter,
}: NewsFeedSectionProps) {
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [query, setQuery] = useState('');

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ticker = activeTickerFilter?.toLowerCase() ?? null;

    return news.filter((item) => {
      if (category !== 'ALL' && item.region !== category) return false;

      if (ticker) {
        const hay = `${item.title} ${item.summary} ${item.relatedTickers.join(' ')}`.toLowerCase();
        if (!hay.includes(ticker)) return false;
      }

      if (q) {
        const hay = `${item.title} ${item.summary} ${item.publisher} ${item.relatedTickers.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [news, category, query, activeTickerFilter]);

  const countsByCat = useMemo(() => {
    const map: Record<CategoryFilter, number> = {
      ALL: news.length,
      US: 0,
      KR: 0,
      TECH: 0,
      MACRO: 0,
    };
    for (const item of news) {
      map[item.region] += 1;
    }
    return map;
  }, [news]);

  return (
    <section aria-labelledby="news-heading" className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        {/* Header + Filter Controls */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2
              id="news-heading"
              className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              미국 · 한국 증시 주요 뉴스
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              총 {filteredNews.length}건 표시 · 각 기사 제목 클릭 시 원문 링크로 이동합니다
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Category Filter */}
            <div
              role="tablist"
              aria-label="뉴스 카테고리 필터"
              className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md overflow-x-auto max-w-full"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setCategory(tab.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label} ({countsByCat[tab.id]})
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="종목·키워드·언론사 검색"
                aria-label="뉴스 검색"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Active Ticker Filter Notice */}
        {activeTickerFilter && (
          <div className="px-5 py-2.5 bg-blue-50/70 dark:bg-blue-950/30 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <span className="text-blue-900 dark:text-blue-200">
              선택된 종목 필터: <strong className="font-mono">{activeTickerFilter}</strong> 관련 뉴스만 표시 중
            </span>
            <button
              type="button"
              onClick={onClearTickerFilter}
              className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300 hover:underline font-medium whitespace-nowrap shrink-0"
            >
              <span>필터 해제</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* News List */}
        {filteredNews.length === 0 ? (
          <div className="px-5 py-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              조건에 일치하는 뉴스가 없습니다.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              카테고리나 검색어를 초기화하면 전체 증시 뉴스를 확인할 수 있습니다.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('ALL');
                setQuery('');
                onClearTickerFilter();
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 rounded-md hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors"
            >
              필터 전체 초기화
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredNews.map((item) => (
              <article
                key={item.id}
                className="px-5 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  {/* Quiet unboxed metadata line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {item.regionLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.publisher}</span>
                    {item.publishedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.publishedAt}</span>
                      </>
                    )}
                    {item.relatedTickers.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {item.relatedTickers.join(' / ')}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Clickable Headline */}
                  <h3 className="text-sm sm:text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline decoration-blue-600/50 underline-offset-2 transition-colors"
                    >
                      {item.title}
                    </a>
                  </h3>

                  {/* Concise summary (only shown when present) */}
                  {item.summary && (
                    <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 max-w-4xl">
                      {item.summary}
                    </p>
                  )}
                </div>

                {/* Direct Link Affordance */}
                <div className="sm:self-center shrink-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-md hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{item.isDirectLink ? '원문 보기' : '기사 검색'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Verified Grounding Sources Directory */}
        {groundingSources.length > 0 && (
          <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
              브리핑 참고 원문 출처 ({groundingSources.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
              {groundingSources.slice(0, 12).map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 transition-colors py-0.5 min-w-0"
                >
                  <span className="truncate group-hover:underline">{src.title}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 shrink-0 font-mono">
                    <span className="hidden sm:inline max-w-[96px] truncate">{src.domain}</span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
