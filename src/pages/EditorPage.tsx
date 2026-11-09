import React from "react";
import { Link } from "react-router-dom";
import { Platform_Editor } from "@/ui";

export default function EditorPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Top Banner Navigation */}
      <div className="flex w-full items-center justify-between border-b border-solid border-border-subtle bg-surface-page px-6 py-2">
        <Link
          to="/dashboard"
          className="text-web-small font-web-small text-text-secondary hover:text-text-primary transition-colors flex items-center gap-1.5"
        >
          ← Back to Dashboard
        </Link>
        <Link
          to="/"
          className="text-web-small font-web-small text-text-muted hover:text-text-secondary transition-colors"
        >
          Fastwebs Home
        </Link>
      </div>

      <Platform_Editor className="flex-1" />
    </div>
  );
}
