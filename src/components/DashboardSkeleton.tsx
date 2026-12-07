export function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="시장 브리핑 데이터를 불러오는 중입니다">
      {/* Executive Headline Skeleton */}
      <div className="space-y-2.5">
        <div className="h-3.5 w-52 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-8 w-full max-w-2xl bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-4 w-full max-w-3xl bg-slate-200/80 dark:bg-slate-800/80 rounded" />
      </div>

      {/* 5-Column Indices Strip Skeleton */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="p-4 space-y-3">
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-6 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* 2-Column Split Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="hidden sm:block h-5 w-16 bg-slate-100 dark:bg-slate-800/70 rounded" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="h-5 w-44 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              ))}
            </div>
            <div className="h-24 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
            <div className="h-24 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
            <div className="h-28 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
