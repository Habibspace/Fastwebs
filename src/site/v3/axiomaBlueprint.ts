// AXIOMA assembles the shared V3 library; this blueprint has no renderer of its own.
import type { ButtonConfigV3, LinkTargetV3, ListItemV3, PageDocumentV3, TemplateBlueprintV3 } from "./types";

const photo=(name:string, alt:string, x=.5, y=.5)=>({url:`/v3-assets/axioma/${name}.webp`,alt,focalPoint:{x,y}});
const anchor=(value:string):LinkTargetV3=>({type:"section",value,pageId:"page-home"});
const page=(value:string):LinkTargetV3=>({type:"page",value:`page-${value}`});
const action=(link:LinkTargetV3,inverse=false):ButtonConfigV3=>({style:"solid",shape:"pill",size:"small",color:"custom",customColor:inverse?"#ffffff":"#191919", icon:{name:"external",position:"right"},link});
const consult=anchor("architecture-contact");

const imagery = {
  hero:photo("hero","Curving white concrete residence illuminated at blue hour",.55,.73),
  cut:photo("hero-cutout",""),
  studio:photo("studio","Monolithic concrete gallery and its reflection at dusk",.46,.49),
  aurora:photo("aurora","Curved modern residence with amber interior lights beneath a pink sky"),
  dune:photo("dune","Sculpted house with a reflecting pool in a sandstone landscape"),
  ridge:photo("ridge","Stacked rounded façades at the foot of a mountain"),
  interior:photo("interior","Curved ivory living room, with soft timber lighting and stone floors"),
  atrium:photo("atrium","Sunlit public atrium with an oval skylight and an indoor garden"),
  visualisation:photo("visualisation","Architectural three-dimensional model displayed on a studio monitor"),
  nova:photo("nova","Open office lounge with curved lighting and floor-to-ceiling glazing"),
  skyline:photo("skyline","Terracotta residential terraces with softly lit balconies and palms"),
  contact:photo("contact","Contemporary terraced buildings against a blue and peach evening sky",.55,.65),
};
const projects = [
  {id:"aurora",title:"Aurora Residence",category:"House Design",description:"A hillside home with broad terraces and gently curving concrete volumes.",image:imagery.aurora},
  {id:"dune",title:"Dune House",category:"House Design",description:"An elliptical shelter set against a desert landscape and reflecting pool.",image:imagery.dune},
  {id:"ridge",title:"Private Residence “Horizon”",category:"House Design",description:"Layered living spaces frame expansive views across a mountain valley.",image:imagery.ridge},
  {id:"nova",title:"Office Space “Nova”",category:"Interior Design",description:"A light-filled workspace with a sculptural ceiling and planting throughout.",image:imagery.nova},
  {id:"skyline",title:"Residential Complex “Skyline”",category:"House Design",description:"Curved terraces give a residential complex the scale and warmth of a home.",image:imagery.skyline},
  {id:"atrium",title:"The Atrium",category:"Public Spaces",description:"An oval skylight brings the changing daylight into a public garden.",image:imagery.atrium},
  {id:"visualisation",title:"Studio Models",category:"3D Visualization",description:"Material and lighting studies bring a proposal into focus before construction.",image:imagery.visualisation},
] as const;
function card(id:string, showCategory=true):ListItemV3 {
  const p=projects.find(p=>p.id===id)!;
  return {id:p.id,title:p.title,description:p.description,image:p.image,...(showCategory ? {category:p.category} : {}),link:page(p.id)};
}
const services:ListItemV3[] = [
  {id:"house-design",title:"House Design",description:"Custom residences that respond to the site and to everyday life.",image:imagery.aurora},
  {id:"interior-design",title:"Interior Design",description:"Considered spaces shaped by texture, light and the way people move.",image:imagery.interior},
  {id:"public-spaces",title:"Public Spaces",description:"Inviting places that make room for the life of a neighbourhood.",image:imagery.atrium},
  {id:"3d-visualization",title:"3D Visualization",description:"See the atmosphere, materials and scale of a project before it is built.",image:imagery.visualisation},
];

