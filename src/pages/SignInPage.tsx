// Sign-in as a demo. Accounts are not built yet, so the form is shown with its fields and buttons disabled: nothing is
// checked, sent or stored. Visitors can keep using the app without an account, as the dashboard already allows.

import { Link } from "react-router-dom";
import { Primitives_Button, Primitives_FormField } from "@/ui";
import { SiteLayout } from "@/pages/site/SiteLayout";

export default function SignInPage() {
  return (
    <SiteLayout>
      <section className="flex w-full max-w-[440px] flex-col items-stretch gap-8 px-6 py-20 mobile:py-12">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-3">
            <h1 className="text-web-heading-2 font-web-heading-2 text-text-primary">Sign in</h1>
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-web-small font-web-small text-text-secondary">Demo</span>
          </div>
          <p className="text-web-body font-web-body text-text-secondary">Sign in to manage your websites and drafts.</p>
        </div>

        <div role="note" className="rounded-lg border border-solid border-border-subtle bg-surface-subtle px-5 py-4">
          <span className="text-web-small font-web-small text-text-secondary">
            Accounts are not connected yet. This page shows the sign-in step. Nothing is checked, sent or stored from here.
          </span>
        </div>

        <form className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()}>
          <Primitives_FormField label="Email" helpText="">
            <Primitives_FormField.Input type="email" placeholder="you@example.com" disabled />
          </Primitives_FormField>
          <Primitives_FormField label="Password" helpText="">
            <Primitives_FormField.Input type="password" placeholder="Password" disabled />
          </Primitives_FormField>
          <Primitives_Button variant="primary" size="large" type="submit" disabled className="w-full">
            Sign in
          </Primitives_Button>
          <span className="text-center text-web-small font-web-small text-text-muted">Password reset will be available with accounts.</span>
        </form>

        <div className="flex flex-col items-center gap-4 border-t border-solid border-border-subtle pt-8">
          <span className="text-web-small font-web-small text-text-secondary">New here? Creating an account will be available once accounts are connected.</span>
          <Primitives_Button variant="outline" size="medium" disabled>
            Create account
          </Primitives_Button>
          <Link to="/dashboard" className="text-web-small font-web-small text-text-link underline-offset-2 hover:underline">
            Continue without an account
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
