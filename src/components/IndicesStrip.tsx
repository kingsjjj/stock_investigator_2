import { X } from 'lucide-react';
import type { MarketQuote } from '../types/market';
import {
  type ColorConvention,
  formatDelta,
  formatPercent,
  formatPrice,
  getDeltaTone,
} from '../utils/format';
import { Sparkline } from './Sparkline';

interface IndicesStripProps {
  indices: MarketQuote[];
  convention: ColorConvention;
  selectedSymbol: string | null;
  onSelectSymbol: (symbol: string | null) => void;
  onFilterNewsByTicker: (ticker: string) => void;
}

export function IndicesStrip({
  indices,
  convention,
  selectedSymbol,
  onSelectSymbol,
  onFilterNewsByTicker,
}: IndicesStripProps) {
  const selectedIndex = indices.find((item) => item.symbol === selectedSymbol) ?? null;

  return (
    <section aria-labelledby="indices-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="indices-heading"
          className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100"
        >
          미국 · 한국 핵심 지수 종가
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          항목 클릭 시 30일 흐름 및 상세 범위 확인
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          {indices.map((item) => {
            const tone = getDeltaTone(item.changePercent, convention);
            const isSelected = selectedSymbol === item.symbol;
            return (
              <button
                key={item.symbol}
                type="button"
                onClick={() => onSelectSymbol(isSelected ? null : item.symbol)}
                aria-pressed={isSelected}
                className={`text-left p-4 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-50/60 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="truncate">
                    {item.region === 'US' ? '미국' : '한국'} · {item.nameKo}
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                    {item.marketStateLabel}
                  </span>
                </div>

                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {item.displaySymbol}
                  </span>
                  {item.tradingDate && (
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {item.tradingDate.slice(5)}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex items-end justify-between gap-2">
                  <div>
                    <div className="font-mono text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                      {formatPrice(item.price, item.currency)}
                    </div>
                    <div className={`mt-1 flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums ${tone.textClass}`}>
                      <span aria-label={tone.directionText}>{tone.arrow}</span>
                      <span>{formatPercent(item.changePercent)}</span>
                      <span className="text-[11px] opacity-80">
                        ({formatDelta(item.change, item.currency)})
                      </span>
                    </div>
                  </div>
                  <Sparkline
                    data={item.history}
                    strokeColor={tone.strokeColor}
                    fillColor={tone.fillColor}
                    width={74}
                    height={30}
                    label={item.displaySymbol}
                  />
                </div>

                {item.marketState === 'LIVE' && item.previousClose !== null ? (
                  <p className="mt-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    전일 마감 종가 {formatPrice(item.previousClose, item.currency)}
                  </p>
                ) : item.driver ? (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-1">
                    {item.driver}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>

        {selectedIndex && (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{selectedIndex.region === 'US' ? '미국 증시' : '한국 증시'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedIndex.symbol}</span>
                  {selectedIndex.tradingDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">마감 기준 {selectedIndex.tradingDate}</span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {selectedIndex.displaySymbol} — {selectedIndex.nameKo}
                </h3>
                {selectedIndex.driver && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {selectedIndex.driver}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onFilterNewsByTicker(selectedIndex.displaySymbol)}
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0"
                >
                  관련 뉴스 필터
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSymbol(null)}
                  aria-label="지수 상세 닫기"
                  className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">마감 종가</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatPrice(selectedIndex.price, selectedIndex.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">전일 종가</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatPrice(selectedIndex.previousClose, selectedIndex.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">장중 저가</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatPrice(selectedIndex.dayLow, selectedIndex.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">장중 고가</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatPrice(selectedIndex.dayHigh, selectedIndex.currency)}
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 flex flex-col items-end">
                <div className="w-full flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>최근 1개월 일별 종가 추세 ({selectedIndex.history.length}거래일)</span>
                  {selectedIndex.history.length >= 2 && (
                    <span className="font-mono tabular-nums">
                      최저 {Math.min(...selectedIndex.history).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      {' · '}
                      최고 {Math.max(...selectedIndex.history).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
                <div className="w-full overflow-hidden">
                  <Sparkline
                    data={selectedIndex.history}
                    strokeColor={getDeltaTone(selectedIndex.changePercent, convention).strokeColor}
                    fillColor={getDeltaTone(selectedIndex.changePercent, convention).fillColor}
                    width={520}
                    height={68}
                    label={`${selectedIndex.displaySymbol} 상세 1개월 추세`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