const home:PageDocumentV3 = {
  id:"page-home",slug:"/",title:"Home",kind:"home",chrome:{header:"overlay"},sections:[
    {id:"architecture-hero",type:"core.hero",variant:"depth-layer",
      options:{framedComposition:true,showEyebrow:false,heroOverlay:"light",depthPosition:"high",wordScale:"monumental",confirmDepthPair:true,showArrival:true},
      data:{heading:"Close-to-design solutions for you.",body:"We design spaces that combine aesthetics and functionality.",primaryCtaLabel:"Consultation",media:imagery.hero,foreground:imagery.cut,
        metrics:[{id:"experience",value:"15+",label:"Years of architectural experience and innovation"},{id:"work",value:"549",label:"Projects imagined with care and precision"}]},
      buttons:{primary:action(consult,true)},buttonGroups:{actions:{align:"center"}},
    },
    {id:"architecture-about",type:"core.about",variant:"statement-rail",
      elementMotion:{heading:"fade-up",media:"reveal-right"},
      data:{eyebrow:"01 / About us",heading:"Who we are",highlight:"we are",body:"We are a forward-thinking team creating unique living spaces that blend modern design, comfort, innovation, and sustainability.",
        media:imagery.studio,tags:[{id:"beauty",label:"Beauty"},{id:"innovation",label:"Innovation"},{id:"practicality",label:"Practicality"}],ctaLabel:"Consultation",
        statement:"{{name}} combines cutting-edge technology with visionary design to set a new standard in architecture. Our bold and unconventional approach redefines how people imagine spaces, elevating comfort, functionality, and aesthetics into one seamless experience.",
        statementHighlight:"to set a new standard in architecture.",items:["aurora","dune","ridge","skyline"].map(id=>card(id,false))},
      buttons:{cta:action(consult)},
    },
    {id:"architecture-services",type:"core.services",variant:"image-rail", motion:"fade-up",
      data:{eyebrow:"02 / Services",heading:"From idea to\nfinal product",highlight:"idea to",secondaryBody:"From private residences to public spaces, we bring ideas to life that make living more comfortable, blending innovation with timeless design to create inspiring environments that truly connect and endure.",ctaLabel:"Consultation",items:services},
      buttons:{cta:action(consult,true)},
    },
    {id:"architecture-projects",type:"core.project",variant:"filter-rail",
      data:{eyebrow:"03 / Portfolio",heading:"Projects where modern aesthetics meet functionality",highlight:"where modern aesthetics",allLabel:"All",items:["ridge","nova","skyline","atrium","visualisation"].map(id=>card(id))},
    },
    {id:"architecture-contact",type:"core.contact",variant:"enquiry-card",
      options:{cardWidth:"scenic",showPhoneField:false,inputStyle:"underline"},
      data:{eyebrow:"04 / Contact",heading:"Let’s build\ntogether",highlight:"together",body:"Contact us to discuss your ideas and bring them to life, creating a unique space designed for your future.",
        media:imagery.contact,nameLabel:"Your name",emailLabel:"Email",projectLabel:"Project information",messageLabel:"How can we help?",submitLabel:"Send message",demoNotice:"Preview form. No messages are sent."},
    },
  ],
};

const casePages:PageDocumentV3[]=projects.map(item=>({
  id:`page-${item.id}`,slug:`/projects/${item.id}`,title:item.title,kind:"detail",sections:[
    {id:`case-${item.id}`,type:"core.project",variant:"editorial-case-study",style:{spacing:"roomy"},options:{showDetails:false,showCaption:false,splitLayout:true},
      data:{eyebrow:item.category,heading:item.title,description:item.description,media:item.image,ctaLabel:"All projects"},
      buttons:{cta:action(anchor("architecture-projects"))}},
  ],
}));
const privacyPages:PageDocumentV3[] = ["privacy","terms"].map(key=>{
  const title=key==="privacy"?"Privacy policy":"Terms of use";
  return {id:`page-${key}`,slug:`/${key}`,title,kind:"detail",chrome:{footer:"minimal"},sections:[{
    id:`legal-${key}`,type:"core.legal",variant:"standard",options:{showEyebrow:false,showEyebrowRule:false},
    data:{heading:title,lastUpdated:"December 2026",intro:"This is a sample page for a demonstration website.",reviewNote:"Replace this sample with the studio’s reviewed policy before publishing.",
      clauses:[{id:"sample",heading:"About this preview",body:"This demonstration does not transmit contact or newsletter submissions."}]},
  }]};
});
const nav=[{id:"nav-home",label:"Home",target:page("home")},...[["about","About us"],["services","Services"],["projects","Portfolio"],["contact","Contact"]].map(([id,label])=>({id:`nav-${id}`,label,target:anchor(`architecture-${id}`)}))];

export const AXIOMA_BLUEPRINT:TemplateBlueprintV3 = {
  id:"axioma",version:1,name:"AXIOMA",description:"Architectural editorial design with layered photography, project filters and a scenic enquiry panel.",industryCategory:"Architecture & Interiors",
  defaultBrand:{name:"AXIOMA",phone:"+1 (415) 555-0147",email:"studio@axioma.example",logo:{url:"/v3-assets/axioma/mark.svg",alt:"AXIOMA"},logoMode:"image"},
  design:{theme:"light",paletteId:"porcelain-gold",fontPairingId:"swiss-grotesk"},
  homePageId:"page-home",pages:[home,...casePages,...privacyPages],
  chrome:{
    navigation:nav,
    header:{id:"architecture-header",type:"core.header",variant:"minimal",options:{sticky:false,pillNavigation:true,mobileToggleStyle:"minimal"},data:{ctaLabel:"Consultation"},buttons:{cta:action(consult,true)}},
    footer:{id:"architecture-footer",type:"core.footer",variant:"monument-wordmark",options:{fadedTop:true,showContact:true,showSocials:true},data:{
      newsletterHeading:"Be among the first to explore our future.",copyright:"© {{name}}. All rights reserved.",
      quickLinks:nav.map((l,i)=>({...l,id:`footer-${i+1}`})),privacyLabel:"Privacy Policy",privacyLink:page("privacy"),termsLabel:"Terms of Use",termsLink:page("terms"),
    }},
  },
  pitchBindings:{
    headline:{pageId:"page-home",sectionId:"architecture-hero",fieldPath:"heading",label:"Hero headline"},
    heroBody:{pageId:"page-home",sectionId:"architecture-hero",fieldPath:"body",label:"Hero introduction"},
    serviceOne:{pageId:"page-home",sectionId:"architecture-services",fieldPath:"items[0].title",label:"First service"},
    serviceTwo:{pageId:"page-home",sectionId:"architecture-services",fieldPath:"items[1].title",label:"Second service"},
    serviceThree:{pageId:"page-home",sectionId:"architecture-services",fieldPath:"items[2].title",label:"Third service"},
  },
};
