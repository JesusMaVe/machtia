// Mirrors TodayPage's layout so the real page replaces it without a jump
export function TodaySkeleton() {
  return (
    <div role="status" aria-busy="true" className="min-h-full p-4 sm:p-6 lg:p-8">
      <span className="sr-only">Loading today</span>
      <div aria-hidden="true" className="skeleton mx-1 mb-5 h-5 w-64 rounded-md bg-shell-surface/70" />
      <div aria-hidden="true" className="flex flex-col gap-5 lg:flex-row">
        <div className="skeleton min-h-[560px] rounded-[32px] bg-shell-ink/90 lg:min-h-[776px] lg:grow-[1.35] lg:basis-0" />
        <div className="flex flex-col gap-5 lg:w-100 lg:shrink-0">
          <div className="skeleton h-[420px] rounded-3xl bg-white/60" />
          <div className="skeleton h-24 rounded-3xl bg-white/60" />
        </div>
      </div>
    </div>
  );
}
