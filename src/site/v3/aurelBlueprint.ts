import type { ButtonConfigV3, LinkTargetV3, MediaAssetV3, NavItemV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page = (slug: string): LinkTargetV3 => ({ type: "page", value: `page-${slug}` });
const anchor = (id: string): LinkTargetV3 => ({ type: "section", pageId: "page-home", value: id });
const contact = anchor("aurel-contact");
const gallery = anchor("aurel-collection");
const media = (url: string, alt: string): MediaAssetV3 => ({ url, alt, focalPoint: { x: .52, y: .57 } });
const dusk = media("/v3-assets/aurel/arc-scene.webp", "An imagined curved glass residence with amber interiors at blue hour");
const cutout = media("/v3-assets/aurel/arc-silhouette.webp", "");
const storyPhoto = media("/v3-assets/aurel/horizon-room.webp", "A rounded limestone window framing a quiet desert horizon");
const enquiryPhoto = media("/v3-assets/northline/atrium.webp", "A light-filled double-height living room seen from the entrance");
const courtyard = media("/v3-assets/northline/glasshouse.webp", "A modern glass-fronted home opening onto a pool");
const terrace = media("/v3-assets/northline/terrace.webp", "A shaded terrace looking across a garden and pool");
const action = (link: LinkTargetV3, style: "solid" | "outline" = "solid"): ButtonConfigV3 =>
  ({ link, style, shape: "pill", size: "medium", color: "custom", customColor: "#352963" });
const homes = [
  { id:"arc", title:"The Arc House", category:"Buy", place:"Desert Collection", image:dusk,
    description:"A sculptural residence with curved glazing and an intimate evening glow.",
    details:"The Arc House is an original architectural concept. Continuous glazing follows the soft lines of the roof, opening warm, intimate rooms to a blue-hour landscape." },
  { id:"courtyard", title:"Glass Courtyard", category:"Buy", place:"Courtyard Collection", image:courtyard,
    description:"A quiet, glass-fronted home with a sheltered pool court.",
    details:"A direct connection between the living space and pool gives an everyday routine a sense of occasion." },
  { id:"terrace", title:"Olive Terrace", category:"Rent", place:"Terrace Collection", image:terrace,
    description:"An indoor–outdoor retreat built around a deep, shaded terrace.",
    details:"A wide dining terrace naturally extends the main living room and keeps the view close at hand." },
] as const;
const nav:NavItemV3[] = [
  {id:"aurel-home",label:"Home",target:page("home")},
  {id:"aurel-buy",label:"Buy",target:page("buy")},
  {id:"aurel-rent",label:"Rent",target:page("rent")},
  {id:"aurel-browse",label:"Collection",target:gallery},
];
const tiles = (list: ReadonlyArray<typeof homes[number]>) => list.map(({id,title,category,image,description})=>({id,title,category,image,description,link:page(id)}));
const collection = (id:string,heading:string,list:ReadonlyArray<typeof homes[number]>,showFilter:boolean):SectionInstanceV3 => ({
  id,type:"core.project",variant:"filter-rail",options:{projectLayout:"grid",showFilter,sculptedSurface:true},
  data:{eyebrow:"Illustrative collection",heading,body:list.length === 1 ? "One home concept, one way to live with the landscape." : "Home concepts with different ways to live with the landscape.",allLabel:"All homes",items:tiles(list)}
});
const home:PageDocumentV3 = {
  id:"page-home",slug:"/",title:"Home",kind:"home",sections:[
    {id:"aurel-hero",type:"core.hero",variant:"depth-layer",
      options:{showcaseComposition:true,confirmDepthPair:true,showListingActions:true,showcaseCircleAction:true,showBrandEmblem:true,showEyebrow:true,heroOverlay:"light",depthPosition:"high",wordScale:"bold"},
      data:{
        wordmark:"New Way Of Living", eyebrow:"Featured concept · Desert Collection", heading:"The Arc House",
        body:"Soft curves, warm light and rooms that open to the evening sky.",
        showcaseIntro:"Explore example homes for sale and rent, chosen for the way they make everyday life feel.",
        primaryCtaLabel:"Explore this home",media:dusk,foreground:cutout,
        showcaseLocation:"Desert Collection · Arizona",
        showcaseFinderLabel:"Find a home",showcaseFinderTarget:anchor("aurel-finder"),
        showcaseTools:[
          {id:"home",icon:"home",label:"Home",target:page("home")},
          {id:"find",icon:"search",label:"Find a home",target:anchor("aurel-finder")},
          {id:"collection",icon:"collection",label:"View the collection",target:gallery},
          {id:"contact",icon:"contact",label:"Contact Aurel",target:contact},
          {id:"buy",icon:"buy",label:"Homes to buy",target:page("buy")},
          {id:"rent",icon:"rent",label:"Homes to rent",target:page("rent")},
        ],
        showcaseThumbnails:[{id:"arc",image:dusk},{id:"courtyard",image:courtyard},{id:"terrace",image:terrace}],
        showcaseFacts:[{id:"size",icon:"space",label:"3,540 sq ft"},{id:"beds",icon:"bed",label:"3 bedrooms"},{id:"baths",icon:"bath",label:"2 baths"}],
        noteHeading:"Find The Perfect Place", noteBody:"Considered homes, remarkable settings, and a quieter way to find a place of your own.",
        quickLinks:[
          {id:"buy",label:"Buy",target:page("buy")},
          {id:"location",caption:"Location",icon:"pin",label:"Desert Collection",target:page("arc"),alternateLabel:"Courtyard Collection",alternateTarget:page("courtyard")},
          {id:"find",caption:"Collection",icon:"collection",label:"All homes",target:gallery,alternateLabel:"Find a home",alternateTarget:anchor("aurel-finder")},
          {id:"type",caption:"Property type",icon:"home",label:"Homes for sale",target:page("buy"),alternateLabel:"Homes for rent",alternateTarget:page("rent")},
          {id:"rent",label:"Rent",target:page("rent")},
        ],
        metrics:[{id:"homes",value:"03",label:"Design-led homes"}],
      },
      buttons:{primary:{...action(page("arc")),customColor:"#f1eaff"}}},
    collection("aurel-collection","Exceptional by nature.",homes,true),
    {id:"aurel-story",type:"core.about",variant:"editorial-narrative",options:{mediaPosition:"left",showEyebrowRule:false,showCaption:true,sculptedSurface:true},
      elementMotion:{heading:"fade-up",media:"reveal-left"},
      data:{eyebrow:"The Aurel point of view",heading:"A home should change the way you feel.",body:"We look for homes that make the everyday worth noticing: the first light across the kitchen, the way a courtyard cools in the afternoon, the quiet you find when a door closes.",secondaryBody:"Whether you’re buying or renting, we start with those details. The right address follows.",media:storyPhoto,caption:"The Aurel edit · Light, space and a sense of place",ctaLabel:"Meet your next home"},buttons:{cta:action(gallery,"outline")}},
    {id:"aurel-collections",type:"core.services",variant:"link-tiles",options:{layout:"photo",sculptedSurface:true,showPhotos:true,showNumbers:false},data:{
      heading:"Find your kind of place.",intro:"A home to put down roots in, or somewhere different for a while.",
      items:[
        {id:"buy",title:"A place of your own",description:"Considered architecture for the long run.",image:courtyard,link:page("buy"),linkLabel:"Explore homes to buy"},
        {id:"rent",title:"Room for a change",description:"Design-led rentals for a different pace.",image:terrace,link:page("rent"),linkLabel:"Explore homes to rent"},
      ]}},
    {id:"aurel-finder",type:"core.services",variant:"link-tiles",options:{layout:"finder",sculptedSurface:true},data:{heading:"Already have a home in mind?",fieldLabel:"Choose a home",placeholder:"Choose a property",ctaLabel:"View home",
      items:homes.map(x=>({id:x.id,title:x.title,link:page(x.id)}))}},
    {id:"aurel-experience",type:"core.process",variant:"numbered-journey",options:{columns:4,showRule:false,sculptedSurface:true},data:{
      eyebrow:"The Aurel experience",heading:"From first look to front door.",description:"The same personal approach, whether you want to buy or rent.",
      items:[
        {id:"brief",title:"Tell us how you live",description:"Start with the spaces, settings and small details that matter to you."},
        {id:"edit",title:"Get a shortlist",description:"We narrow the collection to the homes that fit, and tell you why."},
        {id:"visit",title:"See it in person",description:"Walk through at your own pace. We’ll make time for the questions that photos can’t answer."},
        {id:"move",title:"Make your move",description:"Know what comes next, from the first offer or application to picking up the keys."},
      ]}},
    {id:"aurel-faq",type:"core.faq",variant:"editorial-accordion",options:{showEyebrowRule:false},
      data:{heading:"Before you visit",intro:"Practical things to know when exploring the collection.",items:[
        {id:"visit",question:"How do I arrange a viewing?",answer:"Open a home and select Ask about this home. Tell us which property interests you and what times work for you."},
        {id:"availability",question:"Are these real listings?",answer:"No. This is an editable Fastwebs template. The homes are illustrative, and the Arc House is a fictional architectural visualization."},
        {id:"rent",question:"Where can I find rentals?",answer:"Choose Rent in the navigation or use the Rent filter in the home collection."},
      ]}},
    {id:"aurel-contact",type:"core.contact",variant:"enquiry-card",options:{cardWidth:"photo",inputStyle:"boxed",showPhoneField:true,sculptedSurface:true},
      data:{eyebrow:"Get in touch",heading:"Let’s find what feels like home.",body:"Tell us where you’re looking, what matters to you, and whether you’d like to buy or rent. We’ll take it from there.",nameLabel:"Your name",emailLabel:"Email address",phoneLabel:"Phone (optional)",messageLabel:"Tell us what you’re looking for",submitLabel:"Send enquiry",demoNotice:"Template preview. No enquiries are sent.",media:enquiryPhoto}},
  ]
};
const detailPages:PageDocumentV3[]=homes.map((x):PageDocumentV3 => ({
  id:`page-${x.id}`,slug:`/homes/${x.id}`,title:x.title,kind:"detail",
  sections:[
    {id:`aurel-banner-${x.id}`,type:"core.hero",variant:"contained-banner",options:{showEyebrow:true,scrimStrength:"medium",cornerRadius:"soft"},
      data:{eyebrow:`Illustrative home · ${x.place}`,heading:x.title,body:x.description,media:x.image,primaryCtaLabel:"Ask about this home"},buttons:{primary:action(contact)}},
    {id:`aurel-information-${x.id}`,type:"core.project",variant:"editorial-case-study",options:{showDetails:false,splitLayout:true,sculptedSurface:true},
      data:{heading:"A closer look",description:x.details+" Illustrative template content, not an active property listing.",media:x.image,ctaLabel:"Back to the collection"},buttons:{cta:action(gallery,"outline")}},
  ],
}));
const collectionPages:PageDocumentV3[] = (["Buy","Rent"] as const).map(mode=>({
  id:`page-${mode.toLowerCase()}`,slug:`/${mode.toLowerCase()}`,title:mode,kind:"detail",
  sections:[collection(`aurel-${mode.toLowerCase()}-collection`,mode==="Buy"?"Homes to make your own.":"Stay somewhere different.",homes.filter(x=>x.category===mode),false)]
}));
export const AUREL_BLUEPRINT:TemplateBlueprintV3={
  id:"aurel",version:1,name:"Aurel Habitat",industryCategory:"Real estate",
  description:"A design-led real estate template with a layered dusk hero, glass cards and separate buying and renting collections.",
  defaultBrand:{name:"Aurel Habitat",email:"hello@aurel.example",phone:"+1 (415) 555-0144",logoMode:"both",logo:{url:"/v3-assets/aurel/mark.svg",alt:""}},
  design:{theme:"light",paletteId:"steel-alabaster",fontPairingId:"swiss-grotesk"},
  homePageId:home.id,pages:[home,...collectionPages,...detailPages],
  chrome:{navigation:nav,header:{id:"aurel-header",type:"core.header",variant:"minimal",options:{sticky:false,pillNavigation:true,mobileToggleStyle:"minimal"},data:{ctaLabel:"Get in touch"},buttons:{cta:action(contact)}},
    footer:{id:"aurel-footer",type:"core.footer",variant:"monument-wordmark",style:{tone:"contrast"},options:{fadedTop:true,showSocials:false,showContact:true,sculptedSurface:true},
      data:{copyright:"© {{name}}",summary:"Considered homes, remarkable settings.",quickLinks:[...nav,{id:"experience",label:"Our approach",target:anchor("aurel-experience")},{id:"enquire",label:"Enquire",target:contact}].map(({id,label,target})=>({id:"footer-"+id,label,target}))}}},
  pitchBindings:{
    heroTitle:{pageId:"page-home",sectionId:"aurel-hero",fieldPath:"wordmark",label:"Layered headline"},
    featureTitle:{pageId:"page-home",sectionId:"aurel-hero",fieldPath:"heading",label:"Hero property card title"},
    heroBody:{pageId:"page-home",sectionId:"aurel-hero",fieldPath:"body",label:"Featured home introduction"},
    leadHome:{pageId:"page-home",sectionId:"aurel-collection",fieldPath:"items[0].title",label:"First collection card title"},
  },
};
