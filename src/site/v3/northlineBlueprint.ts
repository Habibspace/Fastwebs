// Original real-estate composition, using shared editable sections and licensed sample photography.
import type { ButtonConfigV3, LinkTargetV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page = (name:string):LinkTargetV3=>({type:"page",value:`page-${name}`});
const anchor=(name:string):LinkTargetV3=>({type:"section",pageId:"page-home",value:`northline-${name}`});
const image=(name:string,alt:string,x=.5,y=.5):MediaAssetV3=>({url:`/v3-assets/northline/${name}.webp`,alt,focalPoint:{x,y}});
const photo={
  dusk:image("dusk","Contemporary house with warmly lit windows at dusk",.55,.52),
  glass:image("glasshouse","Glass-fronted house opening onto a turquoise swimming pool"),
  lawn:image("lawn","Contemporary low house on a green lawn beside a pool"),
  terrace:image("terrace","Covered modern terrace overlooking a pool and palms",.48,.58),
  atrium:image("atrium","Double-height living room with white sofas and tall windows"),
  coast:image("coast","A timber-ceiling lounge with windows facing the sea",.57,.66),
  twilight:image("twilight","Modern home at twilight with the windows illuminated",.5,.5),
  stone:image("stone","Two-storey contemporary home with stone detailing",.52,.51),
};
const black = (link:LinkTargetV3, style:ButtonConfigV3["style"]="solid"):ButtonConfigV3=>({link,style,shape:"rounded",...(style==="solid"?{color:"custom",customColor:"#211918"}:{})});
const link=(id:string,title:string,to:LinkTargetV3)=>({id,title,link:to});
const homes = [
  {id:"glasshouse",title:"The Glass House",category:"Buy",image:photo.glass,description:"Poolside living"},
  {id:"west-court",title:"West Court",category:"Buy",image:photo.lawn,description:"Courtyard house"},
  {id:"palma",title:"Palma Terrace",category:"Rent",image:photo.terrace,description:"Indoor–outdoor living"},
  {id:"stone-house",title:"Stone House",category:"Buy",image:photo.stone,description:"Contemporary family home"},
  {id:"twilight",title:"Twilight House",category:"Rent",image:photo.twilight,description:"Warm evening light"},
  {id:"the-lookout",title:"The Lookout",category:"Buy",image:photo.dusk,description:"Modern glass residence"},
];
const guide = [
  {id:"light",title:"How to read a home’s natural light",category:"Buying",image:photo.glass,excerpt:"Visit at more than one time of day. Look at the orientation of the main windows and notice which rooms still feel bright without lights on."},
  {id:"first-viewing",title:"What to ask at a first viewing",category:"Buying",image:photo.stone,excerpt:"Ask when key systems were last serviced, what stays with the home and which works were completed with permits. Keep a short written list for follow-up."},
  {id:"presentation",title:"A more thoughtful way to prepare for sale",category:"Selling",image:photo.lawn,excerpt:"Start with repairs that build confidence. Clear the busiest surfaces, open the blinds, and use honest photos that show how rooms connect."},
  {id:"rent",title:"What to check before signing a lease",category:"Renting",image:photo.terrace,excerpt:"Read renewal, maintenance and deposit terms before signing. Photograph existing wear during the handover and retain a copy of the condition report."},
];
const nav=[
  {id:"home",label:"Home",target:page("home")},{id:"homes",label:"Properties",target:anchor("homes")},
  {id:"about",label:"About",target:anchor("story")},{id:"journal",label:"Journal",target:anchor("journal")},
];
const contact=page("contact");
const home:PageDocumentV3={id:"page-home",slug:"/",title:"Home",kind:"home",sections:[
  {id:"northline-hero",type:"core.hero",variant:"split-feature",data:{
    heading:"Discover a home that feels like yours.",
    body:"Distinctive homes. Thoughtful guidance, from the first viewing to the keys.",
    media:photo.dusk,featureEyebrow:"In focus",featureTitle:"Life on the water’s edge",featureLabel:"View the collection",featureLink:anchor("homes"),featureMedia:photo.glass,
    items:[link("explore","Explore",anchor("homes")),link("view","Property tours",anchor("tour")),link("learn","Our approach",anchor("story"))],
  }},
  {id:"northline-finder",type:"core.services",variant:"link-tiles",options:{layout:"finder"},data:{
    heading:"Find the right place",fieldLabel:"I’m looking for",placeholder:"Choose a property or collection",ctaLabel:"Explore properties",
    items:[link("all","All properties",anchor("homes")),...homes.map(x=>link(x.id,x.title,page(x.id)))],
  }},
  {id:"northline-story",type:"core.about",variant:"editorial-narrative",motion:"fade-up",
    options:{mediaPosition:"left",showEyebrowRule:false,showCaption:false},
    data:{eyebrow:"A considered approach",heading:"Find a place to live well.",body:"A home is more than its floor plan. We pay attention to the light, the materials, and the little things that make a place feel right.",secondaryBody:"Meet a collection of inviting spaces and a team that puts clarity first.",media:photo.terrace,ctaLabel:"Talk with us"},buttons:{cta:black(contact)}},
  {id:"northline-gallery",type:"core.gallery",variant:"expanding-panels",
    data:{items:[{id:"dusk",title:"Evening light",image:photo.dusk},{id:"glass",title:"Poolside living",image:photo.glass},{id:"stone",title:"A home in stone",image:photo.stone},{id:"atrium",title:"Light-filled rooms",image:photo.atrium}]}},
  {id:"northline-metrics",type:"core.stats",variant:"metric-band",options:{showEyebrowRule:false,columns:4},
    data:{items:[{id:"01",value:"06",label:"Featured homes"},{id:"02",value:"02",label:"Ways to explore"},{id:"03",value:"04",label:"Property guides"},{id:"04",value:"01",label:"Personal point of contact"}]}},
  {id:"northline-categories",type:"core.services",variant:"link-tiles",data:{heading:"Explore by collection",
    items:[...homes.map(x=>link(x.id,x.title,page(x.id))),link("tour","Inside the homes",anchor("tour")),link("talk","Talk to an adviser",contact)]}},
  {id:"northline-homes",type:"core.project",variant:"filter-rail",options:{projectLayout:"grid",showFilter:true},motion:"fade-up",
    data:{eyebrow:"The collection",heading:"Recently featured homes",allLabel:"All homes",items:homes.map(x=>({...x,link:page(x.id)}))}},
  {id:"northline-tour",type:"core.gallery",variant:"room-hotspots",options:{layout:"studio"},
    data:{heading:"Take a closer look inside.",intro:"Explore the rooms, views and details at your own pace.",items:[
      {id:"living",title:"Living room",image:photo.atrium,notes:"Daylight falls from above and across the main seating area.",hotspots:"Double-height window|Soft light across the room||48,30"},
      {id:"terrace",title:"Terrace",image:photo.terrace,notes:"The shaded terrace opens directly onto the pool."},
      {id:"water",title:"Water view",image:photo.coast,notes:"A reference for broad windows and deep shade by the coast."},
    ]}},
  {id:"northline-quote",type:"core.testimonials",variant:"signature-quote",options:{align:"center",showPortrait:false,showEyebrowRule:false},
    data:{eyebrow:"The buying experience",quote:"The small details made the difference. We could picture a day there, not just a photograph.",author:"Example client story",role:"Illustrative testimonial · replace before publishing"}},
  {id:"northline-journal",type:"core.articles",variant:"editorial-grid",options:{columns:2,showFilter:false,showEyebrowRule:false},
    data:{eyebrow:"Field notes",heading:"Read our latest resources.",intro:"Practical guides for buying, selling and getting to know a home.",items:guide.map(x=>({...x,date:"2026-12-01",linkLabel:"Read the guide",link:page(x.id)}))}},
  {id:"northline-cta",type:"core.cta",variant:"cinematic-invitation",options:{align:"center",showEyebrow:false},
    data:{heading:"Ready to find your next home?",body:"Tell us what feels right to you. We’ll help you take the next step.",primaryCtaLabel:"Get in touch",secondaryCtaLabel:"Browse homes",media:photo.dusk},
    buttons:{primary:black(contact),secondary:black(anchor("homes"),"outline")}},
  {id:"northline-faq",type:"core.faq",variant:"editorial-accordion",options:{showEyebrowRule:false},
    data:{heading:"Frequently asked questions",intro:"A few things to know before your first viewing.",items:[
      {id:"view",question:"How do I arrange a viewing?",answer:"Tell us which home you’re interested in and when you’re available. We’ll discuss the next steps."},
      {id:"offer",question:"What happens when I make an offer?",answer:"We explain the usual steps, what information to prepare and what decisions come next."},
      {id:"rent",question:"Can I look for a rental as well?",answer:"Yes. Choose Rent in the collection to view the example rental homes."},
      {id:"sell",question:"Can you help me prepare a property for sale?",answer:"Get in touch and tell us a little about the property and your timeline."},
    ]}},
]};
const details:PageDocumentV3[] = homes.map<PageDocumentV3>(x=>({id:`page-${x.id}`,slug:`/homes/${x.id}`,title:x.title,kind:"detail",sections:[
  {id:`northline-detail-${x.id}`,type:"core.hero",variant:"contained-banner",options:{showEyebrow:true,scrimStrength:"medium",cornerRadius:"soft"},
    data:{eyebrow:`${x.category} / Sample home`,heading:x.title,body:x.description,media:x.image,primaryCtaLabel:"Ask about this home"},
    buttons:{primary:black(contact)}},
  {id:`northline-information-${x.id}`,type:"core.project",variant:"editorial-case-study",options:{showDetails:false,splitLayout:true},
    data:{heading:"A closer look",description:"This is an illustrative property in the template preview. Replace the photography, listing details and contact information with your own before publishing.",media:x.image,ctaLabel:"Back to properties"},buttons:{cta:black(anchor("homes"),"outline")}},
] as SectionInstanceV3[]}));
const articles:PageDocumentV3[] = guide.map(x=>({id:`page-${x.id}`,slug:`/notes/${x.id}`,title:x.title,kind:"detail",sections:[
  {id:`northline-note-${x.id}`,type:"core.about",variant:"editorial-narrative",options:{showEyebrowRule:false,showCaption:false},
    data:{eyebrow:x.category,heading:x.title,body:x.excerpt,media:x.image,ctaLabel:"Back to the journal"},buttons:{cta:black(anchor("journal"),"outline")}},
]}));
const contactPage:PageDocumentV3={id:"page-contact",slug:"/contact",title:"Contact",kind:"detail",sections:[
  {id:"northline-contact",type:"core.contact",variant:"enquiry-card",options:{cardWidth:"photo",inputStyle:"boxed",showPhoneField:true},
    data:{eyebrow:"Contact Northline",heading:"Tell us what you’re looking for.",body:"Buying, selling or just beginning to look? Start with a conversation.",
      nameLabel:"Your name",emailLabel:"Email",phoneLabel:"Phone (optional)",messageLabel:"What are you looking for?",submitLabel:"Send enquiry",demoNotice:"Template preview. No enquiries are sent.",media:photo.glass}},
]};

export const NORTHLINE_BLUEPRINT:TemplateBlueprintV3={
  id:"northline",version:1,name:"Northline Homes",industryCategory:"Real estate",
  description:"A photo-led home discovery template with expanding galleries and filterable property listings.",
  defaultBrand:{name:"Northline",email:"hello@northline.example",phone:"+1 (415) 555-0146",logoMode:"both",logo:{url:"/v3-assets/northline/mark.svg",alt:""}},
  design:{theme:"light",paletteId:"steel-alabaster",fontPairingId:"swiss-grotesk"},
  homePageId:"page-home",pages:[home,...details,...articles,contactPage],
  chrome:{
    navigation:nav,
    header:{id:"northline-header",type:"core.header",variant:"minimal",options:{sticky:false,pillNavigation:true,mobileToggleStyle:"minimal"},data:{ctaLabel:"Get in touch"},buttons:{cta:black(contact)}},
    footer:{id:"northline-footer",type:"core.footer",variant:"monument-wordmark",style:{tone:"contrast"},options:{fadedTop:true,showContact:true,showSocials:false},
      data:{copyright:"© {{name}}",quickLinks:nav.map(x=>({...x,id:`footer-${x.id}`}))}},
  },
  pitchBindings:{
    headline:{pageId:"page-home",sectionId:"northline-hero",fieldPath:"heading",label:"Hero headline"},
    heroBody:{pageId:"page-home",sectionId:"northline-hero",fieldPath:"body",label:"Hero introduction"},
    firstProperty:{pageId:"page-home",sectionId:"northline-homes",fieldPath:"items[0].title",label:"First property"},
  },
};
