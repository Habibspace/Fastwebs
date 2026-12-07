// Self-contained historical V2 SiteDocument fixtures for migration, recovery, and snapshot compatibility tests.
// Keeps test fixtures decoupled from any retired V2 engine or template code.

const fs = require("node:fs");
const path = require("node:path");

const SMITH_DENTAL_V2 = JSON.parse(
  fs.readFileSync(path.join(__dirname, "smithdental-template.json"), "utf8"),
);

const FORMA_IMAGES = {
  house: "https://res.cloudinary.com/subframe/image/upload/v1795193129/uploads/50721/iptf4aqyrqsel01s3r0p.jpg",
  casaSol: "https://res.cloudinary.com/subframe/image/upload/v1795193129/uploads/50721/mnjgtnq2p1p2n5uk58sl.jpg",
  villaRoble: "https://res.cloudinary.com/subframe/image/upload/v1795193129/uploads/50721/wnnunmtk8qouvhwjuhgk.jpg",
  casaBlanca: "https://res.cloudinary.com/subframe/image/upload/v1795193129/uploads/50721/sewyfe9btdeogrzplop1.jpg",
};

const RESTAURANT_V2 = {
  schemaVersion: 2,
  websiteId: "site_fixture",
  templateId: "restaurant",
  theme: "light",
  brand: { name: "Marigold & Oak", phone: "+1 (555) 014-7720", email: "hello@marigoldoak.example" },
  sections: [
    {
      id: "header",
      type: "header",
      variant: "simple",
      props: { link1: "Menu", link2: "Our story", link3: "Gallery", link4: "Visit", ctaLabel: "Reserve a table" },
      buttons: { cta: { link: { type: "section", value: "reserve" } } },
    },
    {
      id: "hero",
      type: "hero",
      variant: "full-bleed",
      props: {
        eyebrow: "Wood-fired · Seasonal · Riverside",
        heading: "Cooked over oak, shared at long tables",
        description:
          "A neighbourhood kitchen cooking everything over open oak fire. The menu changes with the farms, the room is candlelit, and there is always room for one more.",
        primaryLabel: "View the menu",
        secondaryLabel: "Reserve a table",
        imageUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1800&q=80",
        photoAlt: "Wood-fired vegetables and grilled meat on a dark wooden table",
      },
      buttons: {
        primary: { link: { type: "section", value: "menu" } },
        secondary: { link: { type: "section", value: "reserve" } },
      },
    },
    {
      id: "story",
      type: "about",
      variant: "split-details",
      props: {
        eyebrow: "Our story",
        heading: "A small kitchen with a long memory",
        item1Title: "Cooked over oak",
        item1Body: "Every dish touches the wood fire at least once, from the bread to the last ember-roasted pear.",
        item2Title: "Grown close by",
        item2Body: "Most vegetables come from three farms within an hour, and the menu changes with what they bring in.",
        item3Title: "A short menu, reworked weekly",
        item3Body: "We cook a small menu and change it often, so regulars rarely order the same thing twice.",
        imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
        photoAlt: "Warm dining room with long wooden tables and hanging lights",
      },
    },
    {
      id: "menu",
      type: "menu",
      variant: "categories",
      props: {
        eyebrow: "The menu",
        heading: "Small plates, big fire",
        intro: "Sharing is the default, and dishes arrive as they are ready. Tell us about allergies when you book.",
        cat1Title: "Small plates",
        cat1Item1Name: "Charred leeks",
        cat1Item1Desc: "Hazelnut romesco, aged sherry vinegar",
        cat1Item1Price: "$9",
        cat1Item2Name: "Oak-roasted beets",
        cat1Item2Desc: "Whipped goat curd, citrus, dill",
        cat1Item2Price: "$10",
        cat1Item3Name: "Smoked trout toast",
        cat1Item3Desc: "Crème fraîche, pickled shallot",
        cat1Item3Price: "$12",
        cat1Item4Name: "Fire-blistered bread",
        cat1Item4Desc: "Cultured butter, sea salt, rosemary",
        cat1Item4Price: "$6",
        cat2Title: "From the oak",
        cat2Item1Name: "Hispi cabbage",
        cat2Item1Desc: "Smoked butter, toasted seeds",
        cat2Item1Price: "$16",
        cat2Item2Name: "Lamb shoulder",
        cat2Item2Desc: "Mint, yoghurt, charred onion",
        cat2Item2Price: "$32",
        cat2Item3Name: "Whole roast chicken",
        cat2Item3Desc: "Herb salsa, grilled lemon, flatbread",
        cat2Item3Price: "$28",
        cat2Item4Name: "Dry-aged ribeye",
        cat2Item4Desc: "Bone marrow, salsa verde, for two",
        cat2Item4Price: "$68",
        cat3Title: "Sweet",
        cat3Item1Name: "Honey cake",
        cat3Item1Desc: "Brown butter, crème fraîche",
        cat3Item1Price: "$9",
        cat3Item2Name: "Ember-roasted pear",
        cat3Item2Desc: "Oat crumble, vanilla cream",
        cat3Item2Price: "$8",
        cat3Item3Name: "Dark chocolate",
        cat3Item3Desc: "Sea salt, olive oil, hazelnut",
        cat3Item3Price: "$9",
        cat3Item4Name: "Affogato",
        cat3Item4Desc: "Espresso over vanilla gelato",
        cat3Item4Price: "$6",
      },
    },
    {
      id: "services",
      type: "services",
      variant: "three-cards",
      props: {
        heading: "Signature dishes",
        card1Icon: "flame",
        card1Title: "Wood-fired lamb",
        card1Body: "Shoulder cooked for six hours over oak, served with mint and yoghurt.",
        card2Icon: "leaf",
        card2Title: "Garden vegetables",
        card2Body: "Whatever came in that morning, blistered over the fire and finished with herbs.",
        card3Icon: "wine",
        card3Title: "Wine by the glass",
        card3Body: "Twelve bottles chosen by the team, with a card that changes with the menu.",
      },
    },
    {
      id: "gallery",
      type: "gallery",
      variant: "mosaic",
      props: {
        eyebrow: "Gallery",
        heading: "From the pass and the dining room",
        image1Src: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1400&q=80",
        image1Alt: "A bowl of charred vegetables with fresh herbs",
        image2Src: "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=1000&q=80",
        image2Alt: "Steak and fries on a white plate",
        image3Src: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
        image3Alt: "Dining room with pendant lights and wooden chairs",
        image4Src: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=80",
        image4Alt: "Terrace tables overlooking the water",
      },
    },
    {
      id: "team",
      type: "team",
      variant: "three-cards",
      props: {
        eyebrow: "The people",
        heading: "Meet the kitchen",
        member1Image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
        member1Name: "Tomas Reyes",
        member1Role: "Head chef",
        member1Bio: "Ten years on wood fires in Lisbon and Chicago. Writes the menu by hand every week.",
        member2Image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80",
        member2Name: "Ada Okafor",
        member2Role: "Pastry chef",
        member2Bio: "Trained in London. The honey cake is hers, and it stays on the menu.",
        member3Image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
        member3Name: "Ben Lowry",
        member3Role: "Front of house and wine",
        member3Bio: "Pours, pairs and remembers your birthday. Ask him which bottle goes with the lamb.",
      },
    },
    {
      id: "testimonials",
      type: "testimonials",
      variant: "quote-cards",
      props: {
        eyebrow: "Guest notes",
        heading: "Regulars, in their own words",
        review1Quote: "The lamb alone is worth the trip. The team remembered our table from last year.",
        review1Author: "Maya P.",
        review1Role: "Regular since 2021",
        review2Quote: "Loud, warm, and the honey cake ruined every other dessert for me.",
        review2Author: "Daniel K.",
        review2Role: "Came for a birthday",
        review3Quote: "Booked for a Tuesday and got the best table in the room. Honest, simple food.",
        review3Author: "Lena S.",
        review3Role: "Visited with family",
      },
    },
    {
      id: "reserve",
      type: "cta",
      variant: "centered",
      props: {
        heading: "Book a table for the weekend",
        description:
          "Tables for two to six. We hold them for fifteen minutes past the booking time, and keep a few seats free for walk-ins at the bar.",
        primaryLabel: "Reserve a table",
        secondaryLabel: "Call the restaurant",
      },
      buttons: {
        primary: { link: { type: "url", value: "https://reservations.example/marigold-oak" } },
        secondary: { link: { type: "phone", value: "+1 (555) 014-7720" } },
      },
    },
    {
      id: "visit",
      type: "location",
      variant: "visit-actions",
      props: {
        eyebrow: "Visit us",
        heading: "Find the oak door on Example Lane",
        row1Label: "Address",
        row1Value: "12 Example Lane, Riverside",
        row2Label: "Phone",
        row2Value: "{{phone}}",
        row3Label: "Dinner",
        row3Value: "Tue–Thu 17:30–22:00, Fri–Sat 17:00–23:00",
        row4Label: "Brunch",
        row4Value: "Sun 11:00–15:00",
        directionsLabel: "Get directions",
        callLabel: "Call the restaurant",
        imageUrl: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
        photoAlt: "Wine glasses and plated dishes on a dinner table",
      },
      buttons: {
        directions: { link: { type: "url", value: "https://maps.example/?q=12+Example+Lane+Riverside" } },
        call: { link: { type: "phone", value: "+1 (555) 014-7720" } },
      },
    },
    {
      id: "footer",
      type: "footer",
      variant: "multi-column",
      props: {
        description: "Wood-fired cooking in a small room with long tables. Dinner most nights, brunch on Sundays.",
        group1Title: "Eat",
        group1Link1: "Menu",
        group1Link2: "Reservations",
        group1Link3: "Private dining",
        group1Link4: "Gift cards",
        group2Title: "Visit",
        group2Link1: "Hours",
        group2Link2: "Directions",
        group2Link3: "Parking",
        group2Link4: "Accessibility",
        contactTitle: "Contact",
        newsletterLabel: "Letters from the oven",
        newsletterPlaceholder: "you@example.com",
        newsletterButton: "Subscribe",
        copyright: "© 2026 {{name}}. All rights reserved.",
        legalLink1: "Privacy",
        legalLink2: "Terms",
      },
    },
  ],
};

