// Centralized lightweight niche registry for Fastwebs template discovery.
// Pure metadata + deterministic client-side keyword detection (zero engine imports, zero AI/API calls).

export interface NicheEntry {
  readonly id: string;
  readonly label: string;
  readonly aliases: readonly string[];
}

export const PREDEFINED_NICHES: readonly NicheEntry[] = [
  {
    id: "dental",
    label: "Dental",
    aliases: [
      "dental",
      "dentist",
      "dentists",
      "dentistry",
      "orthodontics",
      "orthodontist",
      "endodontics",
      "periodontics",
      "prosthodontics",
      "pediatric dentistry",
      "oral surgery",
    ],
  },
  {
    id: "healthcare",
    label: "Healthcare",
    aliases: [
      "healthcare",
      "health care",
      "medical",
      "medicine",
      "doctor",
      "doctors",
      "physician",
      "physicians",
      "pediatrics",
      "pediatric",
      "cardiology",
      "dermatology",
      "orthopedics",
      "urgent care",
      "hospital",
      "pharmacy",
    ],
  },
  {
    id: "physiotherapy",
    label: "Physiotherapy",
    aliases: [
      "physiotherapy",
      "physiotherapist",
      "physical therapy",
      "physio",
      "chiropractic",
      "chiropractor",
      "rehabilitation",
      "rehab",
      "osteopathy",
    ],
  },
  {
    id: "veterinary",
    label: "Veterinary",
    aliases: [
      "veterinary",
      "veterinarian",
      "vet",
      "vets",
      "animal hospital",
      "pet clinic",
      "pet care",
    ],
  },
  {
    id: "wellness",
    label: "Wellness",
    aliases: [
      "wellness",
      "holistic",
      "naturopathy",
      "acupuncture",
      "mindfulness",
      "nutrition",
      "nutritionist",
      "dietitian",
    ],
  },
  {
    id: "fitness",
    label: "Fitness",
    aliases: [
      "fitness",
      "gym",
      "crossfit",
      "pilates",
      "personal training",
      "workout",
      "athletics",
      "athletic club",
      "strength training",
    ],
  },
  {
    id: "yoga",
    label: "Yoga",
    aliases: ["yoga", "vinyasa", "ashtanga"],
  },
  {
    id: "beauty",
    label: "Beauty",
    aliases: [
      "beauty",
      "beauty studio",
      "beauty bar",
      "beautician",
      "lash",
      "lashes",
      "brows",
      "brow bar",
      "makeup",
      "cosmetics",
      "cosmetic",
      "esthetician",
      "aesthetics",
    ],
  },
  {
    id: "barbershop",
    label: "Barbershop",
    aliases: [
      "barbershop",
      "barbershops",
      "barber",
      "barbers",
      "mens grooming",
      "men's grooming",
      "shave",
    ],
  },
  {
    id: "salon",
    label: "Salon",
    aliases: [
      "salon",
      "salons",
      "hair salon",
      "hairstylist",
      "hairstyling",
      "hair studio",
      "hairdresser",
      "blowdry",
    ],
  },
  {
    id: "skincare",
    label: "Skincare",
    aliases: [
      "skincare",
      "skin care",
      "facial",
      "facials",
      "medspa",
      "med spa",
    ],
  },
  {
    id: "spa",
    label: "Spa",
    aliases: ["spa", "spas", "day spa", "massage", "sauna", "hammam", "reflexology"],
  },
  {
    id: "restaurant",
    label: "Restaurant",
    aliases: [
      "restaurant",
      "restaurants",
      "bistro",
      "eatery",
      "kitchen",
      "grill",
      "steakhouse",
      "trattoria",
      "osteria",
      "pizzeria",
      "sushi",
      "ramen",
      "taqueria",
      "brasserie",
      "diner",
      "gastropub",
      "dining",
    ],
  },
  {
    id: "cafe",
    label: "Café",
    aliases: [
      "cafe",
      "cafes",
      "coffee",
      "coffeehouse",
      "coffee house",
      "espresso",
      "roastery",
      "roasters",
      "teahouse",
      "tea house",
      "matcha bar",
    ],
  },
  {
    id: "bakery",
    label: "Bakery",
    aliases: [
      "bakery",
      "bakeries",
      "bakeshop",
      "bakehouse",
      "patisserie",
      "pastry",
      "pastries",
      "boulangerie",
      "cupcakes",
      "cake shop",
      "cakes",
      "sourdough",
      "bagels",
    ],
  },
  {
    id: "catering",
    label: "Catering",
    aliases: ["catering", "caterer", "caterers", "banquet", "meal prep"],
  },
  {
    id: "hotels",
    label: "Hotels",
    aliases: ["hotel", "hotels", "boutique hotel", "inn", "lodge", "motel"],
  },
  {
    id: "resorts",
    label: "Resorts",
    aliases: ["resort", "resorts", "villa resort"],
  },
  {
    id: "real-estate",
    label: "Real Estate",
    aliases: [
      "real estate",
      "realty",
      "realtor",
      "realtors",
      "brokerage",
      "properties",
      "property management",
    ],
  },
  {
    id: "architecture",
    label: "Architecture",
    aliases: ["architecture", "architect", "architects", "architectural"],
  },
  {
    id: "interiors",
    label: "Interiors",
    aliases: [
      "interiors",
      "interior",
      "interior design",
      "interior designer",
      "interior designers",
      "interior architecture",
      "home staging",
      "decor",
    ],
  },
  {
    id: "construction",
    label: "Construction",
    aliases: [
      "construction",
      "builders",
      "builder",
      "contracting",
      "contractor",
      "general contractor",
      "excavation",
      "masonry",
      "concrete",
    ],
  },
  {
    id: "landscaping",
    label: "Landscaping",
    aliases: [
      "landscaping",
      "landscape",
      "landscapes",
      "lawn care",
      "lawn",
      "gardening",
      "gardener",
      "arborist",
      "tree service",
      "hardscape",
    ],
  },
  {
    id: "plumbing",
    label: "Plumbing",
    aliases: ["plumbing", "plumber", "plumbers", "drain", "drains", "sewer"],
  },
  {
    id: "electrical",
    label: "Electrical",
    aliases: ["electrical", "electrician", "electricians", "electric", "wiring"],
  },
  {
    id: "solar",
    label: "Solar",
    aliases: ["solar", "solar power", "solar energy", "renewable energy", "photovoltaics"],
  },
  {
    id: "roofing",
    label: "Roofing",
    aliases: ["roofing", "roofer", "roofers", "roof repair", "gutters"],
  },
  {
    id: "cleaning",
    label: "Cleaning",
    aliases: [
      "cleaning",
      "cleaners",
      "maid",
      "maids",
      "janitorial",
      "housekeeping",
      "pressure washing",
      "window cleaning",
    ],
  },
  {
    id: "hvac",
    label: "HVAC",
    aliases: ["hvac", "heating", "cooling", "air conditioning", "furnace", "ventilation"],
  },
  {
    id: "painting",
    label: "Painting",
    aliases: ["painting", "painter", "painters", "house painting", "coatings"],
  },
  {
    id: "pest-control",
    label: "Pest Control",
    aliases: ["pest control", "exterminator", "exterminators", "pest", "termite"],
  },
  {
    id: "renovation",
    label: "Renovation",
    aliases: [
      "renovation",
      "renovations",
      "remodeling",
      "remodel",
      "remodeler",
      "home improvement",
    ],
  },
  {
    id: "legal",
    label: "Legal",
    aliases: [
      "legal",
      "law",
      "law firm",
      "attorney",
      "attorneys",
      "lawyer",
      "lawyers",
      "solicitor",
      "solicitors",
      "advocate",
      "advocates",
      "notary",
    ],
  },
  {
    id: "accounting",
    label: "Accounting",
    aliases: ["accounting", "accountant", "accountants", "bookkeeping", "bookkeeper", "cpa", "tax", "taxes", "audit"],
  },
  {
    id: "consulting",
    label: "Consulting",
    aliases: ["consulting", "consultant", "consultants", "consultancy", "advisory", "advisors"],
  },
  {
    id: "finance",
    label: "Finance",
    aliases: ["finance", "financial", "wealth", "wealth management", "investments", "investment", "mortgage", "lending"],
  },
  {
    id: "insurance",
    label: "Insurance",
    aliases: ["insurance", "insurer", "underwriting", "assurance"],
  },
  {
    id: "recruitment",
    label: "Recruitment",
    aliases: ["recruitment", "recruiting", "recruiter", "recruiters", "staffing", "headhunting", "headhunter"],
  },
  {
    id: "photography",
    label: "Photography",
    aliases: ["photography", "photographer", "photographers", "photo", "portraits", "headshots"],
  },
  {
    id: "videography",
    label: "Videography",
    aliases: [
      "videography",
      "videographer",
      "videographers",
      "video production",
      "film production",
      "filmmaker",
      "cinematography",
    ],
  },
  {
    id: "design",
    label: "Design",
    aliases: ["design", "designer", "designers", "graphic design", "branding", "brand design"],
  },
  {
    id: "marketing",
    label: "Marketing",
    aliases: ["marketing", "seo", "digital marketing", "social media", "advertising", "public relations"],
  },
  {
    id: "agency",
    label: "Agency",
    aliases: ["agency", "creative agency", "digital agency", "media agency"],
  },
  {
    id: "portfolio",
    label: "Portfolio",
    aliases: ["portfolio"],
  },
  {
    id: "automotive",
    label: "Automotive",
    aliases: ["automotive", "auto repair", "auto shop", "mechanic", "mechanics", "motors", "garage", "collision", "tires"],
  },
  {
    id: "detailing",
    label: "Detailing",
    aliases: ["detailing", "auto detailing", "car wash", "ceramic coating"],
  },
  {
    id: "car-rental",
    label: "Car Rental",
    aliases: ["car rental", "auto rental", "vehicle rental", "rent a car", "fleet rental"],
  },
  {
    id: "education",
    label: "Education",
    aliases: ["education", "academy", "school", "college", "training", "learning center"],
  },
  {
    id: "coaching",
    label: "Coaching",
    aliases: ["coaching", "coach", "coaches", "mentoring", "mentor"],
  },
  {
    id: "tutoring",
    label: "Tutoring",
    aliases: ["tutoring", "tutor", "tutors", "test prep"],
  },
  {
    id: "preschool",
    label: "Preschool",
    aliases: ["preschool", "pre school", "daycare", "day care", "kindergarten", "montessori", "nursery"],
  },
  {
    id: "fashion",
    label: "Fashion",
    aliases: ["fashion", "apparel", "clothing", "boutique", "couture", "menswear", "womenswear", "tailoring", "tailor"],
  },
  {
    id: "jewelry",
    label: "Jewelry",
    aliases: ["jewelry", "jewellery", "jeweler", "jewelers", "jewellers", "diamonds", "goldsmith"],
  },
  {
    id: "lighting",
    label: "Lighting",
    aliases: ["lighting", "designer lighting", "lighting design", "decorative lamps", "lamp", "light fixture", "lighting atelier"],
  },
  {
    id: "furniture",
    label: "Furniture",
    aliases: ["furniture", "furnishings", "cabinetry", "woodworking", "carpentry", "joinery", "upholstery"],
  },
  {
    id: "florist",
    label: "Florist",
    aliases: ["florist", "florists", "floral", "flowers", "flower shop", "bouquet", "botanical"],
  },
  {
    id: "retail",
    label: "Retail",
    aliases: ["retail", "general store", "emporium", "outfitters", "outfitter"],
  },
  {
    id: "opticians",
    label: "Opticians",
    aliases: ["optician", "opticians", "optical", "optometry", "optometrist", "eyewear", "eyecare", "glasses"],
  },
  {
    id: "events",
    label: "Events",
    aliases: ["events", "event planning", "event planner", "party rentals"],
  },
  {
    id: "weddings",
    label: "Weddings",
    aliases: ["wedding", "weddings", "bridal"],
  },
  {
    id: "travel",
    label: "Travel",
    aliases: ["travel", "tours", "tour", "expeditions", "voyages", "vacations", "travel agency"],
  },
  {
    id: "entertainment",
    label: "Entertainment",
    aliases: ["entertainment", "dj", "theater", "theatre", "comedy", "cinema", "arcade"],
  },
  {
    id: "nonprofit",
    label: "Nonprofit",
    aliases: ["nonprofit", "non profit", "charity", "charitable", "ngo", "foundation"],
  },
  {
    id: "community",
    label: "Community",
    aliases: ["community", "neighborhood", "civic", "association"],
  },
  {
    id: "religious",
    label: "Religious",
    aliases: [
      "religious",
      "church",
      "chapel",
      "ministry",
      "ministries",
      "temple",
      "mosque",
      "synagogue",
      "parish",
      "cathedral",
    ],
  },
];

