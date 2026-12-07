import { AlertTriangle, ExternalLink, Eye, ShieldAlert } from 'lucide-react';
import type { RiskItem } from '../types/market';

interface RiskRadarSectionProps {
  risks: RiskItem[];
}

function getSeverityDisplay(severity: RiskItem['severity']) {
  if (severity === 'high') {
    return {
      textClass: 'text-red-700 dark:text-red-400',
      Icon: ShieldAlert,
    };
  }
  if (severity === 'medium') {
    return {
      textClass: 'text-amber-700 dark:text-amber-400',
      Icon: AlertTriangle,
    };
  }
  return {
    textClass: 'text-slate-600 dark:text-slate-400',
    Icon: Eye,
  };
}

export function RiskRadarSection({ risks }: RiskRadarSectionProps) {
  if (risks.length === 0) return null;

  return (
    <section aria-labelledby="risk-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="risk-heading"
          className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100"
        >
          시장 우려 리스크 점검
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          미국 · 한국 증시 하방 압력 및 변동성 유발 요인
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {risks.map((risk) => {
            const sev = getSeverityDisplay(risk.severity);
            const SeverityIcon = sev.Icon;

            return (
              <article key={risk.id} className="p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {risk.category}
                    </span>
                    <span className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${sev.textClass}`}>
                      <SeverityIcon className="w-3.5 h-3.5" />
                      <span>위험도 {risk.severityLabel}</span>
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {risk.sourceUrl ? (
                      <a
                        href={risk.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-2 transition-colors"
                      >
                        {risk.title}
                      </a>
                    ) : (
                      risk.title
                    )}
                  </h3>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {risk.publisher}
                    {risk.publishedAt ? ` · ${risk.publishedAt}` : ''}
                  </div>

                  {risk.summary && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {risk.summary}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">
                    {risk.affectedSectors.length > 0
                      ? `관련: ${risk.affectedSectors.join(' · ')}`
                      : risk.category}
                  </span>
                  {risk.sourceUrl && (
                    <a
                      href={risk.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>원문</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
