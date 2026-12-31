// Lumé: original designer-lighting concepts, not real available products.
// One V3 document: authored stable item IDs across features, collection and detail pages.
import type { ButtonConfigV3, LinkTargetV3, ListItemV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";
const page=(slug:string):LinkTargetV3=>({type:"page",value:`page-${slug}`});
const anchor=(slug:string,section:string):LinkTargetV3=>({type:"section",pageId:`page-${slug}`,value:section});
const photo=(name:string,alt:string,x=.5,y=.5):MediaAssetV3=>({url:`/v3-assets/lume/${name}.webp`,alt,focalPoint:{x,y},responsive:{tablet:{focalPoint:{x,y}},mobile:{focalPoint:{x,y}}}});
const hero=photo("hero","Original illustrative amber-glass column lamp, walnut console and bronze vase against a deep espresso wall",.5,.5);
hero.responsive={tablet:{focalPoint:{x:.65,y:.5}},mobile:{url:"/v3-assets/lume/hero-mobile.webp",focalPoint:{x:.67,y:.37}}};
const column=photo("column","Original concept tall cylindrical glass and bronze lamp with a glowing amber column",.59,.49);
const shade=photo("shade","Original concept pleated dark shade over a fluted champagne-bronze base",.48,.49);
const arc=photo("arc","Original concept curved bronze floor lamp with a softly glowing ivory dome",.53,.08);
const loop=photo("loop","Original concept sculptural golden ribbon loop light on a dark stone plinth",.53,.5);
const aurora=photo("aurora","Original concept opal egg-shaped table lamp on a brass stem beside a warm linen chair",.69,.48);
const wood=photo("wood","Original concept warm woven lampshade on a ribbed walnut teardrop base",.55,.48);
const ceiling=photo("ceiling","Original concept three opal globes suspended from a minimal bronze ceiling fixture",.56,.44);
const loopScene=photo("loop-scene","Original illustrative ribbon-light composition in warm limestone architecture",.55,.52);
const room=photo("collection-room","Original imagined espresso-toned living room with warm directional lighting and walnut console",.53,.5);
const contact=anchor("contact","lu-enquiry");
const solid=(to:LinkTargetV3):ButtonConfigV3=>({style:"solid",shape:"pill",size:"medium",icon:{name:"arrow-right",position:"right"},link:to});
const outline=(to:LinkTargetV3):ButtonConfigV3=>({style:"outline",shape:"pill",size:"medium",icon:{name:"arrow-right",position:"right"},link:to});
const link=(to:LinkTargetV3):ButtonConfigV3=>({style:"link",shape:"square",size:"medium",icon:{name:"arrow-right",position:"right"},link:to});
type Product={id:string;slug:string;title:string;category:string;price:string;description:string;specs:string;dimensions:string;materials:string;finish:string;image:MediaAssetV3;imageFit:"cover"|"contain"};
const products:Product[]=[
 {id:"lume-terra",slug:"terra",title:"Terra Table Lamp",category:"Table lamps",price:"$149 · sample",description:"A pleated dark shade suspended above a fluted bronze base. A quiet pool of amber light, designed as an illustrative bedside or console accent.",specs:"Pleated shade · warm ambient light",dimensions:"Illustrative Ø 32 × H 48 cm",materials:"Concept: fabric and sculpted metal",finish:"Warm brushed bronze",image:shade,imageFit:"cover"},
 {id:"lume-arc",slug:"arc",title:"Arc Floor Lamp",category:"Floor lamps",price:"$289 · sample",description:"A flowing crescent form meets a soft opal dome. An example of sculptural task lighting for a reading corner or lounge.",specs:"Bronze arc · opal dome",dimensions:"Illustrative W 61 × H 150 cm",materials:"Concept: metal and opal glass",finish:"Dark brushed bronze",image:arc,imageFit:"cover"},
 {id:"lume-sera",slug:"sera",title:"Sera Ribbon Light",category:"Sculptural lights",price:"$219 · sample",description:"A sculptural ribbon of warm light twists into space above a quiet circular plinth. An expressive concept for a console or sideboard.",specs:"Sculpted ribbon · warm integrated glow",dimensions:"Illustrative W 24 × H 55 cm",materials:"Concept: formed metal and LED diffuser",finish:"Champagne bronze",image:loop,imageFit:"contain"},
 {id:"lume-aurora",slug:"aurora",title:"Aurora Opal Lamp",category:"Table lamps",price:"$189 · sample",description:"An opal dome with a soft, gathered glow, held on a slender champagne-brass stem. A small architectural presence beside a sofa or bedside.",specs:"Opal shade · slender brass stem",dimensions:"Illustrative Ø 27 × H 39 cm",materials:"Concept: opal glass and brass",finish:"Satin champagne",image:aurora,imageFit:"cover"},
 {id:"lume-forma",slug:"forma",title:"Forma Wood Lamp",category:"Table lamps",price:"$169 · sample",description:"A warm woven shade over a finely ribbed sculptural base. A naturally textured example that brings an intimate atmosphere to the room.",specs:"Woven shade · ribbed body",dimensions:"Illustrative Ø 34 × H 49 cm",materials:"Concept: timber and woven textile",finish:"Warm walnut",image:wood,imageFit:"cover"},
 {id:"lume-orbit",slug:"orbit",title:"Orbit Ceiling Light",category:"Ceiling lights",price:"$329 · sample",description:"Three opal globes suspended on understated bronze arms. A balanced lighting concept for dining and relaxed living spaces.",specs:"Three opal globes · bronze structure",dimensions:"Illustrative W 96 × drop 65 cm",materials:"Concept: glass and metal",finish:"Dark bronze",image:ceiling,imageFit:"cover"},
 {id:"lume-halo",slug:"halo",title:"Halo Column Lamp",category:"Sculptural lights",price:"$249 · sample",description:"A slender illuminated column inside a clear cylindrical gallery of glass, grounded by a brushed bronze base. A quiet vertical accent for the modern interior.",specs:"Clear glass · vertical amber glow",dimensions:"Illustrative Ø 17 × H 64 cm",materials:"Concept: glass, brass and light diffuser",finish:"Deep brushed bronze",image:column,imageFit:"contain"},
];
const item=(p:Product,destination:LinkTargetV3=page(p.slug),label="Explore piece"):ListItemV3=>({id:p.id,title:p.title,category:p.category,price:p.price,description:p.description,specs:p.specs,dimensions:p.dimensions,materials:p.materials,finish:p.finish,image:p.image,imageFit:p.imageFit,linkLabel:label,link:destination});
const get=(id:string)=>products.find(p=>p.slug===id)!;
const halo=get("halo"),sera=get("sera");
const categoryLinks:ListItemV3[]=[
 {id:"pill-all",label:"All collection",link:page("collections")},
 {id:"pill-tables",label:"Table lamps",link:anchor("collections","lu-table")},
 {id:"pill-floor",label:"Floor lamps",link:anchor("collections","lu-floor")},
 {id:"pill-ceiling",label:"Ceiling lights",link:anchor("collections","lu-ceiling")},
 {id:"pill-sculptural",label:"Sculptural",link:anchor("collections","lu-sculptural")},
];
const utilityLinks:ListItemV3[]=[
 {id:"util-browse",label:"Browse collections",iconStyle:"search",link:page("collections")},
 {id:"util-studio",label:"Our atelier",iconStyle:"info",link:page("atelier")},
 {id:"util-contact",label:"Enquire",iconStyle:"message",link:contact},
];
const priceNotice="Illustrative concept collection and sample prices";
function listing(id:string,heading:string,intro:string,rows:ListItemV3[],layout:"offset"|"alternating"|"grid",options:SectionInstanceV3["options"]={},cta?:LinkTargetV3):SectionInstanceV3{
 return {id,type:"core.gallery",variant:"editorial-products",style:{spacing:"default"},options:{productLayout:layout,showPrice:true,showDetails:false,showRailControls:true,lightbox:true,galleryTransition:"fade",photoHover:"zoom",...options},
  data:{heading,intro,priceNotice,items:rows,...(layout==="offset"?{eyebrow:"THE LIGHT COLLECTION",featureKicker:"Explore the collection"}:{}),...(cta?{ctaLabel:"Shop collection",ctaLink:cta}:{})}};
}
function centered(id:string,heading:string,body:string,ctaLabel:string,to:LinkTargetV3):SectionInstanceV3{
 return {id,type:"core.hero",variant:"centered",style:{tone:"soft",spacing:"default"},options:{showEyebrow:false,density:"narrow"},data:{heading,body,primaryCtaLabel:ctaLabel},buttons:{primary:outline(to)}};
}
function narrative(id:string,heading:string,body:string,media:MediaAssetV3,side:"left"|"right",eyebrow:string):SectionInstanceV3{
 return {id,type:"core.about",variant:"editorial-narrative",style:{spacing:"roomy"},options:{mediaPosition:side,editorialLayout:"image-led",showEyebrow:true,showEyebrowRule:false,showCaption:false},data:{heading,eyebrow,body,media},elementMotion:{heading:"fade-up",media:side==="left"?"reveal-left":"reveal-right"}};
}
function invite(id:string,heading:string,body:string):SectionInstanceV3{
 return {id,type:"core.cta",variant:"grand-statement",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,align:"center"},data:{heading,body,primaryCtaLabel:"Enquire with the atelier"},buttons:{primary:solid(contact)}};
}
function faq(id:string):SectionInstanceV3{
 return {id,type:"core.faq",variant:"editorial-accordion",style:{spacing:"default"},options:{photoAside:true,showEyebrow:false,showEyebrowRule:false,showItemNumbers:false},data:{heading:"Frequently Asked Questions",media:loopScene,caption:"A study in light and form. Illustrative collection imagery.",items:[
  {id:"faq-choose",question:"How do I choose the right lighting?",answer:"Consider the room, intended use and the quality of light you want. A qualified lighting specialist can recommend actual fixtures and installation requirements."},
  {id:"faq-spec",question:"Are the dimensions and finishes fixed?",answer:"The displayed dimensions, materials and finishes are illustrative product concepts. Confirm the specifications of a real piece with the atelier."},
  {id:"faq-order",question:"Can I purchase directly from this website?",answer:"This is a product showcase with an enquiry preview, not an online shop. Prices are examples; no checkout, order or payment takes place."},
  {id:"faq-install",question:"Can I request installation guidance?",answer:"The owner can provide accurate product information and installation guidance. Always confirm electrical installation and suitability with an appropriately qualified professional."},
 ]}};
}
const pages:PageDocumentV3[]=[
 {id:"page-home",slug:"/",title:"Home",kind:"home",chrome:{header:"overlay"},sections:[
  {id:"lu-hero",type:"core.hero",variant:"product-spotlight",options:{showProductPanel:true,showAnnotation:true,annotationX:72,annotationY:60,showDescription:true},data:{heading:"{{name}}",body:"Discover sculptural, considered illumination designed to bring a warm glow to every corner of your home.",media:hero,primaryCtaLabel:"Shop collection",productTitle:halo.title,productNote:"Clear glass & warm amber glow",productPrice:halo.price,productLinkLabel:"View piece",productLink:page("halo"),recordKey:halo.id,quickLinks:categoryLinks,utilityLinks:utilityLinks},buttons:{primary:outline(page("collections"))}},
  listing("lu-best","Best Sellers","Discover a collection of timeless lighting concepts, made to bring warmth, comfort and a refined sense of form to everyday spaces.",products.slice(0,6).map(p=>item(p)),"offset",{},page("collections")),
  listing("lu-perfect","Find the Perfect Lamp","From cosy corners to considered living spaces, explore the different moods and forms of light.",[get("aurora"),get("forma"),get("orbit")].map(p=>item(p)),"alternating",{showPrice:false},page("collections")),
  {id:"lu-band",type:"core.cta",variant:"manifesto-marquee",options:{compactBand:true,showTicker:false},data:{lead:"LAMPS / INTERIORS / DESIGN"}},
  {id:"lu-collection-feature",type:"core.project",variant:"glass-feature",options:{imagePosition:"left",showPrice:true},data:{heading:sera.title,eyebrow:"SCULPTURAL COLLECTION",body:"An expressive ribbon of light. Explore the relationships between glowing edges, bronze and warm architectural surfaces.",background:room,media:loop,price:sera.price,specs:sera.specs,recordKey:sera.id,ctaLabel:"Discover the piece"},buttons:{cta:solid(page("sera"))},motion:"fade-up"},
  faq("lu-home-faq"),
 ]},
 {id:"page-collections",slug:"/collections",title:"Collections",kind:"collection",sections:[
  centered("lu-collections-hero","The Art of Light.","Discover our illustrative lighting concepts, a curated catalogue rather than a live shop.","Explore the collection",anchor("collections","lu-table")),
  listing("lu-table","Table Lamps","Light for the intimate corners of the home.",products.filter(p=>p.category==="Table lamps").map(p=>item(p)),"grid",{}),
  listing("lu-floor","Floor Lamps","A considered silhouette for a reading corner and everyday spaces.",products.filter(p=>p.category==="Floor lamps").map(p=>item(p)),"alternating",{}),
  listing("lu-ceiling","Ceiling Lights","Sculptural light that brings the room together.",products.filter(p=>p.category==="Ceiling lights").map(p=>item(p)),"alternating",{}),
  listing("lu-sculptural","Sculptural Lights","Objects that bring light, shadow and form into conversation.",products.filter(p=>p.category==="Sculptural lights").map(p=>item(p)),"grid",{}),
  invite("lu-collections-invite","Find light for your space.","Tell the atelier what you have in mind. This is an enquiry preview."),
 ]},
 ...products.map((p):PageDocumentV3=>({id:`page-${p.slug}`,slug:`/collections/${p.slug}`,title:p.title,kind:"detail",sections:[
  centered(`lu-${p.slug}-title`,p.title,`${p.category} · Illustrative designer-lighting concept.`,"Explore the piece",anchor(p.slug,`lu-${p.slug}-detail`)),
  listing(`lu-${p.slug}-detail`,"The Piece","Concept specifications and sample USD pricing. Actual products, availability, electrical ratings and installation requirements must be confirmed by the owner.",[item(p,contact,"Enquire about this piece")],"alternating",{showDetails:true,showPrice:true}),
  invite(`lu-${p.slug}-invite`,"Make light your own.","Share the space and lighting mood you are exploring."),
 ]})),
 {id:"page-atelier",slug:"/atelier",title:"Our Atelier",kind:"standard",sections:[
  {id:"lu-atelier-hero",type:"core.hero",variant:"framed-cinematic",options:{showEyebrow:true,frameSurface:"mat"},data:{eyebrow:"OUR ATELIER",heading:"Light, sculpted for living.",body:"An imagined atelier exploring sculptural objects, the warmth of materials and atmosphere.",media:room,primaryCtaLabel:"Explore the approach"},buttons:{primary:link(anchor("atelier","lu-philosophy"))}},
  narrative("lu-philosophy","The space between light and form.","A luminaire becomes part of the architecture. Our imagined collection explores natural material surfaces, quiet shapes and directional illumination, with each piece intended to be considered within the room it inhabits.",loopScene,"left","DESIGN PHILOSOPHY"),
  narrative("lu-craft","Material, texture and warmth.","We look to the tactile qualities of bronze, glass, timber and soft textiles. These fictional concepts explore how the light changes as it passes across the surfaces.",wood,"right","MATERIAL STUDIES"),
  {id:"lu-process",type:"core.process",variant:"numbered-journey",options:{columns:3,showEyebrow:false,showNumbers:true,showRule:true},data:{heading:"A considered approach.",description:"An example of the design process the real atelier can customize.",items:[{id:"step-one",title:"Explore",description:"Understand the intended setting and mood."},{id:"step-two",title:"Consider",description:"Review form, material, and functional requirements."},{id:"step-three",title:"Refine",description:"Confirm specifications and installation with the actual supplier."}]}},
  invite("lu-atelier-invite","A warmer way to live.","Enquire about the imagined collection or discuss your intended space."),
 ]},
 {id:"page-contact",slug:"/contact",title:"Contact",kind:"standard",sections:[
  centered("lu-contact-hero","Let's talk about light.","This is an illustrative lighting atelier. Enquiries and showroom information can be configured by the actual business owner.","Enquiry preview",contact),
  {id:"lu-contact-info",type:"core.contact",variant:"studio-directory",style:{tone:"soft",spacing:"roomy"},options:{showEyebrow:false,showEyebrowRule:false,showPhoto:true,showAddress:true,showPhone:false,showHours:false},data:{heading:"Visit the atelier.",body:"Illustrative showroom setting. Replace these details with the actual address, opening hours, directions and contact information before publication.",media:room,addressLabel:"Illustrative location",contactEmailLabel:"Sample email"}},
  {id:"lu-enquiry",type:"core.contact",variant:"enquiry-card",style:{spacing:"roomy"},options:{cardWidth:"photo",inputStyle:"underline",showPhoneField:false,requirePhone:false},data:{heading:"Find your perfect light.",body:"Tell the atelier about the room, object or lighting mood you have in mind.",media:aurora,nameLabel:"Your name",emailLabel:"Email address",messageLabel:"Your space and lighting interests",submitLabel:"Preview enquiry",demoNotice:"Template preview only. This form does not send enquiries, process orders or take payment."}},
  faq("lu-contact-faq"),
 ]},
];
export const LUME_BLUEPRINT:TemplateBlueprintV3={
 id:"lume",version:1,name:"Lumé",industryCategory:"Designer Lighting",
 description:"Premium lighting atelier with an annotated glass product hero, editorial collection showcase, product detail pages and enquiry flow.",
 defaultBrand:{name:"Lumé",phone:"",email:"atelier@lume.example",address:"Illustrative atelier showroom"},
 design:{theme:"light",paletteId:"champagne-espresso",fontPairingId:"luxury-atelier"},
 homePageId:"page-home",
 chrome:{
  header:{id:"lu-header",type:"core.header",variant:"floating-glass",options:{sticky:false},data:{utilityLinks}},
  footer:{id:"lu-footer",type:"core.footer",variant:"monument-wordmark",style:{tone:"contrast"},options:{showSocials:false,showContact:true,fadedTop:false,wideWordmark:true},data:{summaryLabel:"Atelier",linksLabel:"Collections",contactLabel:"Contact",summary:"Light, sculpted for living. Original illustrative collection concepts.",copyright:"© 2026 {{name}}. Product concepts and sample prices; no online ordering.",quickLinks:[...categoryLinks.map((x,i)=>({id:`footer-category-${i}`,label:x.label,target:x.link})),{id:"footer-atelier",label:"Our Atelier",target:page("atelier")},{id:"footer-contact",label:"Contact",target:page("contact")}] }},
  navigation:[["Home","home"],["Collections","collections"],["Our Atelier","atelier"],["Contact","contact"]].map(([label,slug])=>({id:`nav-${slug}`,label:label!,target:page(slug!)})),
 },
 pages,
 pitchBindings:{
  headline:{pageId:"page-home",sectionId:"lu-hero",fieldPath:"heading",label:"Hero headline (brand by default)"},
  heroBody:{pageId:"page-home",sectionId:"lu-hero",fieldPath:"body",label:"Atelier introduction"},
  serviceOne:{pageId:"page-home",sectionId:"lu-best",fieldPath:"items[0].title",label:"First featured product"},
  serviceTwo:{pageId:"page-home",sectionId:"lu-best",fieldPath:"items[1].title",label:"Second featured product"},
  serviceThree:{pageId:"page-home",sectionId:"lu-best",fieldPath:"items[2].title",label:"Third featured product"},
  collectionIntro:{pageId:"page-home",sectionId:"lu-best",fieldPath:"intro",label:"Collection selling points"},
  featurePrice:{pageId:"page-home",sectionId:"lu-hero",fieldPath:"productPrice",label:"Hero sample price"},
 },
};
