// Original VYRA campaign, using reusable V3 sections. All names, programmes and prices are illustrative.
import type { ButtonConfigV3, LinkTargetV3, ListItemV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page = (slug: string): LinkTargetV3 => ({ type: "page", value: `page-${slug}` });
const anchor = (slug: string, section: string): LinkTargetV3 => ({ type: "section", value: section, pageId: `page-${slug}` });
const photo = (name: string, alt: string, x=.5, y=.5): MediaAssetV3 => ({
  url: `/v3-assets/vyra/${name}.webp`, alt, focalPoint:{x,y},
  responsive:{tablet:{focalPoint:{x,y}},mobile:{focalPoint:{x,y}}},
});
const hero=photo("hero","Stock athletic photograph of a woman training with a barbell in dramatic light",.57,.43);
hero.responsive={ tablet:{focalPoint:{x:.57,y:.42}},mobile:{url:"/v3-assets/vyra/hero-mobile.webp",focalPoint:{x:.5,y:.45}} };
const strength=photo("strength","Stock photograph of an athlete performing a barbell squat",.61,.56);
const conditioning=photo("conditioning","Monochrome stock photograph of an athlete training with battle ropes",.47,.57);
const mobility=photo("mobility","Stock athletic photograph of a man stretching on the gym floor",.56,.54);
const studio=photo("studio","Stock photograph of an empty industrial fitness studio with natural light",.5,.49);
const equipment=photo("equipment","A barbell on an industrial gym floor in directional light",.44,.6);
const coaching=photo("coaching","Monochrome stock photograph of an illustrative coaching conversation",.58,.51);
const portraitStrength=photo("portrait-strength","Stock portrait for an illustrative strength coach profile; not actual staff",.5,.3);
const portraitMovement=photo("portrait-movement","Stock portrait for an illustrative movement coach profile; not actual staff",.5,.33);
const portraitConditioning=photo("portrait-conditioning","Stock photograph of an athlete practising ropes; not actual staff",.5,.42);
const teamImage=photo("conditioning-team","Stock photograph of an athlete practising ropes with guidance",.55,.48);

const solid=(to:LinkTargetV3):ButtonConfigV3=>({style:"solid",shape:"square",size:"large",color:"accent",icon:{name:"arrow-right",position:"right"},link:to});
const link=(to:LinkTargetV3):ButtonConfigV3=>({style:"link",shape:"square",size:"medium",icon:{name:"arrow-right",position:"right"},link:to});
const outline=(to:LinkTargetV3):ButtonConfigV3=>({style:"outline",shape:"square",size:"large",link:to});
const enquiry=anchor("studio","vy-enquiry");
const directoryTarget=anchor("classes","vy-class-list");

const classRows:ListItemV3[]=[
 {id:"class-strength",recordKey:"strength-foundations",title:"Strength Foundations",category:"Strength",level:"All levels",duration:"50 min",instructor:"Strength coaching team",description:"A considered introduction to lifting. Practice the fundamental patterns, explore loading at your pace and build confidence through technique.",image:strength,linkLabel:"View programme",link:page("schedule")},
 {id:"class-engine",recordKey:"engine",title:"Engine",category:"Conditioning",level:"Intermediate",duration:"45 min",instructor:"Conditioning coaching team",description:"Intervals of focused work and recovery using simple athletic movements. Intensity is adaptable; technique comes first.",image:conditioning,linkLabel:"View programme",link:page("schedule")},
 {id:"class-flow",recordKey:"mobility-flow",title:"Mobility Flow",category:"Movement",level:"All levels",duration:"40 min",instructor:"Movement coaching team",description:"An unhurried session to explore control, breathing and range of movement, with practical options to suit different abilities.",image:mobility,linkLabel:"View programme",link:page("schedule")},
 {id:"class-lift",recordKey:"lift-lab",title:"Lift Lab",category:"Strength",level:"Intermediate",duration:"60 min",instructor:"Strength coaching team",description:"A technique-focused session exploring barbell patterns, deliberate practice and individual progress.",image:equipment,linkLabel:"View programme",link:page("schedule")},
];
const scheduleRows:ListItemV3[]=[
 ["Monday","06:30",0],["Monday","18:00",1],["Tuesday","07:15",2],["Tuesday","17:30",3],
 ["Wednesday","06:30",1],["Wednesday","18:30",0],["Thursday","07:15",2],["Thursday","18:00",3],
 ["Friday","06:30",0],["Friday","17:30",1],["Saturday","09:00",3],["Saturday","11:00",2],
].map(([day,time,index],i)=>{
 const {image: _image, ...facts}=classRows[Number(index)]!;
 return {...facts,id:`slot-${i+1}`,day:String(day),time:String(time),location:"Main floor",linkLabel:"Enquire",link:enquiry};
});
const disciplines:ListItemV3[]=[
 {id:"discipline-strength",title:"Strength.",description:"Build foundations. Develop control. Make each rep count.",image:strength,linkLabel:"Explore strength",link:directoryTarget},
 {id:"discipline-conditioning",title:"Conditioning.",description:"Find your engine with purposeful intervals and recovery.",image:conditioning,linkLabel:"Explore conditioning",link:directoryTarget},
 {id:"discipline-movement",title:"Movement.",description:"Move through more range, with awareness and intention.",image:mobility,linkLabel:"Explore movement",link:directoryTarget},
];
const roles:ListItemV3[]=[
 {id:"role-strength",name:"Strength coaching",role:"Example coach profile · Technique & load",bio:"An example of the profile section for a coach whose focus is deliberate strength practice. Replace with an actual instructor biography, credentials and consented portrait.",image:portraitStrength},
 {id:"role-conditioning",name:"Conditioning coaching",role:"Example coach profile · Athletic conditioning",bio:"An example instructor specialism: progressive intervals, group energy and appropriate intensity. Confirm the real trainer’s qualifications and experience before publication.",image:portraitConditioning},
 {id:"role-movement",name:"Movement coaching",role:"Example coach profile · Mobility & control",bio:"An example profile focusing on body awareness and controlled movement. Replace with the real instructor’s name, details and portrait.",image:portraitMovement},
];
const packages:ListItemV3[]=[
 {id:"plan-start",title:"First Session",price:"$25",priceSuffix:"/ session · sample",description:"An illustrative introduction for someone new to the studio.",features:"One guided class\nStudio orientation\nChoose your discipline",ctaLabel:"Ask about a trial",ctaLink:enquiry},
 {id:"plan-flex",title:"Train Flex",price:"$95",priceSuffix:"/ 4 sessions · sample",description:"An example flexible class pack built around your week.",features:"Four guided sessions\nMix training disciplines\nNo recurring payment in this demo",badge:"FLEXIBLE PACK",ctaLabel:"Enquire about Flex",ctaLink:enquiry},
 {id:"plan-consistent",title:"Train Consistent",price:"$145",priceSuffix:"/ month · sample",description:"An illustrative membership for a regular training routine.",features:"Eight guided classes per month\nProgramme guidance\nConfirm terms with the studio",ctaLabel:"Enquire about membership",ctaLink:enquiry},
];

function poster(id:string,heading:string,eyebrow:string,line1:string,line2:string):SectionInstanceV3 {
 return {id,type:"core.hero",variant:"poster-page-header",style:{tone:"contrast",spacing:"default"},data:{eyebrow,heading,metaLine1:line1,metaLine2:line2}};
}
function manifesto(id:string,heading:string,body:string,secondaryBody:string,ctaLabel?:string,target?:LinkTargetV3):SectionInstanceV3 {
 return {id,type:"core.about",variant:"manifesto",style:{spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,alignment:"asymmetric"},motion:"fade-up",data:{heading,body,secondaryBody,...(ctaLabel?{ctaLabel}:{})},...(target?{buttons:{cta:link(target)}}:{})};
}
function narrative(id:string,eyebrow:string,heading:string,body:string,media:MediaAssetV3, side:"left"|"right",tone:"default"|"contrast"|"soft"="default",ctaLabel?:string,target?:LinkTargetV3):SectionInstanceV3 {
 return {id,type:"core.about",variant:"editorial-narrative",style:{spacing:"roomy",tone},options:{mediaPosition:side,editorialLayout:"image-led",showEyebrowRule:false,showCaption:false},elementMotion:{heading:"fade-up",media:side==="left"?"reveal-left":"reveal-right"},data:{eyebrow,heading,body,media,...(ctaLabel?{ctaLabel}:{})},...(target?{buttons:{cta:link(target)}}:{})};
}
function invitation(id:string,heading:string,body:string,media?:MediaAssetV3):SectionInstanceV3 {
 return {id,type:"core.cta",variant:media?"cinematic-invitation":"grand-statement",style:{tone:"contrast",spacing:"roomy"},options:{showEyebrow:false,...(media?{align:"left"}:{showEyebrowRule:false,align:"left"})},data:{heading,body,...(media?{media}:{}),primaryCtaLabel:"Start with a conversation",secondaryCtaLabel:"Explore classes"},buttons:{primary:solid(enquiry),secondary:outline(page("classes"))}};
}
function timetable(id:string,heading:string,description:string,items:ListItemV3[],directory:boolean,notice:string):SectionInstanceV3 {
 return {id,type:"core.process",variant:"timetable",style:{spacing:"roomy",tone:directory?"default":"soft"},options:{scheduleLayout:directory?"directory":"weekly",showDayFilter:!directory,showInstructor:true,showLocation:!directory,showDescriptions:directory},data:{heading,description,notice,allLabel:"All days",unscheduledLabel:"Day to be confirmed",emptyLabel:"No sessions listed. Contact the studio for more information.",items}};
}
function gallery(id:string,heading:string,items:ListItemV3[]):SectionInstanceV3 {
 return {id,type:"core.gallery",variant:"curated-mosaic",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showItemNumbers:false,showIntro:false,showCaptions:true,editorialLayout:"feature-grid",lightbox:true,galleryTransition:"fade",photoHover:"zoom"},data:{heading,items},motion:"fade-up"};
}
const plates:ListItemV3[]=[
 {id:"plate-weight",title:"The work",caption:"Detail study · weights and texture",image:equipment},
 {id:"plate-rope",title:"The rhythm",caption:"Illustrative training photograph",image:teamImage},
 {id:"plate-room",title:"The setting",caption:"Illustrative studio interior, not a real VYRA facility",image:studio},
 {id:"plate-reset",title:"The reset",caption:"Illustrative movement photograph",image:mobility},
];

