// NOCTIS art direction and sample content. All rendering is supplied by the shared V3 registry.
import type { ButtonConfigV3, LinkTargetV3, MediaAssetV3, TemplateBlueprintV3 } from "./types";
const image = (file:string, alt:string, x=.5, y=.5):MediaAssetV3 => ({url:`/v3-assets/noctis/${file}.webp`,alt,focalPoint:{x,y}});
const poster=image("hero","A series of concrete portals at blue hour",.52,.52);
const filmPoster=image("city-opens","Closed subway doors at the far end of a blue-toned carriage");
const studio=image("studio","Soft evening light across a sculptural concrete studio");
const projects=[
  {id:"threshold", title:"The Threshold", category:"Civic architecture", description:"A public passage that gives an ordinary crossing the gravity of an arrival.", image:image("project-1","A monumental concrete building with a dramatic opening")},
  {id:"quiet-court", title:"Quiet Court", category:"Interiors", description:"A sheltered room for retreat, turning a narrow opening into a daily encounter with light.", image:image("project-2","An architectural interior shaped by daylight and deep shadow")},
  {id:"night-commons", title:"Night Commons", category:"Urban design", description:"An after-hours civic landscape, designed to feel open without becoming overlit.", image:image("project-3","A contemporary civic place in the cool light of evening")},
];
const area=(value:string):LinkTargetV3=>({type:"section",value,pageId:"page-home"});
const button=(link:LinkTargetV3):ButtonConfigV3=>({style:"outline",shape:"square",size:"medium",link,icon:{name:"arrow-right",position:"right"}});
const navigation=[{id:"nav-studio",label:"Studio",target:area("noctis-studio")},{id:"nav-work",label:"Work",target:area("noctis-work")},
  {id:"nav-expertise",label:"Expertise",target:area("noctis-expertise")},{id:"nav-contact",label:"Contact",target:area("noctis-contact")}];
export const NOCTIS_BLUEPRINT:TemplateBlueprintV3={
  id:"noctis",version:1,name:"NOCTIS",industryCategory:"Architecture & Urban Design",
  description:"A cinematic architecture studio with a native scroll-driven film and a quieter editorial project index.",
  defaultBrand:{name:"NOCTIS",email:"studio@noctis.example",phone:"+1 (415) 555-0148"},
  design:{theme:"dark",paletteId:"steel-alabaster",fontPairingId:"swiss-grotesk"},
  homePageId:"page-home",
  chrome:{
    navigation,
    header:{id:"noctis-header",type:"core.header",variant:"minimal",options:{sticky:false,mobileToggleStyle:"minimal"},data:{}},
    footer:{id:"noctis-footer",type:"core.footer",variant:"editorial-signature",options:{showRules:false,showSocials:true},
      data:{summary:"Independent architecture, interiors and urban design. Working across scales, with a curiosity for the life between buildings.",
        copyright:"© {{name}}. All rights reserved.",quickLinks:navigation.map(n=>({...n,id:`footer-${n.id}`}))}},
  },
  pages:[{id:"page-home",slug:"/",title:"Home",kind:"home",chrome:{header:"overlay"},sections:[
    {id:"noctis-hero",type:"core.hero",variant:"cinematic-video",options:{scrubVideo:true,showProgress:true,contentAlign:"center"},
      data:{heading:"THE CITY OPENS",closingTagline:"Every door in the city is already open.",
        media:filmPoster,videoUrl:"/v3-assets/noctis/city-opens.mp4"}},
    {id:"noctis-studio",type:"core.about",variant:"editorial-narrative",style:{tone:"contrast",spacing:"roomy"},
      options:{showEyebrow:true,showEyebrowRule:false,showCaption:false,mediaPosition:"right"},elementMotion:{heading:"fade-up",media:"reveal-right"},
      data:{eyebrow:"01 / The studio",heading:"We work with what a place already knows.",body:"An entry worn smooth. A room that gathers warmth. A route people make without asking. We begin with these small clues, then draw the space that could hold them.",
        secondaryBody:"{{name}} is an independent practice working between architecture, interiors and the public realm. Our work is concerned less with spectacle than with what stays useful, beautiful and open over time.",media:studio}},
    {id:"noctis-work",type:"core.articles",variant:"editorial-grid",style:{spacing:"roomy"},motion:"fade-up",
      options:{showEyebrow:true,showEyebrowRule:false,showFilter:false,featureFirst:true,columns:2},
      data:{eyebrow:"02 / Selected work",heading:"Three ways to make room.",intro:"Concept studies across the civic, domestic and collective scales.",
        items:projects.map((p,i)=>({id:p.id,title:p.title,category:p.category,date:`Study 0${i+1}`,excerpt:p.description,image:p.image}))}},
    {id:"noctis-expertise",type:"core.services",variant:"editorial-index",style:{tone:"contrast",spacing:"roomy"},
      options:{showEyebrow:true,showEyebrowRule:false,showNumbers:true},
      data:{eyebrow:"03 / Expertise",heading:"From room to city.",items:[
        {id:"architecture",title:"Architecture",description:"New buildings and patient adaptations, rooted in the site and the life that will fill them."},
        {id:"interiors",title:"Interiors",description:"Rooms defined by touch, shifting light and the way one moves from threshold to threshold."},
        {id:"urban",title:"Urban design",description:"Public spaces and long-term frameworks that leave room for more than one way of living."},
      ]}},
    {id:"noctis-process",type:"core.process",variant:"numbered-journey",style:{spacing:"roomy"},motion:"stagger",
      options:{columns:3,showRule:false,showNumbers:true},data:{eyebrow:"04 / How we work",heading:"Look. Test. Refine.",description:"Our process makes design decisions visible and invites different voices into the room before anything is fixed.",
        items:[{id:"observe",title:"Read the place",description:"Walk it at different hours. Listen to the people who use it. Draw what the survey misses."},
          {id:"test",title:"Build a question",description:"Test options at the scale of a hand, a room and a street. Let the trade-offs become legible."},
          {id:"refine",title:"Make it hold",description:"Refine the details that matter, from weather and maintenance to the simple pleasure of entering."}]}},
    {id:"noctis-contact",type:"core.cta",variant:"cinematic-invitation",options:{align:"left",showEyebrow:true},
      data:{eyebrow:"05 / New work",heading:"Start with a conversation.",body:"Tell us what you’re imagining, what’s already there, and what you’d like to change. {{email}} · {{phone}}",
        media:poster,primaryCtaLabel:"Get in touch"},
      buttons:{primary:button(area("noctis-details"))}},
    {id:"noctis-details",type:"core.contact",variant:"studio-directory",options:{showEyebrow:false,showEyebrowRule:false,showPhoto:false,showAddress:false,showHours:false},
      data:{heading:"Studio details",contactRows:[{id:"email",source:"email",label:"Email"},{id:"phone",source:"phone",label:"Telephone"}]}},
  ]}],
  pitchBindings:{
    headline:{pageId:"page-home",sectionId:"noctis-hero",fieldPath:"heading",label:"Opening headline"},
    heroBody:{pageId:"page-home",sectionId:"noctis-hero",fieldPath:"closingTagline",label:"Closing tagline"},
    serviceOne:{pageId:"page-home",sectionId:"noctis-expertise",fieldPath:"items[0].title",label:"First service"},
    serviceTwo:{pageId:"page-home",sectionId:"noctis-expertise",fieldPath:"items[1].title",label:"Second service"},
    serviceThree:{pageId:"page-home",sectionId:"noctis-expertise",fieldPath:"items[2].title",label:"Third service"},
  },
};
