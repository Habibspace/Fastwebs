// Starter copy for the layouts this template does not start with. When someone switches a section to
// one of these layouts, or adds one, fields that have no text to carry over are filled from here, so a
// new layout arrives usable instead of blank. Keys are "<section type>/<variant id>".

export const SMITH_DENTAL_VARIANT_DEFAULTS: Record<string, Record<string, string>> = {
  "hero/split-form": {
    highlight1: "Same-week appointments",
    highlight2: "Transparent pricing",
    highlight3: "Gentle, family-friendly care",
    formTitle: "Request an appointment",
    field1Label: "Your name",
    field1Placeholder: "Full name",
    field2Label: "Phone",
    field2Placeholder: "{{phone}}",
    field3Label: "Email",
    field3Placeholder: "you@example.com",
    submitLabel: "Request appointment",
  },
  "hero/split-image": { mediaLabel: "Clinic photo" },
  "hero/split-photo": { photoAlt: "Inside the {{name}} clinic" },
  "services/three-cards": { card1Icon: "stethoscope", card2Icon: "microscope", card3Icon: "baby" },
  "services/split-list": { item1: "Cleaning", item2: "Whitening", item3: "Implants", item4: "Emergency visits", mediaLabel: "Clinic photo" },
  "about/split-details": { photoAlt: "A dentist reviewing X-rays" },
  "testimonials/single": {
    quote: "Dr. Chen made my daughter feel completely at ease. We have never left without a smile.",
    authorName: "Amanda R.",
    authorRole: "Verified patient",
  },
  "cta/split": {
    fieldLabel: "Your phone number",
    placeholder: "{{phone}}",
    buttonLabel: "Call me back",
  },
  "location/info-split": { photoAlt: "The {{name}} entrance" },
  "footer/multi-column": {
    description: "Comfortable, modern dental care for every age.",
    group1Title: "Practice",
    group1Link1: "Services",
    group1Link2: "Team",
    group1Link3: "Patient stories",
    group1Link4: "Visit us",
    group2Title: "Patients",
    group2Link1: "Book appointment",
    group2Link2: "New patients",
    group2Link3: "Pricing",
    group2Link4: "Accessibility",
    contactTitle: "Contact",
    newsletterLabel: "Get dental care tips",
    newsletterPlaceholder: "you@example.com",
    newsletterButton: "Subscribe",
    legalLink1: "Privacy",
    legalLink2: "Terms",
  },
};
