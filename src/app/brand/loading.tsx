export default function BrandLoading() {
  return (
    <div className="sheet" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading the brand sheet</span>
      <div className="shell pt-[104px] pb-14 md:pt-[132px] md:pb-20">
        <div className="flex items-center gap-2">
          <div className="sheet-skeleton h-2.5 w-10" />
          <div className="sheet-skeleton h-2.5 w-16" />
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)] lg:items-start lg:gap-16">
          <div>
            <div className="sheet-skeleton h-2.5 w-44" />
            <div className="sheet-skeleton mt-5 h-12 w-[min(380px,90%)] md:h-16" />
            <div className="sheet-skeleton mt-3 h-12 w-[min(260px,70%)] md:h-16" />
            <div className="mt-7 max-w-[47ch] space-y-2.5">
              <div className="sheet-skeleton h-3 w-full" />
              <div className="sheet-skeleton h-3 w-[94%]" />
              <div className="sheet-skeleton h-3 w-[86%]" />
              <div className="sheet-skeleton h-3 w-1/2" />
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <div className="sheet-skeleton h-11 w-52" />
              <div className="sheet-skeleton h-11 w-40" />
            </div>
            <div className="mt-10 border-t border-[var(--sheet-line)]">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="border-b border-[var(--sheet-line)] py-4">
                  <div className="sheet-skeleton h-3 w-[min(460px,80%)]" />
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="sheet-skeleton aspect-[5/4] w-full" />
            <div className="sheet-skeleton mt-3 h-2.5 w-56" />
          </div>
        </div>
      </div>
    </div>
  );
}