const legalPhoto = (id, width) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
const legalPortrait = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=faces&w=900&h=680&q=80`;

const LEGAL_V2 = {
  schemaVersion: 2,
  websiteId: "site_fixture",
  templateId: "legal",
  theme: "light",
  brand: { name: "Hale & Mercer", phone: "+1 (555) 014-8830", email: "hello@halemercer.example" },
  sections: [
    {
      id: "header",
      type: "header",
      variant: "simple",
      props: {
        link1: "Practice Areas",
        link2: "Our Approach",
        link3: "Attorneys",
        link4: "Contact",
        ctaLabel: "Book a consultation",
      },
      buttons: { cta: { link: { type: "section", value: "consultation" } } },
    },
    {
      id: "hero",
      type: "hero",
      variant: "split-photo",
      props: {
        eyebrow: "Attorneys at Law",
        heading: "Considered counsel, plainly spoken",
        description:
          "A boutique firm advising individuals, families and owner-run businesses. We take on fewer matters, so every client has a partner's attention and a straight answer.",
        primaryLabel: "Book a consultation",
        secondaryLabel: "Our practice areas",
        imageUrl: legalPhoto("1486406146926-c627a92ad1ab", 1600),
        photoAlt: "Glass office towers rising against a pale sky, seen from street level",
      },
      buttons: {
        primary: { link: { type: "section", value: "consultation" } },
        secondary: { link: { type: "section", value: "practice" } },
      },
    },
    {
      id: "firm",
      type: "about",
      variant: "split-details",
      props: {
        eyebrow: "The firm",
        heading: "A small firm, by design",
        item1Title: "Senior attention",
        item1Body: "Every matter is led by a partner, from the first call to the final signature.",
        item2Title: "Plain language",
        item2Body: "We explain the options, the costs and the risks in words you could repeat to someone else.",
        item3Title: "Lasting relationships",
        item3Body: "We aim to be the firm you call again, for each new chapter of a business or a family.",
        imageUrl: legalPhoto("1505664194779-8beaceb93744", 1400),
        photoAlt: "Dark wooden library shelves lined with books and marble busts",
      },
    },
    {
      id: "practice",
      type: "services",
      variant: "six-cards",
      props: {
        eyebrow: "Practice areas",
        heading: "Where we can help",
        card1Title: "Business & Commercial",
        card1Body: "Formation, contracts and the everyday questions of running an owner-managed company.",
        card2Title: "Employment",
        card2Body: "Agreements, policies and disputes, for employers and for individual employees.",
        card3Title: "Real Estate",
        card3Body: "Purchases, sales and leases, and the paperwork that sits between a handshake and a closing.",
        card4Title: "Family Law",
        card4Body: "Calm, practical guidance through separation, parenting arrangements and financial settlements.",
        card5Title: "Wills & Estates",
        card5Body: "Wills, trusts and estate administration, written so the people you leave behind can follow them.",
        card6Title: "Dispute Resolution",
        card6Body: "Negotiation and mediation first, and formal proceedings when they are the right next step.",
        linkLabel: "",
      },
    },
    {
      id: "approach",
      type: "about",
      variant: "split-details",
      style: { tone: "contrast" },
      props: {
        eyebrow: "Our approach",
        heading: "How we work with you",
        item1Title: "Listen first",
        item1Body: "The first meeting is a conversation, not an intake form. We ask what you want to be true a year from now.",
        item2Title: "Map the options",
        item2Body: "You receive a short written summary of the choices, what each is likely to cost, and what we would do in your position.",
        item3Title: "Keep you informed",
        item3Body: "We tell you what is happening, including when nothing is, so you are never left guessing.",
        imageUrl: legalPhoto("1450101499163-c8848c66ca85", 1400),
        photoAlt: "A hand signing a document on a desk in soft light",
      },
    },
    {
      id: "team",
      type: "team",
      variant: "three-cards",
      props: {
        eyebrow: "Attorneys",
        heading: "The people you will work with",
        member1Image: legalPortrait("1560250097-0b93528c311a"),
        member1Name: "Julian Hale",
        member1Role: "Founding Partner",
        member1Bio: "Leads the firm's business and real estate work. Prefers a short agreement to a long one, and says so.",
        member2Image: legalPortrait("1573497019940-1c28c88b4f3e"),
        member2Name: "Catherine Mercer",
        member2Role: "Founding Partner",
        member2Bio: "Leads the family and estates practice, with a focus on clear, calm advice at difficult moments.",
        member3Image: legalPortrait("1519085360753-af0119f7cbe7"),
        member3Name: "Marcus Ellery",
        member3Role: "Associate",
        member3Bio: "Works across employment and dispute resolution, and writes the plain-language guides clients ask for.",
      },
    },
    {
      id: "consultation",
      type: "cta",
      variant: "centered",
      props: {
        heading: "Start with a conversation",
        description:
          "Book an initial consultation to talk through your situation. We will tell you honestly whether we are the right firm to help, and what working together is likely to involve.",
        primaryLabel: "Book a consultation",
        secondaryLabel: "Call the office",
      },
      buttons: {
        primary: { link: { type: "email", value: "hello@halemercer.example" } },
        secondary: { link: { type: "phone", value: "+1 (555) 014-8830" } },
      },
    },
    {
      id: "contact",
      type: "location",
      variant: "visit-actions",
      props: {
        eyebrow: "Contact",
        heading: "Visit the office",
        row1Label: "Address",
        row1Value: "400 Example Street, Suite 12, Riverside",
        row2Label: "Phone",
        row2Value: "{{phone}}",
        row3Label: "Email",
        row3Value: "{{email}}",
        row4Label: "Hours",
        row4Value: "Mon–Fri 08:30–17:30, evenings by appointment",
        directionsLabel: "Get directions",
        callLabel: "Call the office",
        imageUrl: legalPhoto("1497366216548-37526070297c", 1200),
        photoAlt: "A quiet office corridor with a navy feature wall and warm ceiling lights",
      },
      buttons: {
        directions: { link: { type: "url", value: "https://maps.example/?q=400+Example+Street+Riverside" } },
        call: { link: { type: "phone", value: "+1 (555) 014-8830" } },
      },
    },
    {
      id: "footer",
      type: "footer",
      variant: "multi-column",
      props: {
        description: "Hale & Mercer, Attorneys at Law. Considered counsel for individuals, families and owner-run businesses.",
        group1Title: "The firm",
        group1Link1: "Practice Areas",
        group1Link2: "Our Approach",
        group1Link3: "Attorneys",
        group1Link4: "Contact",
        group2Title: "Consultations",
        group2Link1: "Book a consultation",
        group2Link2: "Call the office",
        group2Link3: "Directions",
        group2Link4: "Office hours",
        contactTitle: "Contact",
        newsletterLabel: "Request a callback",
        newsletterPlaceholder: "Your email address",
        newsletterButton: "Request a call",
        copyright: "© 2026 {{name}}. All rights reserved.",
        legalLink1: "Privacy Policy",
        legalLink2: "Terms of Use",
      },
    },
  ],
};

const FORMA_V2 = {
  schemaVersion: 2,
  websiteId: "site_fixture",
  templateId: "forma",
  theme: "light",
  brand: { name: "Forma", phone: "+34 000 000 000", email: "hello@forma.example" },
  sections: [
    {
      id: "header",
      type: "header",
      variant: "simple",
      props: {
        link1: "STUDIO",
        link2: "RESIDENCES",
        link3: "JOURNAL",
        link4: "CONTACT",
        ctaLabel: "BOOK A VIEWING",
      },
    },
    {
      id: "hero",
      type: "hero",
      variant: "split-photo",
      props: {
        eyebrow: "EXCEPTIONAL RESIDENCES FOR A MORE HUMAN TOMORROW.",
        heading: "HOMES SHAPED BY LIGHT.",
        description: "",
        primaryLabel: "BOOK A VIEWING",
        secondaryLabel: "",
        imageUrl: FORMA_IMAGES.house,
        photoAlt: "A white modern house with a long pool at dusk",
      },
    },
    {
      id: "figures",
      type: "facts",
      variant: "table",
      props: {
        heading: "",
        row1Label: "24",
        row1Value: "RESIDENCES",
        row2Label: "09",
        row2Value: "DESIGN AWARDS",
      },
    },
    {
      id: "selected-title",
      type: "page",
      variant: "title",
      props: {
        eyebrow: "",
        title: "SELECTED RESIDENCES",
        note: "VIEW ALL RESIDENCES",
      },
    },
    {
      id: "residences",
      type: "properties",
      variant: "cards",
      props: {
        card1Image: FORMA_IMAGES.casaSol,
        card1Alt: "Casa Sol, a white house with a pool",
        card1Name: "CASA SOL",
        card1Place: "MALLORCA, SPAIN",
        card1Price: "FROM €2.4M",
        card1Page: "casa-sol",
        card2Image: FORMA_IMAGES.villaRoble,
        card2Alt: "Villa Roble, a dark timber house among trees",
        card2Name: "VILLA ROBLE",
        card2Place: "ALGARVE, PORTUGAL",
        card2Price: "FROM €1.9M",
        card2Page: "residences",
        card3Image: FORMA_IMAGES.casaBlanca,
        card3Alt: "Casa Blanca, a lounge with a long window",
        card3Name: "CASA BLANCA",
        card3Place: "COSTA BRAVA, SPAIN",
        card3Price: "FROM €3.1M",
        card3Page: "residences",
      },
    },
    {
      id: "statement",
      type: "intro",
      variant: "statement",
      props: {
        statement: "We design homes that open to the light, the land and the people who live in them.",
        body1: "Every residence in the Forma collection is chosen for its architecture, its setting and the way daylight moves through it across the day.",
        body2: "",
      },
    },
    {
      id: "cta",
      type: "cta",
      variant: "band",
      props: {
        heading: "Find the home that finds the light.",
        description: "",
        primaryLabel: "BOOK A VIEWING",
      },
    },
    {
      id: "footer",
      type: "footer",
      variant: "minimal",
      props: {
        link1: "SPACES THAT MAKE A BRIGHTER TOMORROW",
        link2: "ARCHITECTURE / NATURE / PEOPLE",
        copyright: "© 2026 Forma",
      },
    },
  ],
};

const FIXTURES = {
  smithdental: SMITH_DENTAL_V2,
  restaurant: RESTAURANT_V2,
  legal: LEGAL_V2,
  forma: FORMA_V2,
};

function buildLegacyV2Document(templateId, websiteId = "site_legacy_test", options = {}) {
  const base = FIXTURES[templateId];
  if (!base) throw new Error(`Unknown V2 fixture template: ${templateId}`);
  const copy = JSON.parse(JSON.stringify(base));
  copy.websiteId = websiteId;
  if (options.brandName) copy.brand.name = options.brandName;
  if (options.phone) copy.brand.phone = options.phone;
  if (options.email) copy.brand.email = options.email;
  return copy;
}

function storeLegacyV2Envelope(store, websiteId, doc, now = new Date("2026-12-03T12:00:00.000Z")) {
  const key = `fastwebs.website.v1.${websiteId}`;
  const raw = JSON.stringify({
    storageVersion: 1,
    updatedAt: now.toISOString(),
    document: doc,
  });
  store.setItem(key, raw);
  return raw;
}

async function makeHistoricalV2SnapshotFragment(doc, sharedAt = "2026-12-03T12:00:00.000Z") {
  const bytes = new TextEncoder().encode(
    JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt, doc }),
  );
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  const packed = new Uint8Array(await new Response(stream).arrayBuffer());
  const b64url = Buffer.from(packed).toString("base64url");
  return `fw1.${b64url}`;
}

module.exports = {
  FIXTURES,
  buildLegacyV2Document,
  storeLegacyV2Envelope,
  makeHistoricalV2SnapshotFragment,
};
