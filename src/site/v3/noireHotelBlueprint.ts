// NOIRÉ is an original illustrative contemporary luxury-hotel concept built on the shared V3 engine.
import type { LinkTargetV3, MediaAssetV3, ListItemV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page=(slug:string):LinkTargetV3=>({type:"page",value:`page-${slug}`});
const anchor=(slug:string,id:string):LinkTargetV3=>({type:"section",pageId:`page-${slug}`,value:id});
const photo=(file:string,alt:string,x=.5,y=.5):MediaAssetV3=>({url:`/v3-assets-responsive/solenne/${file}-1280w.webp`,alt,focalPoint:{x,y},responsive:{tablet:{url:`/v3-assets-responsive/solenne/${file}-1024w.webp`,focalPoint:{x,y}},mobile:{url:`/v3-assets-responsive/solenne/${file}-480w.webp`,focalPoint:{x,y}}}});
const hero:MediaAssetV3={url:"/v3-assets-responsive/heroes/canvas-hospitality-1280w.webp",alt:"Illustrative contemporary luxury hospitality interior with warm architectural lighting and an intimate lounge atmosphere",focalPoint:{x:.66,y:.5},responsive:{tablet:{url:"/v3-assets-responsive/heroes/canvas-hospitality-768w.webp",focalPoint:{x:.65,y:.5}},mobile:{url:"/v3-assets-responsive/heroes/canvas-hospitality-480w.webp",focalPoint:{x:.63,y:.5}}}};
const suite=photo("suite-cove","Illustrative luxury guest suite with layered linen, warm stone and a quiet view",.6,.5);
const terrace=photo("suite-terrace","Illustrative private hotel terrace with refined outdoor lounge furniture",.55,.5);
const dining=photo("dining","Illustrative intimate hotel dining room with warm light and crafted table settings",.5,.5);
const wellness=photo("evening","Illustrative tranquil hotel wellness atmosphere with warm architectural lighting",.5,.5);
const lobby=photo("courtyard","Illustrative hotel arrival courtyard with sculptural architecture and warm light",.5,.5);
const coast=photo("coast","Illustrative destination landscape surrounding a luxury hotel",.55,.5);
const night=photo("evening","Illustrative luxury hotel exterior glowing at dusk",.55,.5);
const rooms:ListItemV3[]=[
{id:"noire-grand",title:"Grand Suite",description:"A generous private retreat, layered with tactile materials, considered details and a calm residential rhythm.",image:suite,capacity:"2 guests",configuration:"King bed",area:"58 m²",amenities:"Separate lounge\nMarble bathroom\nEvening turndown",linkLabel:"Enquire about this suite",link:page("contact")},
{id:"noire-signature",title:"Signature Suite",description:"An expressive suite with a generous living area and a composed view across the hotel.",image:terrace,capacity:"2 guests",configuration:"King bed",area:"72 m²",amenities:"Private terrace\nDeep soaking tub\nPersonal host",linkLabel:"Enquire about this suite",link:page("contact")},
{id:"noire-residence",title:"The Residence",description:"A secluded stay designed for longer visits, private moments and unhurried gatherings.",image:lobby,capacity:"4 guests",configuration:"Two bedrooms",area:"118 m²",amenities:"Private living room\nDining space\nDedicated host",linkLabel:"Enquire about this stay",link:page("contact")}
];
const experiences:ListItemV3[]=[
{id:"dining",title:"A table after dark",description:"A considered dining experience shaped by seasonal ingredients, thoughtful service and a sense of occasion.",image:dining,link:page("dining")},
{id:"wellness",title:"The art of unwinding",description:"A restorative pause with quiet spaces, attentive rituals and room to reset.",image:wellness,link:page("wellness")},
{id:"destination",title:"Beyond the ordinary",description:"Discover the character, culture and hidden corners of the destination.",image:coast,link:page("experiences")}
];
const gallery:ListItemV3[]=[
{id:"g1",title:"The arrival",caption:"A first impression in warm light.",image:lobby},
{id:"g2",title:"A private retreat",caption:"Quiet details and considered comfort.",image:suite},
{id:"g3",title:"At the table",caption:"An evening made to linger.",image:dining},
{id:"g4",title:"A slower rhythm",caption:"Space to pause and restore.",image:wellness},
{id:"g5",title:"The view beyond",caption:"A destination worth discovering.",image:coast},
{id:"g6",title:"After sunset",caption:"The hotel as evening arrives.",image:night}
];
const link=(to:LinkTargetV3)=>({style:"link" as const,shape:"square" as const,size:"medium" as const,icon:{name:"arrow-right" as const,position:"right" as const},link:to});
const solid=(to:LinkTargetV3)=>({style:"solid" as const,shape:"square" as const,size:"large" as const,link:to});
const editorial=(id:string,eyebrow:string,heading:string,body:string,media:MediaAssetV3,side:"left"|"right"="right",tone:"default"|"soft"|"contrast"="default"):SectionInstanceV3=>({id,type:"core.about",variant:"editorial-narrative",style:{tone,spacing:"roomy"},options:{mediaPosition:side,editorialLayout:"image-led",showEyebrow:true,showEyebrowRule:false,showCaption:false},data:{eyebrow,heading,body,media},elementMotion:{heading:"fade-up",media:side==="left"?"reveal-left":"reveal-right"}});
const invite=(id:string,heading:string,body:string,media:MediaAssetV3):SectionInstanceV3=>({id,type:"core.cta",variant:"cinematic-invitation",style:{tone:"contrast",spacing:"roomy"},options:{showEyebrow:false,align:"center"},data:{heading,body,media,primaryCtaLabel:"Plan your stay"},buttons:{primary:solid(page("contact"))},motion:"fade-in"});
const pages:PageDocumentV3[]=[
{id:"page-home",slug:"/",title:"Home",kind:"home",chrome:{header:"overlay"},sections:[
{id:"nr-hero",type:"core.hero",variant:"split-photo",style:{tone:"contrast",spacing:"roomy"},options:{mediaPosition:"right",showEyebrow:true,showEyebrowRule:false},data:{eyebrow:"A NEW EXPRESSION OF LUXURY",heading:"The art of\nexceptional\nliving.",body:"An intimate world of considered spaces, thoughtful rituals and quietly extraordinary hospitality.",primaryCtaLabel:"Discover the hotel",media:hero},buttons:{primary:solid(page("rooms"))}},
{id:"nr-intro",type:"core.about",variant:"manifesto",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:true,showEyebrowRule:false,alignment:"editorial-offset"},data:{eyebrow:"WELCOME TO NOIRÉ",heading:"A world apart.\nA feeling that stays.",body:"Beyond the expected, discover a contemporary hotel shaped by atmosphere, exceptional detail and the pleasure of being entirely present.",secondaryBody:"Every space has its own character. Every moment is an invitation to slow down and experience something considered."}},
{id:"nr-rooms",type:"core.project",variant:"offer-collection",style:{spacing:"roomy"},options:{offerLayout:"editorial",showIntro:true,showFacts:true,showAmenities:true,showRates:false},data:{eyebrow:"THE COLLECTION",heading:"A place to call your own.",description:"Three distinctive ways to stay, each designed around privacy, comfort and considered detail.",capacityLabel:"Guests",configurationLabel:"Bed",areaLabel:"Area",amenitiesLabel:"In your suite",items:rooms}},
editorial("nr-dining","01 / DINING","An evening, beautifully composed.","Seasonal ingredients, intimate surroundings and thoughtful hospitality come together in a dining experience made to be remembered.",dining,"left","soft"),
{id:"nr-experiences",type:"core.features",variant:"amenity-directory",style:{spacing:"roomy"},options:{amenityLayout:"directory"},data:{eyebrow:"THE NOIRÉ EXPERIENCE",heading:"More than a place to stay.",description:"Discover the thoughtful details and experiences that make each visit distinct.",media:lobby,items:[{id:"pool",category:"REST",title:"A quieter kind of wellness",description:"Restore your rhythm in spaces designed for calm."},{id:"service",category:"SERVICE",title:"Considered hospitality",description:"Attentive, intuitive service shaped around you."},{id:"moments",category:"DISCOVERY",title:"A sense of place",description:"Experiences that connect you with the destination."}]}},
editorial("nr-wellness","02 / WELLNESS","Find your own stillness.","A considered sanctuary for restoration, where gentle rituals and thoughtful surroundings invite you to pause.",wellness,"right"),
{id:"nr-gallery",type:"core.gallery",variant:"curated-mosaic",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showItemNumbers:false,showIntro:true,showCaptions:true,editorialLayout:"feature-grid",lightbox:true,galleryTransition:"fade",photoHover:"zoom"},data:{heading:"A closer look at the details.",intro:"A collection of moments, spaces and textures from the imagined world of Noiré.",items:gallery}},
invite("nr-invite","Your stay begins here.","Discover a more considered way to experience the destination.",night)
]},
{id:"page-rooms",slug:"/rooms",title:"Rooms & Suites",kind:"collection",sections:[
{id:"nr-rooms-hero",type:"core.hero",variant:"framed-cinematic",style:{spacing:"roomy"},options:{showEyebrow:true,frameSurface:"hairline"},data:{eyebrow:"ROOMS & SUITES",heading:"Space to settle into.",body:"Private spaces with a distinctive point of view, designed for a stay that feels entirely your own.",media:suite,primaryCtaLabel:"Explore the collection"},buttons:{primary:link(anchor("rooms","nr-room-list"))}},
{id:"nr-room-list",type:"core.project",variant:"offer-collection",style:{spacing:"roomy"},options:{offerLayout:"editorial",showIntro:true,showFacts:true,showAmenities:true,showRates:false},data:{eyebrow:"THE COLLECTION",heading:"Choose your atmosphere.",description:"Illustrative room categories and specifications. Actual facilities and availability are confirmed directly by the hotel.",capacityLabel:"Guests",configurationLabel:"Bed",areaLabel:"Area",amenitiesLabel:"In your suite",items:rooms}},
invite("nr-room-invite","Make room for something memorable.","Share your preferred dates and stay requirements.",terrace)
]},
{id:"page-dining",slug:"/dining",title:"Dining",kind:"standard",sections:[
{id:"nr-dining-hero",type:"core.hero",variant:"framed-cinematic",style:{spacing:"roomy"},options:{showEyebrow:true,frameSurface:"mat"},data:{eyebrow:"DINING AT NOIRÉ",heading:"The pleasure of gathering.",body:"A dining destination where considered flavours and an intimate atmosphere make time around the table feel special.",media:dining,primaryCtaLabel:"Explore the experience"},buttons:{primary:link(page("contact"))}},
editorial("nr-dining-story","THE TABLE","An experience shaped by detail.","A sample culinary story for a hotel restaurant, ready to be adapted with the real chef, menu and dining identity.",dining,"right","soft"),
invite("nr-dining-invite","A table is waiting.","Enquire about dining at the hotel.",night)
]},
{id:"page-wellness",slug:"/wellness",title:"Wellness",kind:"standard",sections:[
{id:"nr-wellness-hero",type:"core.hero",variant:"framed-cinematic",style:{spacing:"roomy"},options:{showEyebrow:true,frameSurface:"hairline"},data:{eyebrow:"WELLNESS & SPA",heading:"Return to your rhythm.",body:"A restorative collection of spaces and rituals, created for a quieter kind of luxury.",media:wellness,primaryCtaLabel:"Discover wellness"},buttons:{primary:link(page("contact"))}},
editorial("nr-wellness-story","A MOMENT TO PAUSE","The luxury of doing less.","A calm, sensory environment and considered experiences invite you to slow down and reconnect.",wellness,"left","soft"),
invite("nr-wellness-invite","Take a little time for yourself.","Ask us about the wellness experience.",lobby)
]},
{id:"page-experiences",slug:"/experiences",title:"Experiences",kind:"standard",sections:[
{id:"nr-exp-hero",type:"core.hero",variant:"framed-cinematic",style:{spacing:"roomy"},options:{showEyebrow:true,frameSurface:"mat"},data:{eyebrow:"BEYOND THE ROOM",heading:"Discover the extraordinary.",body:"Thoughtful experiences connect the hotel to its surroundings and give every stay a story of its own.",media:coast,primaryCtaLabel:"Explore experiences"},buttons:{primary:link(page("contact"))}},
{id:"nr-exp-list",type:"core.features",variant:"amenity-directory",style:{spacing:"roomy"},options:{amenityLayout:"directory"},data:{heading:"Moments worth remembering.",description:"A sample collection of experiences to be replaced with the hotel's actual offerings.",media:coast,items:[{id:"culture",category:"DISCOVER",title:"Local culture",description:"Explore the character and creativity of the destination."},{id:"private",category:"PRIVATE",title:"Made for you",description:"Considered moments shaped around individual interests."},{id:"celebrate",category:"CELEBRATE",title:"Special occasions",description:"Memorable settings for the moments that matter."}]}},
invite("nr-exp-invite","Make the most of every moment.","Let us help you plan a stay with meaning.",night)
]},
{id:"page-gallery",slug:"/gallery",title:"Gallery",kind:"standard",sections:[
{id:"nr-gallery-hero",type:"core.hero",variant:"centered",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:true,density:"narrow"},data:{eyebrow:"THE NOIRÉ WORLD",heading:"A study in atmosphere.",body:"Explore the spaces, textures and moments that shape the experience.",primaryCtaLabel:"Explore the hotel"},buttons:{primary:link(page("rooms"))}},
{id:"nr-gallery-mosaic",type:"core.gallery",variant:"curated-mosaic",style:{spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showItemNumbers:false,showIntro:true,showCaptions:true,editorialLayout:"feature-grid",lightbox:true,galleryTransition:"fade",photoHover:"zoom"},data:{heading:"Collected moments.",intro:"An illustrative gallery for the hotel's photography.",items:gallery}}
]},
{id:"page-location",slug:"/location",title:"Location",kind:"standard",sections:[
{id:"nr-location-hero",type:"core.hero",variant:"framed-cinematic",style:{spacing:"roomy"},options:{showEyebrow:true,frameSurface:"hairline"},data:{eyebrow:"THE DESTINATION",heading:"Somewhere worth discovering.",body:"A considered base from which to experience the destination. Replace this illustrative location story with the hotel's verified details.",media:coast,primaryCtaLabel:"Get in touch"},buttons:{primary:link(page("contact"))}},
editorial("nr-location-story","A SENSE OF PLACE","Connected to the destination.","Add the hotel's verified address, transport guidance and nearby points of interest here.",coast,"left","soft")
]},
{id:"page-contact",slug:"/contact",title:"Contact",kind:"standard",sections:[
{id:"nr-contact-hero",type:"core.hero",variant:"centered",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:true,density:"narrow"},data:{eyebrow:"CONTACT & ENQUIRIES",heading:"We look forward to welcoming you.",body:"Share your preferred dates and stay requirements. This illustrative form does not send enquiries or confirm reservations.",primaryCtaLabel:"Start an enquiry"},buttons:{primary:link(anchor("contact","nr-enquiry"))}},
{id:"nr-contact-details",type:"core.contact",variant:"studio-directory",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showPhoto:true,showAddress:true,showPhone:false,showHours:false},data:{heading:"Get in touch.",body:"Add the hotel's verified address, telephone number and contact details before publishing.",media:lobby,addressLabel:"Hotel address · to be completed",contactEmailLabel:"Reservations email"}},
{id:"nr-enquiry",type:"core.contact",variant:"enquiry-card",style:{spacing:"roomy"},options:{cardWidth:"photo",inputStyle:"underline",showPhoneField:false,requirePhone:false},data:{eyebrow:"YOUR STAY",heading:"Tell us what you have in mind.",body:"Share a few details about your preferred stay. This is a template preview only.",media:night,nameLabel:"Your name",emailLabel:"Email address",projectLabel:"Preferred dates (optional)",messageLabel:"Stay preferences",submitLabel:"Preview enquiry",demoNotice:"Template preview only. This form does not send enquiries, check availability or make reservations."}}
]}
];
export const NOIRE_HOTEL_BLUEPRINT:TemplateBlueprintV3={
id:"noire-hotel",version:1,name:"Noiré",industryCategory:"Luxury Hotel",
description:"A contemporary luxury hotel concept with a cinematic split hero, editorial suites, dining, wellness and destination storytelling.",
defaultBrand:{name:"Noiré",phone:"",email:"stay@noire.example",address:"Illustrative hotel location"},
design:{theme:"dark",paletteId:"midnight-luxury",fontPairingId:"luxury-atelier"},
homePageId:"page-home",
chrome:{
header:{id:"nr-header",type:"core.header",variant:"editorial-centered",options:{sticky:false,showDivider:false},data:{tagline:"A CONTEMPORARY LUXURY HOTEL",ctaLabel:"Plan your stay"},buttons:{cta:{style:"outline",shape:"square",size:"small",link:page("contact")}}},
footer:{id:"nr-footer",type:"core.footer",variant:"editorial-signature",style:{tone:"contrast"},options:{showSocials:false,showRules:false},data:{summary:"A contemporary luxury hotel · Illustrative concept",copyright:"© 2026 {{name}}. Illustrative template.",quickLinks:[["Rooms","rooms"],["Dining","dining"],["Wellness","wellness"],["Experiences","experiences"],["Contact","contact"]].map(([label,slug])=>({id:`foot-${slug}`,label:label!,target:page(slug!)}))}},
navigation:[["Home","home"],["Rooms","rooms"],["Dining","dining"],["Wellness","wellness"],["Experiences","experiences"],["Gallery","gallery"],["Location","location"],["Contact","contact"]].map(([label,slug])=>({id:`nav-${slug}`,label:label!,target:page(slug!)}))
},
pages,
pitchBindings:{
headline:{pageId:"page-home",sectionId:"nr-hero",fieldPath:"heading",label:"Hotel welcome headline"},
heroBody:{pageId:"page-home",sectionId:"nr-hero",fieldPath:"body",label:"Hotel introduction"},
serviceOne:{pageId:"page-rooms",sectionId:"nr-room-list",fieldPath:"items[0].title",label:"First room or suite"},
serviceTwo:{pageId:"page-rooms",sectionId:"nr-room-list",fieldPath:"items[1].title",label:"Second room or suite"},
serviceThree:{pageId:"page-rooms",sectionId:"nr-room-list",fieldPath:"items[2].title",label:"Third room or suite"}
}
};
