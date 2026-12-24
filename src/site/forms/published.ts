/** Supplied only by a future trusted publishing entry point, never imported from a draft snapshot. */
export type PublishedEnquiryTransport = {
  kind: "published";
  websiteId: string;
  email?: {publicationKey:string;endpoint:string;enabledFormIds:ReadonlySet<string>};
  /** Already resolved to explicit E.164 business WhatsApp numbers by the publisher. */
  whatsappByForm?: ReadonlyMap<string,string>;
};
