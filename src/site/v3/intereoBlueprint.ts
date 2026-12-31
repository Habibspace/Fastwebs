// INTEREO is one authored V3 document, using shared sections throughout.
// All images and project identities are original illustrative design concepts.
import type { ButtonConfigV3, LinkTargetV3, ListItemV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";
const page=(slug:string):LinkTargetV3=>({type:"page",value:"page-"+slug});
const anchor=(slug:string,id:string):LinkTargetV3=>({type:"section",pageId:"page-"+slug,value:id});
const contact=anchor("contact","in-enquiry");
const photo=(name:string,alt:string,x=.5,y=.5):MediaAssetV3=>({url:"/v3-assets/intereo/"+name+".webp",alt,focalPoint:{x,y},responsive:{tablet:{focalPoint:{x,y}},mobile:{focalPoint:{x,y}}}});
const dining=photo("hero","Illustrative walnut-framed dining interior with three warm pendant lamps, dark circular table, upholstered chairs and sunlight on timber flooring",.5,.48);
dining.responsive={tablet:{focalPoint:{x:.57,y:.45}},mobile:{url:"/v3-assets/intereo/hero-mobile.webp",focalPoint:{x:.54,y:.52}}};
const diningDetail=photo("dining-detail","Detail crop of original dining concept, bronze pendants, circular table and textured walnut",.5,.5);
const residence=photo("residence","Illustrative residence with an ivory sofa, monolithic stone table and sunlit walnut walls",.48,.55);
const residenceDetail=photo("residence-detail","Original residence concept detail of natural linen, stone surfaces and directional sunlight",.52,.52);
const hospitality=photo("hospitality","Illustrative restaurant lounge with dark timber, warm leather seating and soft pendant lighting",.44,.5);
const hospitalityDetail=photo("hospitality-detail","Crop of the original hospitality concept showing curved leather seating and crafted timber and bronze surfaces",.45,.51);
const atelier=photo("atelier","Original material studio concept with timber worktable, stone samples, soft daylight and walnut panels",.52,.54);
const atelierDetail=photo("atelier-detail","Detail crop of material samples, dark walnut and tactile stone in the original studio concept",.54,.5);
const solid=(target:LinkTargetV3):ButtonConfigV3=>({style:"solid",shape:"square",size:"medium",color:"custom",customColor:"#9F7D64",link:target});
const outline=(target:LinkTargetV3):ButtonConfigV3=>({style:"outline",shape:"square",size:"medium",link:target});
const link=(target:LinkTargetV3):ButtonConfigV3=>({style:"link",shape:"square",size:"medium",icon:{name:"arrow-right",position:"right"},link:target});
type Project={id:string;title:string;category:string;location:string;scope:string;copy:string;material:string;image:MediaAssetV3;detail:MediaAssetV3};
const projects:Project[]=[
 {id:"no-03",title:"No. 03 Residence",category:"Residential",location:"Imagined urban residence",scope:"Dining interior · lighting · bespoke timber",copy:"A dining room conceived as an intimate architectural moment. Vertical walnut frames a deep charcoal alcove; suspended light and a generous timber table anchor the rhythm of the space.",material:"Walnut, brushed bronze, textured upholstery",image:dining,detail:diningDetail},
 {id:"alba-house",title:"Alba House",category:"Residential",location:"Imagined private residence",scope:"Living interior · materials · furniture direction",copy:"A calm, grounded concept where sunlight moves across walnut, linen and honed stone. The restrained composition allows material and daylight to do the work.",material:"Natural linen, walnut, honed limestone",image:residence,detail:residenceDetail},
 {id:"velvet-lounge",title:"Velvet Lounge",category:"Hospitality",location:"Imagined restaurant and lounge",scope:"Hospitality concept · spatial identity · lighting",copy:"A warm social interior defined by soft curves, quiet bronze and an interplay between shadow and natural light. A concept for slow conversation and memorable arrival.",material:"Walnut, caramel leather, bronze, limestone",image:hospitality,detail:hospitalityDetail},
 {id:"material-atelier",title:"Material Atelier",category:"Commercial",location:"Imagined design showroom",scope:"Studio showroom · workspace · material library",copy:"An editorial workplace that celebrates the design process. Long timber surfaces, an ordered material library and directional light give the studio a quiet sense of purpose.",material:"Dark timber, stone, clay and natural textiles",image:atelier,detail:atelierDetail},
];
const galleryItem=(p:Project):ListItemV3=>({id:p.id,title:p.title,caption:p.category+" · "+p.scope+" · illustrative concept",image:p.image,linkLabel:"View project",link:page(p.id)});
const projectItem=(p:Project):ListItemV3=>({id:p.id,title:p.title,category:p.category,description:p.copy,image:p.image,alternateImage:p.detail,link:page(p.id)});
const serviceRows:ListItemV3[]=[
 {id:"residential",title:"Residential Interiors",description:"Detailed spatial planning, material direction and considered furniture for private homes.",linkLabel:"Explore residential",link:anchor("services","in-residential")},
 {id:"hospitality",title:"Hospitality Design",description:"Atmospheric, memorable interior experiences for restaurants, cafés and boutique destinations.",linkLabel:"Explore hospitality",link:anchor("services","in-hospitality")},
 {id:"commercial",title:"Commercial Spaces",description:"Workplaces, showrooms and retail environments with a clear spatial identity.",linkLabel:"Explore commercial",link:anchor("services","in-commercial")},
 {id:"bespoke",title:"Bespoke Interiors",description:"Materials, lighting and crafted joinery tailored to the unique needs of each space.",linkLabel:"Explore bespoke",link:anchor("services","in-bespoke")},
];
function editorial(id:string,title:string,body:string,media:MediaAssetV3,side:"left"|"right",eyebrow:string,tone:"default"|"contrast"|"soft"="default",ctaLabel?:string,to?:LinkTargetV3):SectionInstanceV3 {
 return {id,type:"core.about",variant:"editorial-narrative",style:{tone,spacing:"roomy"},options:{mediaPosition:side,editorialLayout:"image-led",showEyebrow:true,showEyebrowRule:false,showCaption:false},
  data:{heading:title,body,eyebrow,media,...(ctaLabel?{ctaLabel}:{})},...(ctaLabel&&to?{buttons:{cta:link(to)}}:{}),elementMotion:{heading:"fade-up",media:side==="left"?"reveal-left":"reveal-right"}};
}
function centered(id:string,title:string,body:string,ctaLabel:string,target:LinkTargetV3):SectionInstanceV3{
 return {id,type:"core.hero",variant:"centered",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,density:"narrow"},data:{heading:title,body,primaryCtaLabel:ctaLabel},buttons:{primary:outline(target)}};
}
function framed(id:string,title:string,body:string,media:MediaAssetV3,eyebrow:string,ctaLabel:string,target:LinkTargetV3):SectionInstanceV3 {
 return {id,type:"core.hero",variant:"framed-cinematic",style:{spacing:"roomy"},options:{showEyebrow:true,frameSurface:"hairline"},data:{heading:title,body,media,eyebrow,primaryCtaLabel:ctaLabel},buttons:{primary:link(target)}};
}
function projectFeature(id:string,p:Project,beside:boolean,ctaLabel:string,target:LinkTargetV3,title=p.title):SectionInstanceV3 {
 return {id,type:"core.project",variant:"editorial-case-study",style:{spacing:"roomy"},options:{showDetails:true,showCaption:true,showEyebrow:true,splitLayout:beside,imageRatio:"landscape"},
 data:{heading:title,eyebrow:p.category+" · Concept project",description:p.copy,media:beside?p.detail:p.image,caption:"Original architectural visualization · illustrative concept",
 details:[{id:"where",label:"Location",value:p.location},{id:"year",label:"Year",value:"2026 · illustrative concept"},{id:"scope",label:"Scope",value:p.scope},{id:"material",label:"Materials",value:p.material}],ctaLabel},buttons:{cta:link(target)},elementMotion:{heading:"fade-up",media:"reveal-left"}};
}
function manifesto(id:string,heading:string,body:string,secondaryBody:string,tone:"default"|"contrast"|"soft"="soft"):SectionInstanceV3 {
 return {id,type:"core.about",variant:"manifesto",style:{tone,spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,alignment:"editorial-offset"},data:{heading,body,secondaryBody}};
}
function expertise(id:string):SectionInstanceV3{
 return {id,type:"core.services",variant:"editorial-index",style:{tone:"contrast",spacing:"roomy"},options:{showEyebrow:true,showEyebrowRule:false,showNumbers:true},data:{eyebrow:"Expertise",heading:"Spaces shaped\nby intention.",intro:"A considered approach to interiors, from the first spatial idea to its smallest detail.",items:serviceRows}};
}
function process(id:string):SectionInstanceV3{
 return {id,type:"core.process",variant:"numbered-journey",style:{tone:"contrast",spacing:"roomy"},options:{columns:4,showEyebrow:true,showIntro:true,showNumbers:true,showRule:false},
 data:{eyebrow:"Our process",heading:"From idea to atmosphere.",description:"An example of a transparent studio process, adaptable to the scope of a real project.",items:[{id:"listen",title:"Listen",description:"Understand the people, place and daily rituals."},{id:"explore",title:"Explore",description:"Shape the concept, planning and material direction."},{id:"refine",title:"Refine",description:"Resolve details, finishes and the design package."},{id:"realize",title:"Realise",description:"Coordinate the agreed design with the appointed specialists."}]},motion:"stagger"};
}
function invite(id:string,heading="Let’s shape\nyour space.",media?:MediaAssetV3):SectionInstanceV3{
 return {id,type:"core.cta",variant:media?"cinematic-invitation":"grand-statement",style:{tone:"default",spacing:"roomy"},options:{showEyebrow:false,...(media?{align:"left"}:{align:"left",showEyebrowRule:false})},
 data:{heading,body:"Tell us about the place you imagine and the way you want it to feel.",primaryCtaLabel:"Start a conversation",secondaryCtaLabel:"Explore projects",...(media?{media}:{})},buttons:{primary:solid(contact),secondary:outline(page("projects"))}};
}
const sideLinks:ListItemV3[]=[
 {id:"rail-projects",label:"Explore the project gallery",iconStyle:"collection",link:page("projects")},
 {id:"rail-studio",label:"Meet the studio",iconStyle:"info",link:page("studio")},
 {id:"rail-services",label:"Explore our services",iconStyle:"arrow",link:page("services")},
 {id:"rail-contact",label:"Enquire about a project",iconStyle:"message",link:contact},
];
const nav=[["Home","home"],["Projects","projects"],["Studio","studio"],["Contact","contact"]].map(([label,slug])=>({id:"nav-"+slug,label:label!,target:page(slug!)}));
const pages:PageDocumentV3[]=[
 {id:"page-home",slug:"/",title:"Home",kind:"home",chrome:{header:"overlay"},sections:[
  {id:"in-hero",type:"core.hero",variant:"editorial-overlap",options:{panelWidth:"reference",displayScale:"reference",panelTreatment:"charcoal",showNumeral:true,showGlow:true,showSideLinks:true,mobileComposition:"photo-led"},
   data:{headingPrefix:"Interior",heading:"Design",backgroundNumeral:"02",body:"Refined spaces for the way we live. An architectural approach to interiors, shaped through the interplay of light, honest materials and the quiet character of everyday life.",media:dining,primaryCtaLabel:"Read More",sideLinks},
   buttons:{primary:{style:"solid",shape:"square",size:"small",color:"custom",customColor:"#9F7D64",link:page("studio")}}},
  editorial("in-intro","An interior is more\nthan a room.","We imagine spaces that are both purposeful and deeply personal. From the first plan to the feel of a surface, our illustrative studio approach is grounded in thoughtful proportions, natural light and tactile materials.",atelier,"right","The studio","contrast","Discover our approach",page("studio")),
  {id:"in-selected",type:"core.gallery",variant:"curated-mosaic",style:{spacing:"roomy"},options:{editorialLayout:"feature-grid",showEyebrow:true,showEyebrowRule:false,showItemNumbers:true,showIntro:true,showCaptions:true,lightbox:true,galleryTransition:"fade",photoHover:"zoom"},data:{eyebrow:"Selected work",heading:"Rooms with a point of view.",intro:"Three original design concepts exploring distinct interior atmospheres. Illustrative portfolio.",items:projects.slice(1).map(galleryItem)},motion:"fade-up"},
  manifesto("in-philosophy","Quiet spaces.\nLasting presence.","Light, material and proportions are the foundations of the studio's design language. Every detail contributes to a coherent feeling rather than drawing attention to itself.","A belief in restraint, contrast and the tactile qualities of everyday surfaces.","soft"),
  expertise("in-expertise"),
  projectFeature("in-signature",projects[0]!,false,"Explore the concept",page("no-03")),
  process("in-process"),
  invite("in-invite","A space that feels\nlike you.",hospitality),
 ]},
 {id:"page-projects",slug:"/projects",title:"Projects",kind:"collection",sections:[
  framed("in-projects-hero","Selected interiors.","A curated portfolio of imagined residential, hospitality and commercial interior projects. Explore the ideas, materials and architectural moments.",residence,"Portfolio · concept work","View projects",anchor("projects","in-index")),
  {id:"in-index",type:"core.project",variant:"filter-rail",style:{tone:"contrast",spacing:"roomy"},options:{projectLayout:"grid",showFilter:true,photoHover:"zoom"},data:{eyebrow:"The collection",heading:"Space, material, light.",body:"Original illustrative designs by the fictional studio. Filter by the context that interests you.",allLabel:"All projects",items:projects.map(projectItem)}},
  invite("in-projects-invite"),
 ]},
 ...projects.map((p,i):PageDocumentV3=>({id:"page-"+p.id,slug:"/projects/"+p.id,title:p.title,kind:"detail",sections:[
  framed("in-"+p.id+"-hero",p.title,p.copy,p.image,p.category+" · Illustrative project","Explore the details",anchor(p.id,"in-"+p.id+"-story")),
  projectFeature("in-"+p.id+"-story",p,true,"Discuss a similar project",contact,"Design intent"),
  {id:"in-"+p.id+"-gallery",type:"core.gallery",variant:"curated-mosaic",style:{tone:"contrast",spacing:"roomy"},options:{editorialLayout:"staggered-grid",showEyebrow:false,showEyebrowRule:false,showCaptions:true,showItemNumbers:true,lightbox:true,galleryTransition:"fade",photoHover:"zoom"},
   data:{heading:"Closer to the details.",intro:"A full view and a detail crop from the same original architectural visualization.",items:[{id:"full",title:"The complete composition",image:p.image,caption:"Original illustrative interior"},{id:"detail",title:"Material and atmosphere",image:p.detail,caption:"Detail crop of the same concept"}]}},
  {id:"in-"+p.id+"-next",type:"core.cta",variant:"grand-statement",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:true,showEyebrowRule:false,align:"left"},data:{eyebrow:"Next project",heading:projects[(i+1)%projects.length]!.title,body:"Discover the next interior design concept.",primaryCtaLabel:"View next project",secondaryCtaLabel:"All projects"},buttons:{primary:solid(page(projects[(i+1)%projects.length]!.id)),secondary:outline(page("projects"))}},
 ]})),
 {id:"page-studio",slug:"/studio",title:"Studio",kind:"standard",sections:[
  framed("in-studio-hero","Design with intention.","An imagined independent interior architecture studio where material, light and everyday life inform every decision.",atelier,"The studio","Our philosophy",anchor("studio","in-studio-philosophy")),
  manifesto("in-studio-philosophy","Spaces that carry\na quiet confidence.","The design philosophy begins with listening. Rather than imposing an aesthetic, each concept considers what a space needs to become and the people who will inhabit it.","Materials are chosen for texture and feeling; light is treated as part of the architecture.","contrast"),
  editorial("in-materials","A language of materials.","Walnut, linen, stone and warm metal create a tactile balance. The imagined material library helps explore atmosphere, contrast and the experience of touch.",atelierDetail,"left","Materials & craftsmanship","default"),
  {id:"in-team",type:"core.team",variant:"editorial-portraits",style:{tone:"soft",spacing:"roomy"},options:{columns:3,showEyebrow:true,showIntro:true,showPhotos:false,showBio:true,showItemNumbers:true,showLinks:false},data:{eyebrow:"A collaborative practice",heading:"Different perspectives.\nOne considered approach.",intro:"Illustrative studio roles, not biographies of actual people. Replace them with your studio team and verified experience.",items:[{id:"creative",name:"Creative direction",role:"Example studio role",bio:"Overall concept and spatial identity."},{id:"interiors",name:"Interior design",role:"Example studio role",bio:"Planning, specification and design development."},{id:"materials",name:"Materials & lighting",role:"Example studio role",bio:"Tactile palettes, lighting and detail studies."}]}},
  process("in-studio-process"),invite("in-studio-invite","Explore a new perspective.",residence),
 ]},
 {id:"page-services",slug:"/services",title:"Services",kind:"standard",sections:[
  centered("in-services-hero","Considered from\nstart to finish.","A coherent interior architecture approach for private homes, hospitality venues, commercial environments and bespoke spaces.","Explore our expertise",anchor("services","in-residential")),
  editorial("in-residential","Residential Interiors","Reimagine living spaces with thoughtful planning, beautiful materials and furniture selected to fit real life.",residence,"left","01 / Residential","contrast","See residential concepts",page("alba-house")),
  editorial("in-hospitality","Hospitality Design","Shape welcoming spaces around how guests arrive, gather and remember a place.",hospitality,"right","02 / Hospitality","default","See hospitality concept",page("velvet-lounge")),
  editorial("in-commercial","Commercial Spaces","Design environments with spatial clarity, functional planning and a strong visual identity.",atelier,"left","03 / Commercial","contrast","See commercial concept",page("material-atelier")),
  editorial("in-bespoke","Bespoke Interiors","Explore crafted joinery, considered lighting and tailored materials through a coordinated design direction.",diningDetail,"right","04 / Bespoke","default","See material details",page("no-03")),
  process("in-services-process"),invite("in-services-invite"),
 ]},
 {id:"page-contact",slug:"/contact",title:"Contact",kind:"standard",sections:[
  centered("in-contact-title","Let’s begin with\na conversation.","Tell the studio about your project, your intended setting and what you hope to achieve.","Project enquiry",contact),
  {id:"in-directory",type:"core.contact",variant:"studio-directory",style:{tone:"contrast",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showAddress:true,showPhone:false,showEmail:true,showHours:false,showPhoto:true},data:{heading:"The studio.",body:"Illustrative studio contact information. Replace this address and email with the real business's details before publishing.",media:atelier}},
  {id:"in-enquiry",type:"core.contact",variant:"enquiry-card",style:{spacing:"roomy"},options:{cardWidth:"photo",inputStyle:"underline",showPhoneField:false,requirePhone:false},data:{heading:"Tell us about\nyour project.",body:"A space, a story, an idea. We would like to understand what you are imagining.",media:residence,nameLabel:"Your name",emailLabel:"Email",messageLabel:"Project details",submitLabel:"Preview enquiry",demoNotice:"This is a template preview. No enquiries are sent or appointments booked."}},
  {id:"in-faq",type:"core.faq",variant:"editorial-accordion",style:{tone:"soft",spacing:"roomy"},options:{photoAside:true,showEyebrow:false,showEyebrowRule:false,showItemNumbers:false},data:{heading:"A few useful details.",media:atelierDetail,caption:"Illustrative material study",items:[{id:"start",question:"How do we start a project?",answer:"Begin by describing your space, priorities and intended scope. The actual studio will confirm how consultations and proposals work."},{id:"regions",question:"Where can the studio work?",answer:"This is an illustrative website. Replace the sample location and service areas with the studio's verified details."},{id:"appointments",question:"Can I book a consultation online?",answer:"This is an enquiry preview, not a live booking system. A real business may configure a supported enquiry or external booking destination."}]}},
 ]},
];
export const INTEREO_BLUEPRINT:TemplateBlueprintV3={
 id:"intereo",version:1,name:"Intereo",industryCategory:"Interior Design & Interior Architecture",
 description:"Dark architectural editorial with a boundary-crossing serif hero, refined project portfolio, case studies, studio, services and enquiry.",
 defaultBrand:{name:"Intereo",email:"studio@intereo.example",phone:"",address:"Illustrative design studio · replace with actual address"},
 design:{theme:"dark",paletteId:"alabaster-bronze",fontPairingId:"fashion-editorial"},
 homePageId:"page-home",pages,
 chrome:{
  header:{id:"in-header",type:"core.header",variant:"floating-glass",options:{sticky:false,chromePresentation:"editorial-bar"},data:{utilityLinks:[{id:"browse",label:"Browse and filter projects",iconStyle:"search",link:page("projects")}]}},
  navigation:nav,
  footer:{id:"in-footer",type:"core.footer",variant:"monument-wordmark",style:{tone:"default"},options:{wideWordmark:true,showSocials:true,showContact:true,fadedTop:false},data:{summaryLabel:"Studio",linksLabel:"Explore",contactLabel:"Contact",summary:"A design concept celebrating light, material and the quiet distinction of considered interiors.",copyright:"© 2026 {{name}} · Illustrative studio and design concepts.",quickLinks:[...nav.map((n,i)=>({id:"foot-"+i,label:n.label,target:n.target})),{id:"foot-services",label:"Services",target:page("services")}]}}
 },
 pitchBindings:{
  headline:{pageId:"page-home",sectionId:"in-hero",fieldPath:"heading",label:"Oversized headline word"},
  headlinePrefix:{pageId:"page-home",sectionId:"in-hero",fieldPath:"headingPrefix",label:"Smaller headline line"},
  heroBody:{pageId:"page-home",sectionId:"in-hero",fieldPath:"body",label:"Studio introduction"},
  serviceOne:{pageId:"page-home",sectionId:"in-selected",fieldPath:"items[0].title",label:"First featured project"},
  serviceTwo:{pageId:"page-home",sectionId:"in-selected",fieldPath:"items[1].title",label:"Second featured project"},
  serviceThree:{pageId:"page-home",sectionId:"in-selected",fieldPath:"items[2].title",label:"Third featured project"},
 },
};
