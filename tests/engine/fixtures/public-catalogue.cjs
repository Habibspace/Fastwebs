// Explicit public catalogue contract. Keep deployment additions deliberate.
const PUBLIC_NICHE_BY_TEMPLATE = Object.freeze({
  axioma: "Architecture",
  clearwater: "Plumbing",
  "crown-blade": "Barbershop",
  dayridge: "Solar",
  finind: "Furniture",
  noctis: "Architecture",
  aurel: "Real Estate",
  northline: "Real Estate",
  forma: "Interiors",
  legal: "Legal",
  "maison-architecture": "Architecture",
  prostranstvo: "Real Estate",
  restaurant: "Restaurant",
  "serenity-glow": "Beauty",
  smithdental: "Dental",
  stillframe: "Photography",
  solenne: "Hotels",
  vyra: "Fitness",
  lume: "Lighting",
  intereo: "Interiors",
  "noire-hotel": "Hotels",
});
const PUBLIC_TEMPLATE_IDS = Object.freeze(Object.keys(PUBLIC_NICHE_BY_TEMPLATE).sort());
module.exports = { PUBLIC_NICHE_BY_TEMPLATE, PUBLIC_TEMPLATE_IDS };
