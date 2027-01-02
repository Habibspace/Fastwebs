import { Component, lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import {
  DashboardPageSkeleton,
  EditorSkeleton,
  HostedPreviewSkeleton,
  LandingPageSkeleton,
  ViewerPageSkeleton,
} from "./components/LoadingSkeletons";
import { AuthProvider } from "./auth/AuthProvider";
import { RedirectIfAuthenticated, RequireAuth } from "./auth/RouteGuards";
import { PlatformThemeProvider } from "./theme/PlatformThemeProvider";
import { VisitorMomentum } from "./site/VisitorMomentum";

function lazyWithRetry<T extends ComponentType<Record<string, never>>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return await factory();
    }
  });
}

const FastwebsLandingPage = lazyWithRetry(() => import("./LandingPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const EditorPage = lazy(() => import("./pages/EditorPage"));
const EditorEntryPage = lazy(() =>
  import("./pages/WebsiteEntryPages").then((m) => ({ default: m.EditorEntryPage })),
);
const NewWebsitePage = lazy(() =>
  import("./pages/WebsiteEntryPages").then((m) => ({ default: m.NewWebsitePage })),
);
const TemplateViewerPage = lazy(() => import("./pages/TemplateViewerPage"));
const FeaturesPage = lazy(() => import("./pages/site/FeaturesPage"));
const TemplatesPage = lazy(() => import("./pages/site/TemplatesPage"));
const PrivacyPage = lazy(() => import("./pages/site/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/site/TermsPage"));
const SiteFramePage = lazy(() => import("./site/preview/SiteFramePage"));
const PublicPreviewPage = lazy(() => import("./pages/PublicPreviewPage"));
const HostedPreviewPage = lazy(() => import("./pages/HostedPreviewPage"));
const DraftPreviewPage = lazy(() => import("./pages/DraftPreviewPage"));
const WebsitePreviewPage = lazy(() => import("./pages/WebsitePreviewPage"));
const PublishDemoPage = lazy(() => import("./pages/PublishDemoPage"));
const SignInPage = lazy(() => import("./pages/SignInPage"));
const AuthCallbackPage = lazy(() => import("./pages/AuthCallbackPage"));

const V3FramePage = lazy(() => import("./site/preview/V3FramePage"));

const ENABLE_DEV_WORKBENCHES = import.meta.env.DEV;

const V3DevPreviewPage = ENABLE_DEV_WORKBENCHES
  ? lazy(() => import("./site/v3/preview/V3DevPreviewPage"))
  : null;
const V3DevPreviewFrame = ENABLE_DEV_WORKBENCHES
  ? lazy(() => import("./site/v3/preview/V3DevPreviewFrame"))
  : null;
const SectionStudioPage = ENABLE_DEV_WORKBENCHES
  ? lazy(() => import("./site/v3/studio/SectionStudioPage"))
  : null;
const V3EditorPreviewPage = ENABLE_DEV_WORKBENCHES
  ? lazy(() => import("./pages/V3EditorPreviewPage"))
  : null;

class V3PreviewBoundary extends Component<
  { children: ReactNode; label: string },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#141413] px-6 text-center text-sm text-[#eceae4]">
          <p className="font-medium">Unable to load {this.props.label}</p>
          <p className="max-w-md text-xs text-white/60">{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="border border-white/25 px-3 py-1.5 text-xs text-white hover:border-white/50"
          >
            Reload preview
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const v3LoadingFallback = (label: string) => (
  <div className="flex min-h-screen items-center justify-center bg-[#141413] text-xs tracking-wide text-white/70">
    Loading {label}...
  </div>
);

const pageFallback = <div className="min-h-screen w-full bg-surface-page" aria-busy="true" />;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PlatformThemeProvider>
        <Routes>
          {/* Main Platform Pages */}
          <Route
            path="/"
            element={
              <Suspense fallback={<LandingPageSkeleton />}>
                <VisitorMomentum><FastwebsLandingPage /></VisitorMomentum>
              </Suspense>
            }
          />
          {ENABLE_DEV_WORKBENCHES && V3DevPreviewPage ? (
            <Route
              path="/__v3-preview"
              element={
                <V3PreviewBoundary label="V3 Renderer Preview">
                  <Suspense fallback={v3LoadingFallback("Alder Architecture preview")}>
                    <V3DevPreviewPage />
                  </Suspense>
                </V3PreviewBoundary>
              }
            />
          ) : null}
          {ENABLE_DEV_WORKBENCHES && V3DevPreviewFrame ? (
            <Route
              path="/__v3-preview/frame"
              element={
                <V3PreviewBoundary label="V3 Preview Frame">
                  <Suspense fallback={v3LoadingFallback("Alder Architecture frame")}>
                    <V3DevPreviewFrame />
                  </Suspense>
                </V3PreviewBoundary>
              }
            />
          ) : null}
          {ENABLE_DEV_WORKBENCHES && SectionStudioPage ? (
            <Route
              path="/__section-studio"
              element={
                <V3PreviewBoundary label="Section Studio">
                  <Suspense fallback={v3LoadingFallback("Section Studio")}>
                    <SectionStudioPage />
                  </Suspense>
                </V3PreviewBoundary>
              }
            />
          ) : null}
          {ENABLE_DEV_WORKBENCHES && V3EditorPreviewPage ? (
            <Route
              path="/__v3-editor"
              element={
                <V3PreviewBoundary label="V3 Website Editor">
                  <Suspense fallback={v3LoadingFallback("V3 Website Editor")}>
                    <V3EditorPreviewPage />
                  </Suspense>
                </V3PreviewBoundary>
              }
            />
          ) : null}

          {/* Protected Workspace Routes */}
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <Suspense fallback={<DashboardPageSkeleton />}>
                  <DashboardPage />
                </Suspense>
              </RequireAuth>
            }
          />
          {/* Editor: canonical route per saved website. /editor is a compatibility entry point. */}
          <Route
            path="/editor"
            element={
              <RequireAuth>
                <Suspense fallback={<EditorSkeleton />}>
                  <EditorEntryPage />
                </Suspense>
              </RequireAuth>
            }
          />
          <Route
            path="/editor/:websiteId"
            element={
              <RequireAuth>
                <Suspense fallback={<EditorSkeleton />}>
                  <EditorPage />
                </Suspense>
              </RequireAuth>
            }
          />
          {/* Demo publish page: checks the saved website. Publishing itself is not connected yet. */}
          <Route
            path="/editor/:websiteId/publish"
            element={
              <RequireAuth>
                <Suspense fallback={pageFallback}>
                  <PublishDemoPage />
                </Suspense>
              </RequireAuth>
            }
          />
          {/* Creates a new, independent website from a template, then opens it */}
          <Route
            path="/websites/new"
            element={
              <RequireAuth>
                <Suspense fallback={<EditorSkeleton />}>
                  <NewWebsitePage />
                </Suspense>
              </RequireAuth>
            }
          />
          {/* The freelancer's saved website, read-only, from this browser's storage (the dashboard's Preview). */}
          <Route
            path="/websites/:websiteId/preview"
            element={
              <RequireAuth>
                <Suspense fallback={<ViewerPageSkeleton />}>
                  <VisitorMomentum><WebsitePreviewPage /></VisitorMomentum>
                </Suspense>
              </RequireAuth>
            }
          />

          {/* Public Preview & Marketing Routes */}
          <Route
            path="/v3-frame"
            element={
              <Suspense fallback={null}>
                <V3FramePage />
              </Suspense>
            }
          />
          {/* A published template site on its own, embedded by the dedicated TemplateViewerPage */}
          <Route
            path="/site-frame/:templateId"
            element={
              <Suspense fallback={null}>
                <VisitorMomentum><SiteFramePage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/site-frame/:templateId/:page"
            element={
              <Suspense fallback={null}>
                <VisitorMomentum><SiteFramePage /></VisitorMomentum>
              </Suspense>
            }
          />
          {/* Hosted client preview snapshot: /<slug>/preview?k=<token> (and /preview?k=<token> in subdomain mode) */}
          <Route
            path="/:brandSlug/preview"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><HostedPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/preview"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><HostedPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          {/* A website concept shared with a client: no account, built from the address alone */}
          <Route
            path="/preview/:templateId"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><PublicPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/preview/:templateId/:page"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><PublicPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          {/* Shared concept address: /<brand>/preview/<template>. The brand segment is for reading; the name itself is in ?name= */}
          <Route
            path="/:brandSlug/preview/:templateId"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><PublicPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/:brandSlug/preview/:templateId/:page"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><PublicPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          {/* A draft snapshot shared by a freelancer: the whole website is in the address after "#". No account, no storage. */}
          <Route
            path="/draft"
            element={
              <Suspense fallback={<HostedPreviewSkeleton />}>
                <VisitorMomentum><DraftPreviewPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/features"
            element={
              <Suspense fallback={pageFallback}>
                <VisitorMomentum><FeaturesPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/templates"
            element={
              <Suspense fallback={pageFallback}>
                <VisitorMomentum><TemplatesPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/privacy"
            element={
              <Suspense fallback={pageFallback}>
                <VisitorMomentum><PrivacyPage /></VisitorMomentum>
              </Suspense>
            }
          />
          <Route
            path="/terms"
            element={
              <Suspense fallback={pageFallback}>
                <VisitorMomentum><TermsPage /></VisitorMomentum>
              </Suspense>
            }
          />

          {/* Authentication Routes */}
          <Route
            path="/signin"
            element={
              <RedirectIfAuthenticated>
                <Suspense fallback={pageFallback}>
                  <SignInPage />
                </Suspense>
              </RedirectIfAuthenticated>
            }
          />
          <Route path="/signup" element={<Navigate to="/signin?mode=signup" replace />} />
          <Route path="/forgot-password" element={<Navigate to="/signin?mode=forgot" replace />} />
          <Route
            path="/auth/callback"
            element={
              <Suspense fallback={pageFallback}>
                <AuthCallbackPage />
              </Suspense>
            }
          />

          {/* Industry Templates */}
          <Route
            path="/templates/smithdental"
            element={
              <Suspense fallback={<ViewerPageSkeleton />}>
                <TemplateViewerPage templateId="smithdental" />
              </Suspense>
            }
          />

          {/* Dynamic Template Catch-All for Upcoming Subframe Templates */}
          <Route
            path="/templates/:templateId"
            element={
              <Suspense fallback={<ViewerPageSkeleton />}>
                <TemplateViewerPage />
              </Suspense>
            }
          />
          <Route
            path="/templates/:templateId/:page"
            element={
              <Suspense fallback={<ViewerPageSkeleton />}>
                <TemplateViewerPage />
              </Suspense>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </PlatformThemeProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
