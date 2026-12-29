'use client';

/**
 * ProfileSkeleton — loading skeleton mirroring the ProfileShell + ProfileHero
 * + 2-column desktop layout.
 */
export default function ProfileSkeleton({ variant = 'user' }) {
  const containerClass =
    variant === 'admin'
      ? 'w-full p-4 sm:p-6 lg:p-8 space-y-5 animate-pulse'
      : 'w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5 animate-pulse';

  return (
    <div className="min-h-screen bg-background">
      <div className={containerClass}>
        {/* Page title */}
        <div className="space-y-2">
          <div className="h-7 w-36 rounded-md bg-muted" />
          <div className="h-3.5 w-56 rounded bg-muted/70" />
        </div>

        {/* Hero card */}
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="h-24 sm:h-32 w-full bg-muted/70" />
          <div className="px-5 sm:px-8 pb-6 sm:pb-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-16">
              <div className="h-32 w-32 rounded-full bg-muted ring-4 ring-card" />
              <div className="h-9 w-32 rounded-md bg-muted" />
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="h-6 w-48 rounded-md bg-muted" />
              <div className="h-3.5 w-64 rounded bg-muted/70" />
              <div className="flex gap-2 pt-1">
                <div className="h-6 w-28 rounded-full bg-muted" />
                <div className="h-6 w-28 rounded-full bg-muted" />
              </div>
            </div>
          </div>
        </div>

        {/* 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4">
              <div className="h-5 w-40 rounded bg-muted" />
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <div className="h-3.5 w-28 rounded bg-muted/60" />
                  <div className="h-3.5 w-36 rounded bg-muted/70" />
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4">
              <div className="h-5 w-36 rounded bg-muted" />
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <div className="h-3.5 w-28 rounded bg-muted/60" />
                  <div className="h-8 w-28 rounded-md bg-muted/70" />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4">
              <div className="h-5 w-36 rounded bg-muted" />
              <div className="h-24 w-full rounded-lg bg-muted/60" />
              <div className="h-9 w-full rounded-md bg-muted/70" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
