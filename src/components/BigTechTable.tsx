import { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import type { MarketQuote } from '../types/market';
import {
  type ColorConvention,
  formatDelta,
  formatPercent,
  formatPrice,
  getDeltaTone,
} from '../utils/format';
import { Sparkline } from './Sparkline';

type SortKey = 'default' | 'changeDesc' | 'changeAsc' | 'priceDesc';

interface BigTechTableProps {
  stocks: MarketQuote[];
  convention: ColorConvention;
  onFilterNewsByTicker: (ticker: string) => void;
}

export function BigTechTable({ stocks, convention, onFilterNewsByTicker }: BigTechTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);

  const sortedStocks = useMemo(() => {
    const copy = [...stocks];
    if (sortKey === 'changeDesc') {
      copy.sort((a, b) => (b.changePercent ?? -999) - (a.changePercent ?? -999));
    } else if (sortKey === 'changeAsc') {
      copy.sort((a, b) => (a.changePercent ?? 999) - (b.changePercent ?? 999));
    } else if (sortKey === 'priceDesc') {
      copy.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return copy;
  }, [stocks, sortKey]);

  const gainersCount = stocks.filter((s) => (s.changePercent ?? 0) > 0).length;
  const losersCount = stocks.filter((s) => (s.changePercent ?? 0) < 0).length;

  return (
    <section
      aria-labelledby="bigtech-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col h-full"
    >
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="bigtech-heading"
            className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            주요 빅테크 시세 · 마감 종가
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            총 {stocks.length}종목 · 상승 {gainersCount} · 하락 {losersCount} · USD ({stocks[0]?.marketStateLabel || '마감 종가'})
          </p>
        </div>

        <div
          role="group"
          aria-label="빅테크 정렬 기준"
          className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md"
        >
          {(
            [
              { key: 'default', label: '대표순' },
              { key: 'changeDesc', label: '상승률순' },
              { key: 'changeAsc', label: '하락률순' },
              { key: 'priceDesc', label: '종가순' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortKey(opt.key)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                sortKey === opt.key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Synchronized 12-column header */}
      <div className="grid grid-cols-12 items-center px-5 py-2.5 gap-2 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
        <div className="col-span-5 sm:col-span-4 xl:col-span-3">종목</div>
        <div className="col-span-3 sm:col-span-3 xl:col-span-2 text-right">
          {stocks[0]?.marketState === 'LIVE' ? '현재가 (전일종가)' : '마감 종가'}
        </div>
        <div className="col-span-4 sm:col-span-3 xl:col-span-2 text-right">
          <button
            type="button"
            onClick={() => setSortKey((prev) => (prev === 'changeDesc' ? 'changeAsc' : 'changeDesc'))}
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
          >
            <span>등락률</span>
            <ArrowUpDown className="w-3 h-3" />
          </button>
        </div>
        <div className="hidden sm:block sm:col-span-2 xl:col-span-2 text-right">1개월 추세</div>
        <div className="hidden xl:block xl:col-span-3 pl-2">관련 이슈 / 전일 종가</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80 flex-1">
        {sortedStocks.map((stock) => {
          const tone = getDeltaTone(stock.changePercent, convention);
          const isExpanded = expandedSymbol === stock.symbol;
          const min30 = stock.history.length > 0 ? Math.min(...stock.history) : null;
          const max30 = stock.history.length > 0 ? Math.max(...stock.history) : null;
          const rangePos =
            min30 !== null && max30 !== null && stock.price !== null && max30 > min30
              ? Math.min(100, Math.max(0, ((stock.price - min30) / (max30 - min30)) * 100))
              : null;

          return (
            <div key={stock.symbol}>
              <button
                type="button"
                onClick={() => setExpandedSymbol(isExpanded ? null : stock.symbol)}
                aria-expanded={isExpanded}
                className="w-full text-left grid grid-cols-12 items-center py-3 px-5 gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
              >
                <div className="col-span-5 sm:col-span-4 xl:col-span-3 flex items-center gap-2 min-w-0">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0">
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0 flex items-baseline gap-1.5">
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                      {stock.displaySymbol}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {stock.nameKo}
                    </span>
                  </div>
                </div>

                <div className="col-span-3 sm:col-span-3 xl:col-span-2 text-right font-mono tabular-nums">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatPrice(stock.price, stock.currency)}
                  </div>
                  {stock.marketState === 'LIVE' && stock.previousClose !== null && (
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      종가 {formatPrice(stock.previousClose, stock.currency)}
                    </div>
                  )}
                </div>

                <div className={`col-span-4 sm:col-span-3 xl:col-span-2 text-right font-mono tabular-nums ${tone.textClass}`}>
                  <div className="text-sm font-medium">
                    <span className="mr-1 text-[11px]" aria-label={tone.directionText}>
                      {tone.arrow}
                    </span>
                    {formatPercent(stock.changePercent)}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {formatDelta(stock.change, stock.currency)}
                  </div>
                </div>

                <div className="hidden sm:flex sm:col-span-2 xl:col-span-2 justify-end">
                  <Sparkline
                    data={stock.history}
                    strokeColor={tone.strokeColor}
                    fillColor={tone.fillColor}
                    width={68}
                    height={24}
                    label={stock.displaySymbol}
                  />
                </div>

                <div className="hidden xl:block xl:col-span-3 text-xs text-slate-600 dark:text-slate-400 truncate pl-2">
                  {stock.driver || '시장 전반 흐름 연동'}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-4 pt-3 bg-slate-50/80 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">
                        {stock.driver || '최근 거래일 마감 기준 데이터입니다.'}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        <span>전일 종가 {formatPrice(stock.previousClose, stock.currency)}</span>
                        <span>장중 저가 {formatPrice(stock.dayLow, stock.currency)}</span>
                        <span>장중 고가 {formatPrice(stock.dayHigh, stock.currency)}</span>
                        {stock.tradingDate && <span>기준일 {stock.tradingDate}</span>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onFilterNewsByTicker(stock.displaySymbol)}
                      className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md hover:border-blue-400 dark:hover:border-blue-500 transition-colors whitespace-nowrap shrink-0"
                    >
                      {stock.displaySymbol} 관련 뉴스 보기
                    </button>
                  </div>

                  {rangePos !== null && min30 !== null && max30 !== null && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mb-1">
                        <span>1개월 최저 {formatPrice(min30, stock.currency)}</span>
                        <span>현재 위치</span>
                        <span>1개월 최고 {formatPrice(max30, stock.currency)}</span>
                      </div>
                      <div className="relative h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 bg-blue-600 dark:bg-blue-500 rounded-full"
                          style={{ width: `${rangePos}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
