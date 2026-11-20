// Sign-in placeholder. Real authentication is added later; this page only holds the route the header points to.
import React from "react";
import { SiteLayout } from "@/pages/site/SiteLayout";

export default function SignInPage() {
  return (
    <SiteLayout>
      <section className="flex w-full max-w-[480px] flex-col items-center gap-4 px-6 py-24 text-center mobile:py-16">
        <h1 className="text-web-heading-2 font-web-heading-2 text-text-primary">Sign in</h1>
        <p className="text-web-body font-web-body text-text-secondary">
          Sign-in isn't set up yet. You can keep building your website without an account.
        </p>
      </section>
    </SiteLayout>
  );
}
