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
import SitePreviewPage from "./site/preview/SitePreviewPage";
import SiteFramePage from "./site/preview/SiteFramePage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main Platform Pages */}
        <Route path="/" element={<FastwebsLandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        {/* Editor: canonical route per saved website. /editor is a compatibility entry point. */}
        <Route path="/editor" element={<EditorEntryPage />} />
        <Route path="/editor/:websiteId" element={<EditorPage />} />
        {/* Creates a new, independent website from a template, then opens it */}
        <Route path="/websites/new" element={<NewWebsitePage />} />
        {/* Editor preview frame: renders the site at published desktop width */}
        <Route path="/site-preview" element={<SitePreviewPage />} />
        {/* A published template site on its own, embedded by the viewer and template cards */}
        <Route path="/site-frame/:templateId" element={<SiteFramePage />} />
        <Route path="/site-frame/:templateId/:page" element={<SiteFramePage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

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
  );
}