const pages:PageDocumentV3[]=[
 {id:"page-home",slug:"/",title:"Home",kind:"home",sections:[
  {id:"vy-hero",type:"core.hero",variant:"campaign-poster",style:{tone:"contrast",spacing:"default"},options:{mediaSide:"right",accentLines:true,uppercase:true,showEyebrow:true},data:{eyebrow:"MOVEMENT & PERFORMANCE STUDIO",heading:"BUILT FOR\nMOVEMENT.",body:"Strength. Conditioning. Control. Train with purpose, at your pace.",media:hero,caption:"01 / THE ART OF SHOWING UP · ILLUSTRATIVE IMAGE",primaryCtaLabel:"Find your first session",secondaryCtaLabel:"View the schedule"},buttons:{primary:solid(page("classes")),secondary:outline(page("schedule"))}},
  manifesto("vy-intro","THE WORK\nIS WORTH IT.","Training is a practice, not a performance for other people. Learn the patterns, build the habit and discover what moving with intention feels like.","VYRA is an illustrative boutique studio concept. The programme, prices and trainer profiles are examples; the photographs are licensed stock imagery."),
  {id:"vy-disciplines",type:"core.services",variant:"visual-portfolio",style:{tone:"contrast",spacing:"roomy"},options:{layoutStyle:"asymmetric-lead",aspectRatio:"portrait",showEyebrow:true,showEyebrowRule:false,showItemNumbers:true},data:{eyebrow:"01 / THE DISCIPLINES",heading:"THREE WAYS\nTO MOVE.",intro:"Find a direction that meets you where you are.",items:disciplines},motion:"fade-up"},
  timetable("vy-featured","YOUR FIRST SESSION.","Start with a foundation or find a fresh challenge.",classRows.slice(0,2).map(({image:_image,...row})=>({...row,linkLabel:"View classes",link:directoryTarget})),true,"Illustrative classes; no live spaces or availability."),
  narrative("vy-philosophy","02 / OUR APPROACH","FORM FIRST.\nEFFORT SECOND.","The studio concept puts progressive practice ahead of ego. Intentional coaching, adaptable movement and the room to find your own starting point.",equipment,"right","soft","Explore the studio",page("studio")),
  {id:"vy-coach-intro",type:"core.project",variant:"editorial-case-study",style:{spacing:"roomy"},options:{imageRatio:"wide",showDetails:false,splitLayout:false,showEyebrow:true,showCaption:true},data:{eyebrow:"03 / THE PEOPLE",heading:"COACHING,\nNOT COMPETITION.",description:"A clear cue, an appropriate option, a thoughtful next step. Meet the example coaching disciplines and see how the profile directory works.",media:coaching,caption:"Illustrative stock photography. The people pictured are not VYRA staff.",ctaLabel:"Explore coaching profiles"},buttons:{cta:link(page("coaches"))},motion:"editorial-image-first"},
  manifesto("vy-membership-preview","MAKE IT\nA HABIT.","Find a way to fit intentional movement into your week. Browse example single-session, flexible pack and regular programme options.","Packages are demonstration pricing only. No payment or membership purchase takes place here.","View membership options",page("membership")),
  gallery("vy-home-gallery","IN THE DETAILS.",plates.slice(0,3)),
  invitation("vy-home-close","YOUR PACE.\nYOUR MOVE.","Choose the class that suits you and tell the studio what you want to work on.",teamImage),
 ]},
 {id:"page-classes",slug:"/classes",title:"Classes",kind:"collection",sections:[
  poster("vy-classes-hero","TRAIN WITH INTENT.","THE CLASS DIRECTORY","STRENGTH / CONDITIONING / MOVEMENT","A PLACE TO START"),
  timetable("vy-class-list","FIND YOUR SESSION.","A considered programme of training disciplines. Each entry includes the intended level, duration and focus.",classRows,true,"Illustrative class descriptions and coaching roles. Confirm actual class details with the studio."),
  narrative("vy-first-visit","FIRST TIME HERE?","START WHERE\nYOU ARE.","Tell the coach what is new to you and what feels comfortable. The programme is designed as an example of how different levels and movement options can be explained.",teamImage,"left","soft","See the weekly programme",page("schedule")),
  invitation("vy-classes-close","THE NEXT REP\nSTARTS HERE.","Have a question about the class format? Get in touch."),
 ]},
 {id:"page-schedule",slug:"/schedule",title:"Schedule",kind:"standard",sections:[
  poster("vy-schedule-hero","MAKE THE TIME.","THE WEEKLY PROGRAMME","ILLUSTRATIVE TIMETABLE","FIND YOUR TRAINING WINDOW"),
  timetable("vy-schedule","THE WEEK AT A GLANCE.","Choose a day to see its sessions. The order reflects an example training week.",scheduleRows,false,"Sample weekly programme only. Times and instructors are illustrative; this is not live availability or a reservation system."),
  manifesto("vy-schedule-note","A ROUTINE\nTHAT FITS.","A regular time for movement can make the week easier to navigate. Choose one of the illustrative sessions or explore the training formats.","Schedule details are editorial. Confirm the actual timetable directly with the studio.","Explore classes",page("classes")),
  invitation("vy-schedule-close","READY WHEN\nYOU ARE.","Ask about a first session or the right training format."),
 ]},
 {id:"page-coaches",slug:"/coaches",title:"Coaches",kind:"collection",sections:[
  poster("vy-coaches-hero","THE PEOPLE\nBEHIND THE WORK.","COACHING PROFILES","ILLUSTRATIVE ROLES","NO REAL STAFF CLAIMS"),
  {id:"vy-coach-list",type:"core.team",variant:"editorial-portraits",style:{spacing:"roomy"},options:{columns:3,showEyebrow:false,showIntro:true,showPhotos:true,showBio:true,showItemNumbers:true,showLinks:false,aspectRatio:"tall"},data:{heading:"COACHING DISCIPLINES.",intro:"Illustrative profile layouts. All photographs show stock models or athletes, not actual VYRA employees. Replace them with permissioned team images and verified profiles before using this site for a real studio.",items:roles},motion:"fade-up"},
  narrative("vy-coach-method","THE PROCESS","CUES THAT\nMAKE SENSE.","Good coaching translates complex movement into clear, actionable steps. This example page gives a studio space to explain its approach and describe the actual qualifications of its team.",coaching,"right","contrast","See the classes",page("classes")),
  invitation("vy-coaches-close","MEET YOUR\nSTARTING POINT.","Share your experience and what you would like to explore."),
 ]},
 {id:"page-membership",slug:"/membership",title:"Membership",kind:"standard",sections:[
  poster("vy-membership-hero","INVEST IN\nTHE PRACTICE.","MEMBERSHIP & CLASS PACKS","ILLUSTRATIVE PRICES","NO LIVE BILLING"),
  {id:"vy-plans",type:"core.pricing",variant:"curated-packages",style:{spacing:"roomy"},options:{showEyebrow:false,showIntro:true,showFeatures:true,showBadges:true,highlightPackage:"second",columns:3},data:{heading:"FIND YOUR RHYTHM.",description:"These are illustrative pricing and package examples, not current offers. Actual rates, benefits, terms and currency must be confirmed by the studio. No purchase is made in this preview.",items:packages},motion:"fade-up"},
  narrative("vy-membership-story","PROGRESS IS A PRACTICE","SMALL STEPS.\nSTRONGER HABITS.","An example membership page focused on consistency rather than pressure. The right plan is the one that reflects your actual schedule and goals.",mobility,"left","soft","See the timetable",page("schedule")),
  invitation("vy-membership-close","BUILD A WEEK\nTHAT MOVES.","Tell us how often you want to train and which discipline interests you."),
 ]},
 {id:"page-studio",slug:"/studio",title:"Studio",kind:"standard",sections:[
  poster("vy-studio-hero","ROOM TO\nDO THE WORK.","STUDIO & CONTACT","ILLUSTRATIVE LOCATION","LET'S TALK TRAINING"),
  narrative("vy-studio-space","THE SPACE","NOT MORE.\nJUST BETTER.","Natural light, considered equipment and enough room to focus. The photographs illustrate an industrial studio aesthetic; they do not show a real VYRA premises.",studio,"left","default"),
  gallery("vy-studio-gallery","A CLOSER LOOK.",plates),
  {id:"vy-location",type:"core.contact",variant:"studio-directory",style:{tone:"contrast",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showPhoto:true,showAddress:true,showPhone:false,showEmail:true,showHours:false},data:{heading:"FIND THE STUDIO.",body:"This is a fictional studio concept. The owner can configure an accurate location, contact details and directions link before launch.",media:studio,addressLabel:"Illustrative location",contactEmailLabel:"Sample email",ctaLabel:"Enquire about a session"},buttons:{cta:solid(enquiry)}},
  {id:"vy-faq",type:"core.faq",variant:"accordion",style:{spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showItemNumbers:true},data:{heading:"BEFORE YOU TRAIN.",items:[
   {id:"faq-first",question:"Can I start as a beginner?",answer:"The example programme includes all-level foundations and movement sessions. Confirm suitability and any accommodations with the real studio."},
   {id:"faq-wear",question:"What should I bring?",answer:"Ask the studio about appropriate clothes, footwear, water and any required equipment before attending."},
   {id:"faq-reserve",question:"Can I book a class here?",answer:"Not in this demonstration. Use the enquiry preview to explore the flow. The studio owner can configure a genuine external booking destination later."},
   {id:"faq-membership",question:"Are these real membership prices?",answer:"No. Prices, time slots and profiles are illustrative. Confirm the real terms with the studio before making any commitment."},
  ]}},
  {id:"vy-enquiry",type:"core.contact",variant:"enquiry-card",style:{spacing:"roomy",tone:"soft"},options:{cardWidth:"photo",inputStyle:"underline",showPhoneField:false,requirePhone:false},data:{heading:"MAKE YOUR\nFIRST MOVE.",body:"Tell the studio about your training interests and preferred session.",media:portraitConditioning,nameLabel:"Your name",emailLabel:"Email address",messageLabel:"Training interests and preferred time",submitLabel:"Preview enquiry",demoNotice:"Template preview only. This form does not send enquiries, hold a class space or process payment."}},
 ]},
];

