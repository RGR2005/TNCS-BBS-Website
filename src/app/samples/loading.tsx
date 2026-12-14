export default function SamplesLoading() {
  return (
    <div className="shell py-16 md:py-24" aria-busy="true" aria-label="Loading the sample library">
      <div className="h-3 w-28 animate-pulse bg-surface-2" />
      <div className="mt-6 h-14 w-3/4 max-w-xl animate-pulse bg-surface-2" />
      <div className="mt-3 h-14 w-1/2 max-w-md animate-pulse bg-surface-2" />
      <div className="mt-8 h-4 w-full max-w-2xl animate-pulse bg-surface-2" />
      <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="border border-line bg-surface">
            <div className="aspect-[4/3] animate-pulse bg-surface-2" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-24 animate-pulse bg-surface-2" />
              <div className="h-5 w-3/4 animate-pulse bg-surface-2" />
              <div className="h-3 w-full animate-pulse bg-surface-2" />
            </div>
          </div>
        ))}
      </div>
      <p className="sr-only">Loading the sample library</p>
    </div>
  );
}
