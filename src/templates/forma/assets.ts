// Forma photographs. These are the photographs from the supplied design, referenced where they were uploaded. Their
// rights have not been confirmed in this repository: before this template is published, confirm permission for
// commercial use and, if needed, replace them through this one file. Nothing else needs to change.

const CLOUD = "https://res.cloudinary.com/subframe/image/upload/v1795193129/uploads/50721";

export const FORMA_IMAGES = {
  /** Home hero; also the Casa Sol and Journal featured photograph. */
  house: `${CLOUD}/iptf4aqyrqsel01s3r0p.jpg`,
  /** Home photo strip (left) and the Studio and Contact heroes. */
  interior: `${CLOUD}/niicsknhwqzrk9qssmdf.jpg`,
  /** The Studio hero, and the photo beside the Studio's three pillars. */
  studio: `${CLOUD}/xh2xyb5syt3bmmxc5rza.jpg`,
  /** Casa Sol card on the home page; the Residences featured photograph; the Studio full-bleed photograph. */
  casaSol: `${CLOUD}/mnjgtnq2p1p2n5uk58sl.jpg`,
  /** Villa Roble, and Casa Bosque in the other residences. */
  villaRoble: `${CLOUD}/wnnunmtk8qouvhwjuhgk.jpg`,
  /** Casa Blanca, and the Residences and Casa Sol thumbnails. */
  casaBlanca: `${CLOUD}/sewyfe9btdeogrzplop1.jpg`,
  /** Residences and Casa Sol thumbnails. */
  terrace: `${CLOUD}/qa9w9yrtezxxnuiypghh.jpg`,
  /** Casa Mar, and the Journal's sixth article. */
  casaMar: `${CLOUD}/jypmplkfyzfzzbbsywxx.jpg`,
} as const;
