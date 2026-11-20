// Registers every site template with the engine. Import this module before rendering or loading
// any website (the app does this in main.tsx; tests import it too). Adding a template means adding
// a folder under src/templates/, exporting a SiteTemplate, and registering it here.

import { registerSiteTemplate } from "../site/template";
import { smithDentalTemplate } from "./smithdental";
import { restaurantTemplate } from "./restaurant";
import { legalTemplate } from "./legal";

registerSiteTemplate(smithDentalTemplate);
registerSiteTemplate(restaurantTemplate);
registerSiteTemplate(legalTemplate);

export { smithDentalTemplate, restaurantTemplate, legalTemplate };
