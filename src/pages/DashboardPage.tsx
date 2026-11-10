import React from "react";
import { Link } from "react-router-dom";
import { Platform_Dashboard } from "@/ui";

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Top Banner Navigation */}
      <div className="flex w-full items-center justify-between border-b border-solid border-border-subtle bg-surface-page px-6 py-2">
        <Link
          to="/"
          className="text-web-small font-web-small text-text-secondary hover:text-text-primary transition-colors flex items-center gap-1.5"
        >
          ← Return to Fastwebs Landing Page
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/editor"
            className="text-web-small font-web-small text-brand-600 hover:underline"
          >
            Open Editor →
          </Link>
        </div>
      </div>

      <Platform_Dashboard className="flex-1" />
    </div>
  );
}

