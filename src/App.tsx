import { Component, lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import FastwebsLandingPage from "./LandingPage";
import DashboardPage from "./pages/DashboardPage";
import EditorPage from "./pages/EditorPage";
import { EditorEntryPage, NewWebsitePage } from "./pages/WebsiteEntryPages";
import TemplateViewerPage from "./pages/TemplateViewerPage";
import FeaturesPage from "./pages/site/FeaturesPage";
import TemplatesPage from "./pages/site/TemplatesPage";
import PrivacyPage from "./pages/site/PrivacyPage";
import TermsPage from "./pages/site/TermsPage";
import SiteFramePage from "./site/preview/SiteFramePage";
import PublicPreviewPage from "./pages/PublicPreviewPage";
import HostedPreviewPage from "./pages/HostedPreviewPage";
import DraftPreviewPage from "./pages/DraftPreviewPage";
import WebsitePreviewPage from "./pages/WebsitePreviewPage";
import PublishDemoPage from "./pages/PublishDemoPage";
import SignInPage from "./pages/SignInPage";
import AuthCallbackPage from "./pages/AuthCallbackPage";
import { AuthProvider } from "./auth/AuthProvider";
import { RedirectIfAuthenticated, RequireAuth } from "./auth/RouteGuards";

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

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Main Platform Pages */}
          <Route path="/" element={<FastwebsLandingPage />} />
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
                <DashboardPage />
              </RequireAuth>
            }
          />
          {/* Editor: canonical route per saved website. /editor is a compatibility entry point. */}
          <Route
            path="/editor"
            element={
              <RequireAuth>
                <EditorEntryPage />
              </RequireAuth>
            }
          />
          <Route
            path="/editor/:websiteId"
            element={
              <RequireAuth>
                <EditorPage />
              </RequireAuth>
            }
          />
          {/* Demo publish page: checks the saved website. Publishing itself is not connected yet. */}
          <Route
            path="/editor/:websiteId/publish"
            element={
              <RequireAuth>
                <PublishDemoPage />
              </RequireAuth>
            }
          />
          {/* Creates a new, independent website from a template, then opens it */}
          <Route
            path="/websites/new"
            element={
              <RequireAuth>
                <NewWebsitePage />
              </RequireAuth>
            }
          />
          {/* The freelancer's saved website, read-only, from this browser's storage (the dashboard's Preview). */}
          <Route
            path="/websites/:websiteId/preview"
            element={
              <RequireAuth>
                <WebsitePreviewPage />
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
          {/* A published template site on its own, embedded by the viewer and template cards */}
          <Route path="/site-frame/:templateId" element={<SiteFramePage />} />
          <Route path="/site-frame/:templateId/:page" element={<SiteFramePage />} />
          {/* Hosted client preview snapshot: /<slug>/preview?k=<token> (and /preview?k=<token> in subdomain mode) */}
          <Route path="/:brandSlug/preview" element={<HostedPreviewPage />} />
          <Route path="/preview" element={<HostedPreviewPage />} />
          {/* A website concept shared with a client: no account, built from the address alone */}
          <Route path="/preview/:templateId" element={<PublicPreviewPage />} />
          <Route path="/preview/:templateId/:page" element={<PublicPreviewPage />} />
          {/* Shared concept address: /<brand>/preview/<template>. The brand segment is for reading; the name itself is in ?name= */}
          <Route path="/:brandSlug/preview/:templateId" element={<PublicPreviewPage />} />
          <Route path="/:brandSlug/preview/:templateId/:page" element={<PublicPreviewPage />} />
          {/* A draft snapshot shared by a freelancer: the whole website is in the address after "#". No account, no storage. */}
          <Route path="/draft" element={<DraftPreviewPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Authentication Routes */}
          <Route
            path="/signin"
            element={
              <RedirectIfAuthenticated>
                <SignInPage />
              </RedirectIfAuthenticated>
            }
          />
          <Route path="/signup" element={<Navigate to="/signin?mode=signup" replace />} />
          <Route path="/forgot-password" element={<Navigate to="/signin?mode=forgot" replace />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          {/* Industry Templates */}
          <Route
            path="/templates/smithdental"
            element={<TemplateViewerPage templateId="smithdental" />}
          />

          {/* Dynamic Template Catch-All for Upcoming Subframe Templates */}
          <Route path="/templates/:templateId" element={<TemplateViewerPage />} />
          <Route path="/templates/:templateId/:page" element={<TemplateViewerPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
