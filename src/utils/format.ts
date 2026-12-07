export type ColorConvention = 'KR' | 'US';

export function formatPrice(price: number | null, currency: string): string {
  if (price === null || !Number.isFinite(price)) return '—';
  if (currency === 'USD') {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (currency === 'KRW') {
    return `${price.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}원`;
  }
  if (currency === '%') {
    return `${price.toFixed(2)}%`;
  }
  return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDelta(change: number | null, currency: string): string {
  if (change === null || !Number.isFinite(change)) return '—';
  const sign = change > 0 ? '+' : '';
  if (currency === 'USD') {
    return `${sign}$${change.toFixed(2)}`;
  }
  if (currency === '%') {
    return `${sign}${change.toFixed(2)}%p`;
  }
  return `${sign}${change.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPercent(pct: number | null): string {
  if (pct === null || !Number.isFinite(pct)) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export interface DeltaTone {
  textClass: string;
  strokeColor: string;
  fillColor: string;
  arrow: string;
  directionText: string;
}

export function getDeltaTone(value: number | null, convention: ColorConvention): DeltaTone {
  if (value === null || !Number.isFinite(value) || Math.abs(value) < 0.005) {
    return {
      textClass: 'text-slate-600 dark:text-slate-400',
      strokeColor: '#64748B',
      fillColor: 'rgba(100, 116, 139, 0.12)',
      arrow: '–',
      directionText: '보합',
    };
  }

  const isUp = value > 0;
  if (convention === 'KR') {
    return isUp
      ? {
          textClass: 'text-red-600 dark:text-red-400',
          strokeColor: '#DC2626',
          fillColor: 'rgba(220, 38, 38, 0.12)',
          arrow: '▲',
          directionText: '상승',
        }
      : {
          textClass: 'text-blue-600 dark:text-blue-400',
          strokeColor: '#2563EB',
          fillColor: 'rgba(37, 99, 235, 0.12)',
          arrow: '▼',
          directionText: '하락',
        };
  }

  return isUp
    ? {
        textClass: 'text-emerald-600 dark:text-emerald-400',
        strokeColor: '#16A34A',
        fillColor: 'rgba(22, 163, 74, 0.12)',
        arrow: '▲',
        directionText: '상승',
      }
    : {
        textClass: 'text-red-600 dark:text-red-400',
        strokeColor: '#DC2626',
        fillColor: 'rgba(220, 38, 38, 0.12)',
        arrow: '▼',
        directionText: '하락',
      };
}

export function formatKstTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}
