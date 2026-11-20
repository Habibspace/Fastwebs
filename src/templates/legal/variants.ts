// Starter copy for the layouts the Legal starting document does not use, so a layout switched to or added in
// Build Mode arrives with wording that fits a law firm. Keys are "<type>/<variant>".
//
// Layouts built from fields the document already holds (hero centered / full-bleed, cta band, location info-split)
// need nothing here: their text carries over. Statistics, menu and gallery sections have no starter copy on purpose:
// a law firm site starts with no figures to quote, and its owner supplies them with evidence.

export const LEGAL_VARIANT_DEFAULTS: Record<string, Record<string, string>> = {
  "hero/split-form": {
    highlight1: "A partner leads every matter",
    highlight2: "Plain-language advice and written summaries",
    highlight3: "Evening appointments available",
    formTitle: "Request a consultation",
    field1Label: "Your name",
    field1Placeholder: "Full name",
    field2Label: "Type of matter",
    field2Placeholder: "For example, a lease or a will",
    field3Label: "Best time to call",
    field3Placeholder: "Weekday mornings",
    submitLabel: "Request a consultation",
  },
  "hero/split-image": { mediaLabel: "Office or architecture photo" },
  "services/three-cards": {
    card1Icon: "building",
    card1Title: "Business & Commercial",
    card1Body: "Formation, contracts and the everyday questions of running an owner-managed company.",
    card2Icon: "home",
    card2Title: "Real Estate",
    card2Body: "Purchases, sales and leases, and the paperwork that sits between a handshake and a closing.",
    card3Icon: "leaf",
    card3Title: "Wills & Estates",
    card3Body: "Wills, trusts and estate administration, written so the people you leave behind can follow them.",
  },
  "services/split-list": {
    item1: "Business & Commercial",
    item2: "Employment",
    item3: "Real Estate",
    item4: "Family Law",
    mediaLabel: "Office photo",
  },
  // Placeholders, not testimonials: no client words can be published without the client's written permission.
  "testimonials/three-column": {
    heading: "Client feedback",
    review1Quote: "Add a client's own words here, with their written permission to publish them.",
    review1Author: "Client name",
    review1Role: "Type of matter",
    review2Quote: "Add a client's own words here, with their written permission to publish them.",
    review2Author: "Client name",
    review2Role: "Type of matter",
    review3Quote: "Add a client's own words here, with their written permission to publish them.",
    review3Author: "Client name",
    review3Role: "Type of matter",
  },
  "testimonials/quote-cards": {
    eyebrow: "Client feedback",
    heading: "In clients' own words",
    review1Quote: "Add a client's own words here, with their written permission to publish them.",
    review1Author: "Client name",
    review1Role: "Type of matter",
    review2Quote: "Add a client's own words here, with their written permission to publish them.",
    review2Author: "Client name",
    review2Role: "Type of matter",
    review3Quote: "Add a client's own words here, with their written permission to publish them.",
    review3Author: "Client name",
    review3Role: "Type of matter",
  },
  "testimonials/single": {
    quote: "Add a client's own words here, with their written permission to publish them.",
    authorName: "Client name",
    authorRole: "Type of matter",
  },
  "cta/split": {
    fieldLabel: "Your email address",
    placeholder: "you@example.com",
    buttonLabel: "Request a callback",
  },
};
