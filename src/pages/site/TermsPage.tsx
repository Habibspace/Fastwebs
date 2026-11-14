import React from "react";
import { LegalPage } from "./LegalPage";

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      sections={[
        {
          heading: "Using Fastwebs",
          body: [
            "Fastwebs lets freelancers create and edit websites for their clients from our templates. By using it, you agree to these terms.",
          ],
        },
        {
          heading: "Your content",
          body: [
            "You own the content you add to your websites. You are responsible for making sure you have the rights to use it, including images and client details.",
          ],
        },
        {
          heading: "Templates",
          body: [
            "Templates are provided as starting points. You are responsible for reviewing and adapting any site before you share it with a client.",
          ],
        },
        {
          heading: "Changes",
          body: [
            "We may update these terms and the service. We will post changes on this page.",
          ],
        },
      ]}
    />
  );
}
