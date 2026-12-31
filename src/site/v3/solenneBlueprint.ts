// Solenne is an original, illustrative hospitality concept built entirely through V3.
// Room specifications are authored exactly once, on Stay; other pages link to that collection.
import type { ButtonConfigV3, LinkTargetV3, ListItemV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page = (slug: string): LinkTargetV3 => ({ type: "page", value: `page-${slug}` });
const anchor = (slug: string, section: string): LinkTargetV3 => ({ type: "section", value: section, pageId: `page-${slug}` });
const photo = (id: string, alt: string, x=.5, y=.5): MediaAssetV3 => ({
  url: `/v3-assets/solenne/${id}.webp`, alt, focalPoint: { x, y },
  responsive: { tablet: { focalPoint: { x, y } }, mobile: { focalPoint: { x, y } } },
});
const hero = photo("hero", "Original imagined limestone retreat and infinity pool looking across a Mediterranean bay", .65,.48);
hero.responsive = {
  tablet: { url: "/v3-assets/solenne/hero-portrait.webp", focalPoint: { x:.5,y:.44 } },
  mobile: { url: "/v3-assets/solenne/hero-portrait.webp", focalPoint: { x:.5,y:.46 } },
};
const cove = photo("suite-cove", "Linen-covered bed beside an arch framing a blue sea", .64,.55);
const terrace = photo("suite-terrace", "Limestone terrace, daybed and glazed suite opening onto a private pool", .62,.52);
const villa = photo("suite-villa", "Quiet limestone loggia with linen seating and a glimpse of the sea", .46,.52);
const dining = photo("dining", "Seasonal Mediterranean table with handmade ceramics and citrus in dappled shade", .52,.58);
const wellness = photo("wellness", "Limestone bathing sanctuary with softly lit arches and rippling blue-green water", .48,.55);
const coast = photo("coast", "Quiet sheltered cove below a limestone coastal footpath", .62,.53);
const evening = photo("evening", "Imagined coastal limestone retreat lit with amber light at blue hour", .63,.52);
const longTable = photo("long-table", "Shaded limestone dining loggia with a view of the coast", .55,.51);
const courtyard = photo("courtyard", "Old olive tree framing a contemporary limestone courtyard and restrained arches", .53,.53);
const link = (destination: LinkTargetV3): ButtonConfigV3 => ({ style: "link", shape:"square", size:"medium", icon:{name:"arrow-right",position:"right"}, link:destination });
const solid = (destination: LinkTargetV3): ButtonConfigV3 => ({ style:"solid",shape:"square",size:"large",link:destination });
const storyMotion = { heading:"fade-up", media:"reveal-right" } as const;

const offers: ListItemV3[] = [
  { id:"offer-cove", title:"Cove Suite", description:"Wake to the pale light of the bay. An intimate room with linen, limewashed stone and an open view to the water.", image:cove, capacity:"2 guests", configuration:"1 king bed", area:"42 m²", amenities:"Sea view\nReading nook\nWalk-in shower", linkLabel:"Enquire about this stay", link:anchor("contact","sol-enquiry") },
  { id:"offer-terrace", title:"Terrace Suite", description:"A private space to linger outdoors, with a shaded daybed and a little water garden of your own.", image:terrace, capacity:"2 guests", configuration:"1 king bed", area:"58 m²", amenities:"Private terrace\nPlunge pool\nOutdoor lounge", linkLabel:"Enquire about this stay", link:anchor("contact","sol-enquiry") },
  { id:"offer-residence", title:"Limestone Residence", description:"A quieter way to gather. Sheltered living spaces open onto the coast, with generous room for time together.", image:villa, capacity:"4 guests", configuration:"2 bedrooms", area:"96 m²", amenities:"Private loggia\nLounge\nSea-facing pool", linkLabel:"Enquire about this stay", link:anchor("contact","sol-enquiry") },
];
const experiences: ListItemV3[] = [
  { id:"exp-table", title:"At the table", description:"Long lunches, seasonal produce and simple pleasures, prepared with the rhythm of the coast in mind.", image:dining, linkLabel:"Discover experiences", link:page("experiences") },
  { id:"exp-water", title:"The art of slowing", description:"Stone, water and soft light. A sanctuary for moments of rest and unhurried rituals.", image:wellness, linkLabel:"Discover experiences", link:page("experiences") },
  { id:"exp-coast", title:"Beyond the retreat", description:"Quiet paths, sheltered bays and afternoons spent following the shoreline.", image:coast, linkLabel:"Discover experiences", link:page("experiences") },
];
const galleryPlates: ListItemV3[] = [
  { id:"gallery-water",title:"Water & stone",caption:"A line of blue meeting the limestone coast.",image:hero },
  { id:"gallery-living",title:"A slower morning",caption:"Linen, oak and a view of the sea.",image:cove },
  { id:"gallery-olive",title:"Under the olive tree",caption:"A shaded place to pause.",image:courtyard },
  { id:"gallery-table",title:"At the table",caption:"A celebration of the everyday.",image:dining },
  { id:"gallery-bath",title:"Still water",caption:"Light falls across the limestone.",image:wellness },
  { id:"gallery-terrace",title:"Private horizons",caption:"An outdoor room of one's own.",image:terrace },
  { id:"gallery-coast",title:"The coastline",caption:"A coast to discover at your own pace.",image:coast },
  { id:"gallery-residence",title:"Shelter",caption:"The ease of a generous shaded loggia.",image:villa },
];
function story(id:string, eyebrow:string, heading:string, body:string, media:MediaAssetV3, options:SectionInstanceV3["options"], action?:{label:string;to:LinkTargetV3}):SectionInstanceV3 {
  return { id,type:"core.about",variant:"editorial-narrative",style:{spacing:"roomy"},
    options:{showEyebrowRule:false,showCaption:false,...options},elementMotion:storyMotion,
    data:{eyebrow,heading,body,media,...(action?{ctaLabel:action.label}:{})},
    ...(action?{buttons:{cta:link(action.to)}}:{}) };
}
function framed(id:string, eyebrow:string, heading:string, body:string, media:MediaAssetV3, ctaLabel:string, target:LinkTargetV3):SectionInstanceV3 {
  return {id,type:"core.hero",variant:"framed-cinematic",options:{showEyebrow:true,frameSurface:"mat"},
    data:{eyebrow,heading,body,media,primaryCtaLabel:ctaLabel},buttons:{primary:link(target)}};
}
function centered(id:string, heading:string, body:string, ctaLabel:string,target:LinkTargetV3):SectionInstanceV3 {
 return {id,type:"core.hero",variant:"centered",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,density:"narrow"},
  data:{heading,body,primaryCtaLabel:ctaLabel},buttons:{primary:link(target)}};
}
function invite(id:string, heading:string, body:string, photograph=coast):SectionInstanceV3 {
 return {id,type:"core.cta",variant:"cinematic-invitation",style:{tone:"contrast",spacing:"roomy"},
  options:{showEyebrow:false,align:"center"},data:{heading,body,media:photograph,primaryCtaLabel:"Plan your stay"},
  buttons:{primary:solid(page("contact"))},motion:"fade-in"};
}
function mosaic(id:string,heading:string,items:ListItemV3[],intro:string):SectionInstanceV3 {
 return {id,type:"core.gallery",variant:"curated-mosaic",style:{spacing:"roomy"},
  options:{showEyebrow:false,showEyebrowRule:false,showItemNumbers:false,showIntro:true,showCaptions:true,editorialLayout:"feature-grid",lightbox:true,galleryTransition:"fade",photoHover:"zoom"},
  data:{heading,intro,items},motion:"fade-up"};
}
const pages:PageDocumentV3[]=[
 {id:"page-home",slug:"/",title:"Home",kind:"home",chrome:{header:"overlay"},sections:[
   {id:"sol-hero",type:"core.hero",variant:"immersive",options:{showEyebrow:true,contentAlign:"editorial-left",showArrival:true},
     data:{eyebrow:"A PRIVATE COASTAL RETREAT",heading:"Somewhere\nbetween sea\nand stillness.",body:"A quieter way to be by the Mediterranean.",media:hero,primaryCtaLabel:"Discover your stay"},
     buttons:{primary:{style:"outline",shape:"square",size:"large",icon:{name:"arrow-right",position:"right"},link:page("stay")}}},
   {id:"sol-philosophy",type:"core.about",variant:"manifesto",style:{spacing:"roomy"},options:{showEyebrow:true,showEyebrowRule:false,alignment:"editorial-offset"},
     data:{eyebrow:"THE SOLENNE WAY",heading:"Not an escape.\nA return to yourself.",body:"In the softened light of the coast, life settles into a gentler rhythm. A place built around the things that matter: space, privacy, nature and time.",secondaryBody:"Our concept is rooted in the Mediterranean landscape, a dialogue between sun-warmed stone and the vast blue beyond.",ctaLabel:"Our story"},
     buttons:{cta:link(page("story"))},motion:"fade-up"},
   {id:"sol-stay-preview",type:"core.project",variant:"editorial-case-study",style:{tone:"soft",spacing:"roomy"},options:{imageRatio:"wide",showDetails:false,splitLayout:false,showEyebrow:true,showCaption:true},
     data:{eyebrow:"STAY",heading:"Rooms for unhurried days.",description:"Intimate suites and private residences, each with a distinct perspective on the coast. Explore the collection for room details and amenities.",media:cove,caption:"An imagined interior, with light and sea at the centre.",ctaLabel:"Explore suites & residences"},buttons:{cta:link(page("stay"))},motion:"editorial-image-first"},
   story("sol-destination","THE LANDSCAPE","Where the land\nmeets the sea.","Follow the shadow of the olive trees, the scent of rosemary and the changing colour of the bay. The landscape is not a backdrop; it is the pace of the place.",coast,{mediaPosition:"left",editorialLayout:"image-led",imageMask:"arch",layeringIntensity:"subtle",scrollPhoto:"drift"},{label:"Discover the setting",to:page("story")}),
   {id:"sol-experiences-preview",type:"core.services",variant:"visual-portfolio",style:{tone:"contrast",spacing:"roomy"},options:{layoutStyle:"asymmetric-lead",aspectRatio:"portrait",showEyebrow:true,showEyebrowRule:false,showItemNumbers:false},
    data:{eyebrow:"THE DAYS ARE YOURS",heading:"Small rituals.\nLasting impressions.",intro:"Time at the retreat is yours to shape.",items:experiences},motion:"fade-up"},
   mosaic("sol-home-gallery","A few quiet moments.",[galleryPlates[5]!,galleryPlates[1]!,galleryPlates[2]!],"A glimpse of the imagined retreat, in its own light."),
   invite("sol-home-invite","Leave the everyday behind.","Tell us what a restorative stay looks like for you.",evening),
 ]},
 {id:"page-stay",slug:"/stay",title:"Stay",kind:"collection",sections:[
   framed("sol-stay-hero","THE COLLECTION","A room with\nroom to breathe.","Discover the imagined collection of suites and residences. Every room has a different relationship to the landscape.",terrace,"Explore the collection",anchor("stay","sol-offers")),
   {id:"sol-offers",type:"core.project",variant:"offer-collection",style:{spacing:"roomy"},options:{offerLayout:"editorial",showIntro:true,showFacts:true,showAmenities:true,showRates:false},
    data:{eyebrow:"SUITES & RESIDENCES",heading:"Find your own horizon.",description:"Illustrative suite specifications, not live availability. Your host can confirm your preferred accommodation when enquiries are connected.",capacityLabel:"Guests",configurationLabel:"Beds",areaLabel:"Interior",amenitiesLabel:"In your room",items:offers}},
   {id:"sol-amenities",type:"core.features",variant:"amenity-directory",style:{tone:"soft",spacing:"roomy"},options:{amenityLayout:"directory"},
    data:{heading:"The details make the difference.",description:"Sample retreat-wide amenities. Features of individual rooms are listed in the collection.",media:courtyard,items:[
      {id:"amenity-pool",category:"Outdoors",title:"Quiet terraces",description:"Shaded spaces to read and rest."},
      {id:"amenity-path",category:"Outdoors",title:"Coastal paths",description:"Time to discover the shore."},
      {id:"amenity-table",category:"At the retreat",title:"Seasonal dining",description:"An imagined Mediterranean table."},
      {id:"amenity-well",category:"At the retreat",title:"Bathing sanctuary",description:"Space for calm rituals."},
    ]}},
   invite("sol-stay-invite","Let the coast set the pace.","Explore the enquiry preview before planning a stay.",coast),
 ]},
 {id:"page-experiences",slug:"/experiences",title:"Experiences",kind:"standard",sections:[
   framed("sol-experiences-hero","GATHER SLOWLY","Every day,\na new rhythm.","From lingering meals to the stillness of water, discover experiences inspired by the surrounding landscape.",longTable,"Explore experiences",anchor("experiences","sol-table")),
   story("sol-table","01 / TASTE","The table is a place\nto return to.","Our imagined kitchen follows the changing seasons: citrus, fragrant herbs, bread warmed by fire and generous dishes to share. The pleasure is in making time for a meal.",dining,{mediaPosition:"right",editorialLayout:"photo-spread",showEyebrowRule:false}),
   story("sol-water","02 / REST","A sanctuary\nof stone and water.","The contours of limestone, the quiet movement of water and gentle natural light offer a moment of pause. Wellness, here, begins with simplicity.",wellness,{mediaPosition:"left",editorialLayout:"copy-led",imageMask:"arch",surfaceFinish:"mineral-wash"}),
   story("sol-walk","03 / DISCOVER","A landscape\nworth lingering in.","Take the longer route along the cliffs, find the sheltered edge of a cove and follow the coast as the light changes.",coast,{mediaPosition:"right",editorialLayout:"image-led",scrollPhoto:"drift"}),
   invite("sol-exp-invite","Make the day yours.","Tell us what you would like to explore.",courtyard),
 ]},
 {id:"page-story",slug:"/our-story",title:"Our Story",kind:"standard",sections:[
   framed("sol-story-hero","THE RETREAT","Of stone, light\nand salt.","An imagined retreat that belongs to its landscape, where shelter is as important as openness.",courtyard,"Read our story",anchor("story","sol-story-philosophy")),
   {id:"sol-story-philosophy",type:"core.about",variant:"manifesto",style:{spacing:"roomy",tone:"soft"},options:{showEyebrow:true,showEyebrowRule:false,alignment:"editorial-offset"},
    data:{eyebrow:"A SENSE OF PLACE",heading:"Less, but with\nmore meaning.",body:"We imagined a place where architecture is quiet enough to let life come forward. The softness of limestone, tactile linens and the shade of old olive trees create a sense of ease.",secondaryBody:"Light changes the rooms throughout the day. The coast reminds us that the best parts of a journey cannot be hurried."},motion:"fade-up"},
   story("sol-story-architecture","MATERIAL & FORM","Architecture that\nlistens.","Low, sculptural forms and sheltered courtyards create a conversation between landscape and interior. Natural materials carry the marks of light and seasons.",villa,{mediaPosition:"right",editorialLayout:"image-led",imageMask:"sculpted-corner"}),
   mosaic("sol-story-plates","The beauty of restraint.",[galleryPlates[2]!,galleryPlates[4]!,galleryPlates[6]!],"An imagined world of olive, stone and blue."),
   invite("sol-story-invite","Find a little stillness.","Discover the collection of rooms and suites.",hero),
 ]},
 {id:"page-gallery",slug:"/gallery",title:"Gallery",kind:"standard",sections:[
   centered("sol-gallery-hero","A sense of Solenne.","Original concept imagery, collected in light, colour and texture. Open any photograph for a closer look.","Explore the photographs",anchor("gallery","sol-gallery")),
   mosaic("sol-gallery","The spaces in between.",galleryPlates,"The imagined retreat from dawn to dusk."),
   invite("sol-gallery-invite","Imagine yourself here.","For a quieter kind of stay, explore the rooms.",coast),
 ]},
 {id:"page-contact",slug:"/contact",title:"Contact",kind:"standard",sections:[
   centered("sol-contact-hero","Begin with a conversation.","Tell us the kind of stay you have in mind. This is an illustrative hospitality website, not a live reservation service.","Enquiry preview",anchor("contact","sol-enquiry")),
   {id:"sol-contact",type:"core.contact",variant:"studio-directory",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showPhoto:true,showAddress:true,showPhone:false,showHours:false},
    data:{heading:"By the Mediterranean.",body:"An imagined coastal setting. The host will provide the real address, contact details and arrival directions before publication.",media:coast,addressLabel:"Illustrative location",contactEmailLabel:"Sample email"}},
   {id:"sol-enquiry",type:"core.contact",variant:"enquiry-card",style:{spacing:"roomy"},options:{cardWidth:"photo",inputStyle:"underline",showPhoneField:false,requirePhone:false},
    data:{eyebrow:"YOUR STAY",heading:"Plan something beautiful.",body:"Share your preferred dates, party size and the kind of room you have in mind.",media:courtyard,nameLabel:"Your name",emailLabel:"Email address",projectLabel:"Preferred dates (optional)",messageLabel:"Stay preferences",submitLabel:"Preview enquiry",demoNotice:"Template preview only. This form does not send enquiries, check availability or make reservations."}},
 ]},
];
export const SOLENNE_BLUEPRINT:TemplateBlueprintV3={
 id:"solenne",version:1,name:"Solenne",industryCategory:"Hospitality",
 description:"A private Mediterranean retreat concept with editorial storytelling, a structured suite collection and a photographic gallery.",
 defaultBrand:{name:"Solenne",phone:"",email:"stay@solenne.example",address:"Mediterranean coast · illustrative location"},
 design:{theme:"light",paletteId:"travertine-ink",fontPairingId:"luxury-atelier"},
 homePageId:"page-home",
 chrome:{
  header:{id:"sol-header",type:"core.header",variant:"editorial-centered",options:{sticky:false,showDivider:false},
   data:{tagline:"PRIVATE COASTAL RETREAT",ctaLabel:"Plan your stay"},buttons:{cta:{style:"outline",shape:"square",size:"small",link:page("contact")}}},
  footer:{id:"sol-footer",type:"core.footer",variant:"editorial-signature",style:{tone:"contrast"},options:{showSocials:false,showRules:false},
   data:{summary:"A Private Coastal Retreat · Illustrative hospitality concept",copyright:"© 2026 {{name}}. Illustrative template.",quickLinks:[
    ["Stay","stay"],["Experiences","experiences"],["Our story","story"],["Gallery","gallery"],["Contact","contact"]
   ].map(([label,slug])=>({id:`foot-${slug}`,label:label!,target:page(slug!)}))}},
  navigation:[["Home","home"],["Stay","stay"],["Experiences","experiences"],["Our Story","story"],["Gallery","gallery"],["Contact","contact"]].map(([label,slug])=>({id:`nav-${slug}`,label:label!,target:page(slug!)})),
 },
 pages,
 pitchBindings:{
  headline:{pageId:"page-home",sectionId:"sol-hero",fieldPath:"heading",label:"Welcome headline"},
  heroBody:{pageId:"page-home",sectionId:"sol-hero",fieldPath:"body",label:"Guest-facing introduction"},
  serviceOne:{pageId:"page-stay",sectionId:"sol-offers",fieldPath:"items[0].title",label:"First accommodation"},
  serviceTwo:{pageId:"page-stay",sectionId:"sol-offers",fieldPath:"items[1].title",label:"Second accommodation"},
  serviceThree:{pageId:"page-stay",sectionId:"sol-offers",fieldPath:"items[2].title",label:"Third accommodation"},
 },
};
