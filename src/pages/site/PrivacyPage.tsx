import React from "react";
import { LegalPage } from "./LegalPage";

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      sections={[
        {
          heading: "What we collect",
          body: [
            "Account details you give us, such as your name and email address.",
            "The business details you enter in the editor, such as business name, headlines, services, contact phone and email.",
          ],
        },
        {
          heading: "Where your drafts are stored",
          body: [
            "Website drafts autosave in the browser you use. They are not uploaded to our servers yet, so clearing browser data removes them.",
          ],
        },
        {
          heading: "How we use information",
          body: [
            "We use your information to run the editor, keep your work, and improve Fastwebs. We do not sell personal information.",
          ],
        },
        {
          heading: "Your choices",
          body: [
            "You can edit or reset your website at any time. To ask for your data to be deleted, contact us.",
          ],
        },
      ]}
    />
  );
}
