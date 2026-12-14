export default function ProjectsLoading() {
  return (
    <div className="pt-[92px] md:pt-[112px]">
      <div className="shell pb-10 md:pb-14">
        <div className="skeleton h-3 w-40" />
        <div className="skeleton mt-8 h-14 w-[min(620px,80%)]" />
        <div className="skeleton mt-4 h-14 w-[min(420px,60%)]" />
        <div className="mt-8 max-w-[52ch] space-y-2">
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-4/5" />
        </div>
      </div>
      <div className="shell">
        <div className="flex flex-wrap gap-2 border-y border-line py-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-10 w-24" />
          ))}
        </div>
        <div className="mt-8 grid gap-x-8 gap-y-10 pb-20 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <div className="skeleton aspect-[4/3] w-full" />
              <div className="skeleton mt-4 h-4 w-3/4" />
              <div className="skeleton mt-2 h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