const NICHE_BY_ID = new Map<string, NicheEntry>(
  PREDEFINED_NICHES.map((entry) => [entry.id, entry]),
);

const NICHE_BY_LABEL = new Map<string, NicheEntry>(
  PREDEFINED_NICHES.map((entry) => [normalizeText(entry.label), entry]),
);

function normalizeText(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenize(raw: string): string[] {
  const normalized = normalizeText(raw);
  return normalized ? normalized.split(/\s+/) : [];
}

interface CompiledAlias {
  readonly niche: NicheEntry;
  readonly phrase: string;
  readonly wordCount: number;
}

const COMPILED_ALIASES: readonly CompiledAlias[] = (() => {
  const list: CompiledAlias[] = [];
  for (const niche of PREDEFINED_NICHES) {
    const terms = new Set<string>([niche.label, ...niche.aliases]);
    for (const term of terms) {
      const words = tokenize(term);
      if (words.length === 0) continue;
      list.push({
        niche,
        phrase: words.join(" "),
        wordCount: words.length,
      });
    }
  }
  return list;
})();

export function getNicheById(id?: string): NicheEntry | undefined {
  if (!id) return undefined;
  return NICHE_BY_ID.get(id.trim().toLowerCase());
}

export function getNicheByLabel(label?: string): NicheEntry | undefined {
  if (!label) return undefined;
  return NICHE_BY_LABEL.get(normalizeText(label));
}

export function resolveNiche(idOrLabel?: string): NicheEntry | undefined {
  if (!idOrLabel) return undefined;
  return getNicheById(idOrLabel) ?? getNicheByLabel(idOrLabel);
}

/**
 * Lightweight client-side niche detection from a business name.
 * Uses whole-word and whole-phrase matching only.
 * Returns null on no match, ambiguous multi-niche ties, or unavailable niches (when `availableNicheIds` is supplied).
 */
export function detectNicheFromBusinessName(
  businessName: string,
  availableNicheIds?: ReadonlySet<string>,
): NicheEntry | null {
  const words = tokenize(businessName);
  if (words.length === 0) return null;

  const padded = ` ${words.join(" ")} `;
  const wordSet = new Set(words);
  const bestScoreByNiche = new Map<string, number>();

  for (const entry of COMPILED_ALIASES) {
    const matched =
      entry.wordCount === 1
        ? wordSet.has(entry.phrase)
        : padded.includes(` ${entry.phrase} `);
    if (!matched) continue;

    const prev = bestScoreByNiche.get(entry.niche.id) ?? 0;
    if (entry.wordCount > prev) {
      bestScoreByNiche.set(entry.niche.id, entry.wordCount);
    }
  }

  if (bestScoreByNiche.size === 0) return null;

  let topScore = 0;
  for (const score of bestScoreByNiche.values()) {
    if (score > topScore) topScore = score;
  }

  const winners: NicheEntry[] = [];
  for (const [id, score] of bestScoreByNiche.entries()) {
    if (score === topScore) {
      const niche = NICHE_BY_ID.get(id);
      if (niche) winners.push(niche);
    }
  }

  // Only select on clear, unambiguous matches.
  if (winners.length !== 1) return null;

  const winner = winners[0];
  if (availableNicheIds && !availableNicheIds.has(winner.id)) {
    return null;
  }

  return winner;
}
