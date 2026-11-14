// MAIN WEBSITE chrome (Fastwebs marketing site): header, footer, shared routes.
// Boundary: nothing under src/pages/site or src/site-pages may import from
// src/templates or client-site rendering code. Client templates are a separate system.

import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Footer_Simple } from "@/ui/components/Footer_Simple";
import { Header_Simple } from "@/ui/components/Header_Simple";
import { Primitives_Button } from "@/ui/components/Primitives_Button";

const navLink = (to: string, label: string) => (
  <Link to={to} className="transition-colors hover:text-text-primary">
    {label}
  </Link>
);

export function SiteLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const logo = (
    <Link to="/" className="text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80">
      Fastwebs
    </Link>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      <Header_Simple
        logo={logo}
        link1={navLink("/features", "Features")}
        link2={navLink("/templates", "Templates")}
        action={
          <Primitives_Button size="medium" onClick={() => navigate("/dashboard")}>
            Get Started
          </Primitives_Button>
        }
      />
      <main className="flex w-full flex-1 flex-col items-center">{children}</main>
      <Footer_Simple
        logo={logo}
        link1={navLink("/features", "Features")}
        link2={navLink("/templates", "Templates")}
        link3={navLink("/privacy", "Privacy")}
        link4={navLink("/terms", "Terms")}
        copyright="© 2026 Fastwebs. All rights reserved."
      />
    </div>
  );
}
