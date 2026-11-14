import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import FastwebsLandingPage from "./LandingPage";
import DashboardPage from "./pages/DashboardPage";
import EditorPage from "./pages/EditorPage";
import TemplateViewerPage from "./pages/TemplateViewerPage";
import FeaturesPage from "./pages/site/FeaturesPage";
import TemplatesPage from "./pages/site/TemplatesPage";
import PrivacyPage from "./pages/site/PrivacyPage";
import TermsPage from "./pages/site/TermsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main Platform Pages */}
        <Route path="/" element={<FastwebsLandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/editor" element={<EditorPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        {/* Industry Templates */}
        <Route
          path="/templates/carepulse"
          element={<TemplateViewerPage templateId="carepulse" />}
        />
        <Route
          path="/templates/apex"
          element={<TemplateViewerPage templateId="apex" />}
        />
        <Route
          path="/templates/buildcraft"
          element={<TemplateViewerPage templateId="buildcraft" />}
        />

        <Route
          path="/templates/smithdental"
          element={<TemplateViewerPage templateId="smithdental" />}
        />


        {/* Dynamic Template Catch-All for Upcoming Subframe Templates */}
        <Route path="/templates/:templateId" element={<TemplateViewerPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
