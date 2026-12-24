import type { SectionInstanceV3, WebsiteDocumentV3 } from "../v3/types";

export type EnquiryFormDefinition = {
  id: string;
  title: string;
  page: string;
  kind: "enquiry";
  phone: boolean;
  phoneRequired: boolean;
  subject: boolean;
};

export function enquiryFormId(pageId:string,sectionId:string):string {
  return `${pageId}:${sectionId}`;
}

/** Only actual enquiry renderers; newsletter and swatch requests are deliberately preview-only. */
export function identifyEnquiryForm(pageId:string,page:string,section:SectionInstanceV3):EnquiryFormDefinition | undefined {
  if(section.type!=="core.contact" || !["editorial-enquiry","enquiry-card"].includes(section.variant))return undefined;
  const settings=section.options;
  const phone=settings?.showPhoneField!==false;
  const subject=section.variant==="editorial-enquiry" ? settings?.showSubjectField!==false
    : settings?.cardWidth==="scenic"&&typeof section.data.projectLabel==="string"&&Boolean(section.data.projectLabel.trim());
  const title=typeof section.data.heading==="string"?section.data.heading.trim().replace(/\s+/g," ").slice(0,140):"";
  return {id:enquiryFormId(pageId,section.id),title:title||"Contact enquiry",page,kind:"enquiry",phone,
    phoneRequired:phone&&settings?.requirePhone===true,subject};
}

export function listEnquiryForms(doc:WebsiteDocumentV3):EnquiryFormDefinition[]{
  return doc.pages.flatMap(page=>page.sections.flatMap(section=>{
    const form=identifyEnquiryForm(page.id,page.title,section);
    return form?[form]:[];
  }));
}
