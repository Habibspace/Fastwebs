import { BrandLogo } from "@/components/BrandLogo";

/**
 * Lightweight landing-page skeleton shown only while the `/` route chunk downloads.
 * Uses zero UI-kit or template-catalog dependencies while mirroring LandingPage layout.
 */
export function LandingPageSkeleton() {
  return (
    <div
      className="flex min-h-screen w-full flex-col items-start gap-2 bg-surface-page"
      aria-busy="true"
      aria-label="Loading Fastwebs"
    >
      <header className="flex w-full flex-col items-center border-b border-solid border-border-subtle bg-surface-page">
        <div className="flex w-full max-w-[1200px] items-center justify-between gap-4 px-6 py-4 mobile:px-4">
          <span className="inline-flex shrink-0 items-center">
            <BrandLogo variant="full" tone="auto" size="md" alt="" />
          </span>
          <div className="flex items-center gap-6 mobile:hidden">
            <div className="fw-skeleton h-4 w-16 rounded-sm" />
            <div className="fw-skeleton h-4 w-20 rounded-sm" />
          </div>
          <div className="fw-skeleton h-11 w-28 rounded-lg mobile:h-9 mobile:w-24" />
        </div>
      </header>

      <div className="flex w-full flex-col items-center bg-surface-page">
        <div className="flex w-full max-w-[1200px] flex-col items-center gap-6 px-6 pb-12 pt-16 mobile:px-4 mobile:pb-8 mobile:pt-12">
          <div className="fw-skeleton h-7 w-40 rounded-full" />
          <div className="flex w-full max-w-[960px] flex-col items-center gap-3">
            <div className="fw-skeleton h-12 w-[min(460px,85%)] rounded-sm mobile:h-9" />
            <div className="fw-skeleton h-12 w-[min(280px,55%)] rounded-sm mobile:h-9" />
          </div>
          <div className="flex w-full max-w-[760px] flex-col items-center gap-2">
            <div className="fw-skeleton h-5 w-[min(560px,92%)] rounded-sm" />
            <div className="fw-skeleton h-5 w-[min(440px,78%)] rounded-sm" />
          </div>
          <div className="fw-skeleton mt-2 h-14 w-full max-w-[600px] rounded-xl" />
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col items-center bg-surface-subtle">
        <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 pb-24 pt-8 mobile:gap-8 mobile:px-4 mobile:pb-16 mobile:pt-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="fw-skeleton h-9 w-16 rounded-full" />
            <div className="fw-skeleton h-9 w-24 rounded-full" />
            <div className="fw-skeleton h-9 w-28 rounded-full" />
            <div className="fw-skeleton h-9 w-24 rounded-full" />
          </div>
          <div className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex w-full flex-col overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page"
              >
                <div className="fw-skeleton aspect-[4/3] w-full" />
                <div className="flex flex-col gap-2 px-5 py-4">
                  <div className="fw-skeleton h-3.5 w-20 rounded-sm" />
                  <div className="fw-skeleton h-5 w-40 rounded-sm" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Neutral website canvas skeleton with zero platform branding.
 * Safe for anonymous client previews (/preview, /:slug/preview, /draft) as well as editor/viewer canvases.
 */
export function WebsiteCanvasSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex w-full flex-col bg-surface-page ${className}`}
      aria-busy="true"
      aria-label="Loading website preview"
    >
      {/* Website header */}
      <div className="flex h-16 w-full items-center justify-between gap-4 border-b border-solid border-border-subtle px-8 mobile:px-4">
        <div className="fw-skeleton h-5 w-32 rounded-sm" />
        <div className="flex items-center gap-6 mobile:hidden">
          <div className="fw-skeleton h-3.5 w-14 rounded-sm" />
          <div className="fw-skeleton h-3.5 w-16 rounded-sm" />
          <div className="fw-skeleton h-3.5 w-14 rounded-sm" />
          <div className="fw-skeleton h-3.5 w-14 rounded-sm" />
        </div>
        <div className="fw-skeleton h-9 w-28 rounded-sm" />
      </div>

      {/* Hero section */}
      <div className="mx-auto grid w-full max-w-[1160px] grid-cols-2 items-center gap-10 px-8 py-14 mobile:grid-cols-1 mobile:gap-6 mobile:px-4 mobile:py-8">
        <div className="flex flex-col items-start gap-4">
          <div className="fw-skeleton h-3 w-28 rounded-sm" />
          <div className="fw-skeleton h-10 w-4/5 rounded-sm" />
          <div className="fw-skeleton h-10 w-3/5 rounded-sm" />
          <div className="mt-1 flex w-full flex-col gap-2">
            <div className="fw-skeleton h-4 w-full rounded-sm" />
            <div className="fw-skeleton h-4 w-5/6 rounded-sm" />
          </div>
          <div className="mt-2 flex items-center gap-3">
            <div className="fw-skeleton h-10 w-32 rounded-sm" />
            <div className="fw-skeleton h-10 w-28 rounded-sm" />
          </div>
        </div>
        <div className="fw-skeleton aspect-[4/3] w-full rounded-sm" />
      </div>

      {/* Secondary 3-column band */}
      <div className="border-t border-solid border-border-subtle bg-surface-subtle/60">
        <div className="mx-auto grid w-full max-w-[1160px] grid-cols-3 gap-6 px-8 py-12 mobile:grid-cols-1 mobile:px-4 mobile:py-8">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="flex flex-col gap-3">
              <div className="fw-skeleton aspect-[16/10] w-full rounded-sm" />
              <div className="fw-skeleton h-5 w-2/3 rounded-sm" />
              <div className="fw-skeleton h-3.5 w-full rounded-sm" />
              <div className="fw-skeleton h-3.5 w-4/5 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Full-page neutral skeleton for hosted client previews and shared drafts.
 * Renders no Fastwebs chrome or editor controls.
 */
export function HostedPreviewSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page" aria-busy="true" aria-label="Loading preview">
      <WebsiteCanvasSkeleton className="flex-1" />
    </div>
  );
}

/**
 * Skeleton matching V3WebsiteEditor layout precisely:
 * top bar (with visible Fastwebs logo), left editing sidebar, stage mode/pages/viewport toolbar, and canvas.
 */
export function EditorSkeleton({ label }: { label?: string }) {
  return (
    <div
      className="flex h-screen w-full flex-col bg-surface-page mobile:h-auto mobile:min-h-screen"
      aria-busy="true"
      aria-label={label || "Loading editor"}
    >
      {/* Editor Header */}
      <header className="sticky top-0 z-20 flex min-h-14 w-full flex-none flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-solid border-border-subtle bg-surface-page px-4 py-2 mobile:px-3">
        <div className="flex min-w-0 flex-[1_1_8rem] items-center gap-3">
          <span className="inline-flex flex-none items-center">
            <BrandLogo variant="responsive" tone="auto" size="sm" alt="" />
          </span>
          <span className="h-5 w-px flex-none bg-border-subtle max-[1099px]:hidden" aria-hidden />
          <div className="fw-skeleton h-5 w-24 flex-none rounded-full max-[1099px]:hidden" />
          <span className="h-5 w-px flex-none bg-border-subtle mobile:hidden" aria-hidden />
          <div className="fw-skeleton h-4 w-36 rounded-sm" />
        </div>

        <div className="flex flex-none items-center gap-2 mobile:order-last mobile:w-full mobile:justify-between">
          <div className="fw-skeleton h-4 w-20 rounded-sm" />
          <div className="fw-skeleton h-8 w-8 rounded-md mobile:h-11 mobile:w-11" />
          <div className="fw-skeleton h-8 w-8 rounded-md mobile:h-11 mobile:w-11" />
          <div className="fw-skeleton h-8 w-28 rounded-md mobile:w-11" />
          <div className="fw-skeleton h-8 w-20 rounded-md" />
        </div>
      </header>

      {/* Workspace */}
      <div className="flex min-h-0 w-full flex-1 items-stretch mobile:flex-col">
        {/* Left Sidebar */}
        <aside className="flex h-full w-[340px] flex-none flex-col items-start gap-5 overflow-hidden border-r border-solid border-border-subtle bg-surface-subtle px-6 py-6 mobile:h-auto mobile:w-full mobile:border-b mobile:border-r-0 mobile:px-4">
          <div className="flex w-full items-center justify-between gap-3">
            <div className="fw-skeleton h-4 w-52 rounded-sm" />
            <div className="fw-skeleton h-7 w-7 rounded-md mobile:hidden" />
          </div>
          <div role="separator" aria-hidden className="h-px w-full flex-none bg-border-subtle" />

          <div className="flex w-full flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="fw-skeleton h-3.5 w-24 rounded-sm" />
              <div className="fw-skeleton h-10 w-full rounded-md" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="fw-skeleton h-3.5 w-20 rounded-sm" />
              <div className="fw-skeleton h-20 w-full rounded-md" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="fw-skeleton h-3.5 w-28 rounded-sm" />
              <div className="fw-skeleton h-10 w-full rounded-md" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="fw-skeleton h-3.5 w-16 rounded-sm" />
              <div className="fw-skeleton h-10 w-full rounded-md" />
            </div>
            <div role="separator" aria-hidden className="h-px w-full flex-none bg-border-subtle" />
            <div className="flex flex-col gap-2.5">
              <div className="fw-skeleton h-3.5 w-20 rounded-sm" />
              <div className="fw-skeleton h-9 w-full rounded-md" />
              <div className="fw-skeleton h-9 w-full rounded-md" />
            </div>
          </div>
        </aside>

        {/* Preview Stage */}
        <main className="flex grow shrink-0 basis-0 flex-col items-start gap-3 overflow-hidden bg-surface-muted px-6 py-4 mobile:px-4">
          {/* Stage Toolbar */}
          <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 mobile:flex mobile:flex-wrap mobile:justify-between mobile:gap-y-2">
            <div className="flex items-center gap-2 justify-self-start">
              <div className="fw-skeleton h-8 w-28 rounded-lg" />
              <div className="fw-skeleton h-8 w-8 rounded-md" />
            </div>
            <div className="flex items-center justify-self-center">
              <div className="fw-skeleton h-8 w-36 rounded-md" />
            </div>
            <div className="flex items-center gap-2 justify-self-end">
              <div className="fw-skeleton h-8 w-28 rounded-lg" />
              <div className="fw-skeleton h-8 w-8 rounded-md" />
            </div>
          </div>

          {/* Website Canvas */}
          <div className="w-full flex-1 overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page shadow-md">
            <WebsiteCanvasSkeleton />
          </div>
        </main>
      </div>
    </div>
  );
}

/**
 * Skeleton rows matching DashboardPage's SiteRow cards so stable header and title stay visible without layout shift.
 */
export function DashboardListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex w-full flex-col gap-4" aria-busy="true" aria-label="Loading your websites">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex w-full flex-col items-start rounded-lg border border-solid border-border-subtle bg-surface-page px-6 py-6"
        >
          <div className="flex w-full flex-col items-start">
            <div className="flex w-full items-center gap-4 mobile:flex-col mobile:items-stretch mobile:gap-3">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                <div className="flex w-full min-w-0 items-center gap-2.5">
                  <div className="fw-skeleton h-6 w-48 max-w-[60%] rounded-sm" />
                  <div className="fw-skeleton h-5 w-16 rounded-md" />
                </div>
                <div className="flex w-full min-w-0 items-center gap-3">
                  <div className="fw-skeleton h-4 w-24 rounded-sm" />
                  <span className="h-4 w-px flex-none bg-border-subtle" aria-hidden />
                  <div className="fw-skeleton h-4 w-28 rounded-sm" />
                </div>
              </div>
              <div className="flex flex-none items-center gap-2 mobile:w-full mobile:justify-end">
                <div className="fw-skeleton h-9 w-20 rounded-md" />
                <div className="fw-skeleton h-9 w-28 rounded-md" />
                <div className="fw-skeleton h-9 w-16 rounded-md" />
                <div className="fw-skeleton h-9 w-9 rounded-md" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Route-level fallback for /dashboard while the Dashboard chunk loads.
 */
export function DashboardPageSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page" aria-busy="true" aria-label="Loading dashboard">
      <header className="flex w-full flex-col items-center border-b border-solid border-border-subtle bg-surface-page">
        <div className="flex w-full max-w-[1200px] items-center justify-between gap-4 px-6 py-4 mobile:px-4">
          <span className="inline-flex shrink-0 items-center">
            <BrandLogo variant="full" tone="auto" size="md" alt="" />
          </span>
          <div className="flex items-center">
            <div className="fw-skeleton h-11 w-[140px] rounded-lg mobile:h-9 mobile:w-9" />
          </div>
        </div>
      </header>
      <main className="flex w-full flex-col items-center bg-surface-page">
        <div className="flex w-full max-w-[1000px] flex-col items-start gap-8 px-6 pb-12 pt-12 mobile:gap-6 mobile:px-4 mobile:pb-8 mobile:pt-8">
          <div className="flex w-full items-center justify-between gap-4">
            <h1 className="whitespace-nowrap text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
              Your Sites
            </h1>
            <div className="fw-skeleton h-10 w-28 rounded-md" />
          </div>
          <DashboardListSkeleton />
        </div>
      </main>
    </div>
  );
}

/**
 * Toolbar + canvas skeleton for authenticated / platform template & website viewers.
 */
export function ViewerPageSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page" aria-busy="true" aria-label="Loading preview">
      <div className="sticky top-0 z-50 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-solid border-border-subtle bg-surface-page/95 px-6 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.06)] mobile:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex shrink-0 items-center">
            <BrandLogo variant="responsive" tone="auto" size="sm" alt="" />
          </span>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <div className="fw-skeleton h-5 w-24 rounded-full" />
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <div className="fw-skeleton h-4 w-32 rounded-sm" />
        </div>
        <div className="flex items-center gap-2">
          <div className="fw-skeleton h-8 w-28 rounded-md" />
          <div className="fw-skeleton h-8 w-24 rounded-md" />
        </div>
      </div>
      <main className="w-full flex-1 bg-surface-subtle px-4 pb-6 pt-4 mobile:px-2 mobile:pb-4">
        <div className="w-full overflow-hidden rounded-lg bg-surface-page shadow-[0_1px_3px_rgba(0,0,0,0.08)] mobile:rounded-md">
          <WebsiteCanvasSkeleton />
        </div>
      </main>
    </div>
  );
}
