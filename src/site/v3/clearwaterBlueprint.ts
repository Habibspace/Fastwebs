import type { ButtonConfigV3, LinkTargetV3, MediaAssetV3, NavItemV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const anchor = (value: string): LinkTargetV3 => ({type:"section",pageId:"page-home",value:"clearwater-"+value});
const home: LinkTargetV3 = {type:"page",value:"page-home"};
const help = anchor("contact");
const phone: LinkTargetV3 = {type:"phone",value:"+1 (415) 555-0168"};
const photo = (file: string, alt: string, y = .5): MediaAssetV3 =>
  ({url:"/v3-assets/clearwater/"+file+".webp",alt,focalPoint:{x:.53,y}});
const portrait = photo("portrait","Tradesperson in blue coveralls, standing with arms folded in a workshop",.22);
const repairHero: MediaAssetV3 = {
  ...photo("repair-hero", "Hands fitting a steel plumbing connection"),
  focalPoint: { x: .60, y: .44 },
};
const pipes = photo("pipes","A technician in blue workwear tightening a pipe fitting",.5);
const service = photo("service","Gloved hands using a spanner on an installation",.52);
const workshop = photo("workshop","Tradesperson working at a bench in a workshop",.38);
const action = (link: LinkTargetV3, color = "#bc381f"): ButtonConfigV3 =>
  ({link,color:"custom",customColor:color,style:"solid",shape:"rounded",size:"medium"});
const nav: NavItemV3[] = [
  {id:"cw-home",label:"Home",target:home},
  {id:"cw-services",label:"Services",target:anchor("services")},
  {id:"cw-about",label:"Our approach",target:anchor("about")},
  {id:"cw-reviews",label:"Reviews",target:anchor("reviews")},
  {id:"cw-contact",label:"Contact",target:help},
];
const sections: SectionInstanceV3[] = [
  {id:"clearwater-hero",type:"core.hero",variant:"split-feature",options:{composition:"wave",waveMedia:"background"},data:{
    eyebrow:"Local plumbing. Straight answers.",heading:"Expert plumbing\nrepairs.",body:"Leaks, blocked drains, and fittings that aren’t doing their job. Get clear advice and practical repairs for your home.",media:repairHero,
    primaryCtaLabel:"Request service",secondaryCtaLabel:"Call us"
  },buttons:{primary:action(help),secondary:{...action(phone,"#ffffff"),style:"outline",icon:{name:"phone",position:"left"}}}},
  {id:"clearwater-services",type:"core.services",variant:"link-tiles",options:{layout:"photo",showNumbers:true},data:{
    heading:"Built for your home.",intro:"From the first call to the final check, know what’s happening and what comes next.",
    items:[
      {id:"repairs",title:"Our services",description:"Leaks, slow drains, fixture repairs, and replacements for the parts you use every day.",image:pipes,linkLabel:"See repairs",link:anchor("about")},
      {id:"approach",title:"Why choose us",description:"We explain the issue, walk you through your options, and agree on the work before getting started.",image:portrait,linkLabel:"How we work",link:anchor("about")},
      {id:"reviews",title:"Customer stories",description:"See what a straightforward, well-communicated home repair can look like.",image:workshop,linkLabel:"Read the story",link:anchor("reviews")},
    ]
  }},
  {id:"clearwater-about",type:"core.about",variant:"editorial-narrative",
    options:{mediaPosition:"right",showCaption:false,showEyebrowRule:false,waveEdges:true},
    data:{eyebrow:"Repairs, drains and fittings",heading:"Get to the source of the problem.",body:"A dripping tap or a slow drain can be a small issue, or the first sign of something deeper. We inspect the affected area, explain what we find, and talk through the most sensible fix.",secondaryBody:"Ask about leak repairs, drain clearing, and tap or toilet replacements.",media:pipes,ctaLabel:"Get a quote"},buttons:{cta:action(help,"#145586")}},
  {id:"clearwater-reviews",type:"core.testimonials",variant:"signature-quote",options:{align:"left",showPortrait:false,showEyebrowRule:false},data:{
    eyebrow:"Example client story",quote:"I understood what had gone wrong and what needed fixing before the work began.",author:"Sample homeowner",role:"Illustrative testimonial · replace before publishing"
  }},
  {id:"clearwater-faq",type:"core.faq",variant:"editorial-accordion",options:{showEyebrowRule:false},data:{
    heading:"Before you book",intro:"A few things that help us get your visit started.",
    items:[
      {id:"info",question:"What should I tell you when I call?",answer:"Tell us what happened, when you noticed it, and which fitting or room is affected. A photo can help us understand what to bring."},
      {id:"quote",question:"Will I know the cost before work starts?",answer:"After inspecting the issue, we’ll explain the available options and the price for the agreed work."},
      {id:"timing",question:"Can you come today?",answer:"Availability depends on the schedule. Call for current options and tell us if the situation can’t wait."},
    ]
  }},
  {id:"clearwater-contact",type:"core.contact",variant:"enquiry-card",options:{cardWidth:"photo",inputStyle:"boxed",showPhoneField:true},data:{
    eyebrow:"Request service",heading:"Tell us what needs fixing.",body:"Share your postcode and a short description of the issue so we can plan the visit.",
    nameLabel:"Your name",emailLabel:"Email address",phoneLabel:"Phone (optional)",messageLabel:"What needs fixing?",submitLabel:"Request service",demoNotice:"Template preview. No enquiries are sent.",media:service
  }},
];
export const CLEARWATER_BLUEPRINT:TemplateBlueprintV3 = {
  id:"clearwater",version:1,name:"Clearwater Plumbing",industryCategory:"Plumbing",
  description:"A residential plumbing template with a blue portrait hero, curved section transitions, service cards and a contact form.",
  defaultBrand:{name:"Clearwater",logoMode:"both",logo:{url:"/v3-assets/clearwater/mark.svg",alt:""},email:"hello@clearwater.example",phone:"+1 (415) 555-0168"},
  design:{theme:"light",paletteId:"steel-alabaster",fontPairingId:"swiss-grotesk"},
  homePageId:"page-home",pages:[{id:"page-home",slug:"/",title:"Home",kind:"home",sections}],
  chrome:{
    navigation:nav,
    header:{id:"cw-header",type:"core.header",variant:"minimal",options:{sticky:false,mobileToggleStyle:"minimal"},data:{ctaLabel:"Get a quote"},buttons:{cta:action(help)}},
    footer:{id:"cw-footer",type:"core.footer",variant:"compact-directory",options:{showAddress:false},
      data:{tagline:"Straight answers for your home.",copyright:"© {{name}}",quickLinks:nav.map(({id,label,target})=>({id:"footer-"+id,label,target}))}},
    mobileActionBar:{enabled:true,phoneAction:true,primaryLabel:"Request service",primaryTarget:help},
  },
  pitchBindings:{
    headline:{pageId:"page-home",sectionId:"clearwater-hero",fieldPath:"heading",label:"Hero headline"},
    heroBody:{pageId:"page-home",sectionId:"clearwater-hero",fieldPath:"body",label:"Hero introduction"},
    serviceOne:{pageId:"page-home",sectionId:"clearwater-services",fieldPath:"items[0].title",label:"First card"},
    serviceTwo:{pageId:"page-home",sectionId:"clearwater-services",fieldPath:"items[1].title",label:"Second card"},
    serviceThree:{pageId:"page-home",sectionId:"clearwater-services",fieldPath:"items[2].title",label:"Third card"},
  },
};
