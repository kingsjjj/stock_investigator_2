import { ArrowDownRight, ArrowRight, ArrowUpRight, ExternalLink } from 'lucide-react';
import type { MacroSignal, MarketQuote, RateOutlook } from '../types/market';
import {
  type ColorConvention,
  formatDelta,
  formatPercent,
  formatPrice,
  getDeltaTone,
} from '../utils/format';

interface MacroRatePanelProps {
  macroMetrics: MarketQuote[];
  rateOutlooks: RateOutlook[];
  macroSignals: MacroSignal[];
  convention: ColorConvention;
}

function getRateDirectionStyle(direction: RateOutlook['direction']) {
  if (direction === 'cut') {
    return {
      textClass: 'text-emerald-700 dark:text-emerald-400',
      Icon: ArrowDownRight,
      stepIndex: 0,
    };
  }
  if (direction === 'hike') {
    return {
      textClass: 'text-red-700 dark:text-red-400',
      Icon: ArrowUpRight,
      stepIndex: 2,
    };
  }
  return {
    textClass: 'text-amber-700 dark:text-amber-400',
    Icon: ArrowRight,
    stepIndex: 1,
  };
}

function getMacroSignalStyle(direction: MacroSignal['direction']) {
  if (direction === 'easing') {
    return {
      textClass: 'text-emerald-700 dark:text-emerald-400',
      Icon: ArrowDownRight,
    };
  }
  if (direction === 'tightening') {
    return {
      textClass: 'text-red-700 dark:text-red-400',
      Icon: ArrowUpRight,
    };
  }
  return {
    textClass: 'text-slate-600 dark:text-slate-400',
    Icon: ArrowRight,
  };
}

export function MacroRatePanel({
  macroMetrics,
  rateOutlooks,
  macroSignals,
  convention,
}: MacroRatePanelProps) {
  return (
    <section
      aria-labelledby="macro-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col h-full"
    >
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h2
          id="macro-heading"
          className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100"
        >
          금리 방향성 · 거시경제 지표
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          미국 연준(Fed) · 한국은행(BOK) 통화정책 기조 및 핵심 채권·환율 지표
        </p>
      </div>

      {/* Live Macro Benchmarks: US 10Y, USD/KRW, VIX */}
      <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
        {macroMetrics.map((metric) => {
          const tone = getDeltaTone(metric.changePercent, convention);
          return (
            <div key={metric.symbol} className="p-3.5">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {metric.nameKo}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPrice(metric.price, metric.currency)}
              </div>
              <div className={`mt-0.5 font-mono text-[11px] font-medium tabular-nums ${tone.textClass}`}>
                <span aria-label={tone.directionText}>{tone.arrow}</span>{' '}
                {metric.currency === '%'
                  ? formatDelta(metric.change, metric.currency)
                  : formatPercent(metric.changePercent)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Central Bank Rate Outlooks */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
        {rateOutlooks.map((outlook) => {
          const style = getRateDirectionStyle(outlook.direction);
          const DirectionIcon = style.Icon;

          return (
            <div key={outlook.bank} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                      {outlook.bankNameKo}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                      기준금리 {outlook.currentRate}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">{outlook.nextMeeting}</span>
                    {outlook.officialSourceUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={outlook.officialSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          <span>{outlook.officialSourceLabel || '공식 출처'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    )}
                  </div>
                </div>

                <div className={`flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${style.textClass}`}>
                  <DirectionIcon className="w-3.5 h-3.5" />
                  <span>{outlook.directionLabelKo}</span>
                </div>
              </div>

              {/* Clean 3-point policy stance track */}
              <div className="grid grid-cols-3 gap-1.5" aria-label={`${outlook.bankNameKo} 금리 방향성: ${outlook.directionLabelKo}`}>
                {(['인하 기조', '동결 · 신중', '인상 압력'] as const).map((label, idx) => {
                  const isActive = idx === style.stepIndex;
                  return (
                    <div key={label} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          isActive
                            ? idx === 0
                              ? 'bg-emerald-600 dark:bg-emerald-400'
                              : idx === 2
                                ? 'bg-red-600 dark:bg-red-400'
                                : 'bg-amber-500 dark:bg-amber-400'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <div
                        className={`text-[11px] text-center ${
                          isActive
                            ? 'font-semibold text-slate-900 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {label}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {outlook.summary}
              </p>
            </div>
          );
        })}
      </div>

      {/* Macro Signals List */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          핵심 거시경제 시그널
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 flex-1">
          {macroSignals.map((sig) => {
            const sigStyle = getMacroSignalStyle(sig.direction);
            const SigIcon = sigStyle.Icon;

            return (
              <div key={sig.id} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {sig.topic}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${sigStyle.textClass}`}>
                    <SigIcon className="w-3 h-3" />
                    {sig.directionLabel}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {sig.summary}
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">증시 영향: {sig.impactOnEquities}</span>
                  {sig.sourceUrl && (
                    <a
                      href={sig.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>근거 링크</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