export const VYRA_BLUEPRINT:TemplateBlueprintV3={
 id:"vyra",version:1,name:"Vyra",industryCategory:"Fitness",
 description:"An athletic editorial campaign with a structured class directory, interactive weekly timetable, coaching and membership pages.",
 defaultBrand:{name:"VYRA",phone:"",email:"hello@vyra.example",address:"Illustrative studio location",hours:""},
 design:{theme:"light",paletteId:"paper-vermilion",fontPairingId:"editorial-sans",typography:{displayFontId:"anton",headingFontId:"anton"}},
 homePageId:"page-home",
 chrome:{
  header:{id:"vy-header",type:"core.header",variant:"navigation",options:{sticky:false,showPhone:false,wordmarkScale:"prominent"},data:{tagline:"",ctaLabel:"Start training"},buttons:{cta:{style:"solid",color:"accent",shape:"square",size:"small",link:enquiry}}},
  footer:{id:"vy-footer",type:"core.footer",variant:"monument-wordmark",style:{tone:"contrast"},options:{showSocials:false,showContact:true,fadedTop:false},data:{summary:"Movement & Performance Studio · Illustrative fitness concept",copyright:"© 2026 {{name}}. Illustrative template.",quickLinks:[["Classes","classes"],["Schedule","schedule"],["Coaches","coaches"],["Membership","membership"],["Studio","studio"]].map(([label,slug])=>({id:`foot-${slug}`,label:label!,target:page(slug!)}))}},
  navigation:[["Home","home"],["Classes","classes"],["Schedule","schedule"],["Coaches","coaches"],["Membership","membership"],["Studio","studio"]].map(([label,slug])=>({id:`nav-${slug}`,label:label!,target:page(slug!)})),
 },pages,
 pitchBindings:{
  headline:{pageId:"page-home",sectionId:"vy-hero",fieldPath:"heading",label:"Campaign headline"},
  heroBody:{pageId:"page-home",sectionId:"vy-hero",fieldPath:"body",label:"Studio introduction"},
  serviceOne:{pageId:"page-home",sectionId:"vy-disciplines",fieldPath:"items[0].title",label:"First training discipline"},
  serviceTwo:{pageId:"page-home",sectionId:"vy-disciplines",fieldPath:"items[1].title",label:"Second training discipline"},
  serviceThree:{pageId:"page-home",sectionId:"vy-disciplines",fieldPath:"items[2].title",label:"Third training discipline"},
  trialOffer:{pageId:"page-membership",sectionId:"vy-plans",fieldPath:"items[0].title",label:"Trial offer name"},
  trialPrice:{pageId:"page-membership",sectionId:"vy-plans",fieldPath:"items[0].price",label:"Trial sample price"},
  flexibleOffer:{pageId:"page-membership",sectionId:"vy-plans",fieldPath:"items[1].title",label:"Flexible offer name"},
 },
};
