// MAIN WEBSITE chrome (Fastwebs marketing site): header, footer, shared routes.
// Boundary: nothing under src/pages/site or src/site-pages may import from
// src/templates or client-site rendering code. Client templates are a separate system.

import React from "react";
import { SiteFooter, SiteHeader } from "./SiteChrome";

export function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      <SiteHeader />
      <main className="flex w-full flex-1 flex-col items-center">{children}</main>
      <SiteFooter />
    </div>
  );
}
