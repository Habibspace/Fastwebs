// Static renderer-owned CSS. Emitted once per page only if a compatible section
// opts in; no page-wide asset request, custom CSS, observer or motion dependency.
export const CURATED_COMPOSITION_CSS = `
[data-v3-composition] {
  --cp-radius: clamp(28px, 5.3vw, 76px);
  --cp-gutter: clamp(18px, 4vw, 58px);
  --cp-panel: var(--v3-surface);
  --cp-ground: var(--v3-surface-muted);
  --cp-overlap: 0px;
  min-inline-size: 0;
  isolation: isolate;
}
[data-v3-composition][data-v3-composition-surface="architectural-curve"],
[data-v3-composition][data-v3-composition-surface="editorial-inset"] {
  width: min(calc(100% - 48px), 1240px);
  margin-inline: auto;
  background: var(--cp-ground);
  box-sizing: border-box;
}
[data-v3-composition][data-v3-composition-surface="architectural-curve"] {
  border-radius: var(--cp-radius) 12px var(--cp-radius) 12px;
}
[data-v3-composition][data-v3-composition-surface="editorial-inset"] {
  border: 1px solid var(--v3-border);
  border-radius: 12px;
}
[data-v3-composition] :is(h2,h3,p,figcaption) { overflow-wrap: anywhere; }
[data-v3-composition] :is(a,button):focus-visible {
  outline: 2px solid var(--v3-accent); outline-offset: 3px;
}
[data-v3-composition] [data-v3-image-mask] { box-sizing: border-box; overflow: hidden; }
[data-v3-composition] [data-v3-image-mask="arch"] {
  border-radius: 48% 48% 8px 8px / 26% 26% 8px 8px;
  border-color: transparent;
}
[data-v3-composition] [data-v3-image-mask="sculpted-corner"] {
  border-radius: 8px var(--cp-radius) 8px 8px;
  border-color: transparent;
}
[data-v3-composition] [data-v3-image-mask="editorial-frame"] {
  background: var(--cp-panel); border: 1px solid var(--v3-border);
  border-radius: 3px; padding: clamp(6px, .85vw, 13px);
}
[data-v3-composition][data-v3-composition-layering="subtle"] { --cp-overlap: clamp(14px, 1.7vw, 25px); }
[data-v3-composition][data-v3-composition-layering="expressive"] { --cp-overlap: clamp(22px, 3vw, 46px); }

/* Narrative: bounded overlapping grid areas, not transformed text or negative margins.
   The photo, caption and copy all contribute to the row's natural height. */
[data-v3-composition][data-v3-section-variant="editorial-narrative"] .v3-comp-narrative {
  display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(22px, 4vw, 56px);
  padding-inline: var(--cp-gutter); align-items: center;
}
[data-v3-composition] :is(.v3-comp-photo,.v3-comp-copy) { min-inline-size: 0; min-block-size: 0; }
[data-v3-composition] .v3-comp-copy { padding: 0; }
[data-v3-composition][data-v3-composition-layering]:not([data-v3-composition-layering="none"]) .v3-comp-copy {
  background: var(--cp-panel);
  border: 1px solid var(--v3-border);
  padding: clamp(20px, 3.5vw, 52px);
  border-radius: 10px; z-index: 1;
}
[data-v3-composition] .v3-comp-copy h2 { max-inline-size: 22ch; }
[data-v3-composition] .v3-comp-copy [data-button-slot] {
  max-inline-size: 100%; min-height: 44px; white-space: normal; overflow-wrap: anywhere; text-align: center;
}
@media (min-width: 768px) {
  [data-v3-composition][data-v3-section-variant="editorial-narrative"] .v3-comp-narrative {
    grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); grid-auto-flow: row;
  }
  [data-v3-composition] .v3-comp-photo { grid-column: 1; grid-row: 1; order: 0; }
  [data-v3-composition] .v3-comp-copy { grid-column: 2; grid-row: 1; order: 0; }
  [data-v3-composition] .v3-comp-narrative[data-v3-media-right] .v3-comp-photo { grid-column: 2; }
  [data-v3-composition] .v3-comp-narrative[data-v3-media-right] .v3-comp-copy { grid-column: 1; }
}
@media (min-width: 1024px) {
  [data-v3-composition][data-v3-section-variant="editorial-narrative"]:not([data-v3-composition-layering="none"]) .v3-comp-narrative {
    grid-template-columns: minmax(0, 1fr) var(--cp-overlap) minmax(0, 1fr); gap: 0;
  }
  [data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-photo {grid-column: 1 / 3;}
  [data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-copy {grid-column: 2 / 4;}
  [data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-narrative[data-v3-media-right] .v3-comp-photo {grid-column: 2 / 4;}
  [data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-narrative[data-v3-media-right] .v3-comp-copy {grid-column: 1 / 3;}
}

/* Projects: retain native rail/filter/grid navigation, keep links above the photo,
   use an intrinsic caption panel rather than an absolute overlay that clips long copy. */
[data-v3-composition].v3-ed-projects { padding-inline: var(--cp-gutter); }
[data-v3-composition].v3-ed-projects .v3-ed-copy { text-align: start; }
[data-v3-composition].v3-ed-projects .v3-ed-copy :is(h2,p) { margin-inline: 0; }
[data-v3-composition].v3-ed-projects .v3-ed-tools { justify-content: space-between; }
[data-v3-composition].v3-ed-projects .v3-ed-card { overflow: visible; min-inline-size: 0; border-radius: 0; }
[data-v3-composition].v3-ed-projects .v3-ed-card-image { overflow: visible; background: transparent; min-inline-size: 0; }
[data-v3-composition].v3-ed-projects .v3-ed-card-image > [data-v3-field] { border-radius: 8px; }
[data-v3-composition].v3-ed-projects .v3-ed-card-image > [data-v3-image-mask="arch"] { border-radius: 48% 48% 8px 8px / 26% 26% 8px 8px; }
[data-v3-composition].v3-ed-projects .v3-ed-card-image > [data-v3-image-mask="sculpted-corner"] { border-radius: 8px var(--cp-radius) 8px 8px; }
[data-v3-composition].v3-ed-projects .v3-ed-card-image > [data-v3-image-mask="editorial-frame"] { border-radius: 3px; }
[data-v3-composition].v3-ed-projects .v3-ed-card-link { inset: 10px 10px auto auto; border: 1px solid var(--v3-border); }
[data-v3-composition].v3-ed-projects .v3-ed-card-caption {
  position: relative; inset: auto; display: block; pointer-events: auto;
  color: var(--v3-text); background: transparent; padding: 0;
  margin: 12px 0 0; min-inline-size: 0;
}
[data-v3-composition].v3-ed-projects .v3-ed-card-caption h3 { font-size: clamp(.95rem, 1.55vw, 1.24rem); line-height: 1.22; }
[data-v3-composition].v3-ed-projects .v3-ed-card-caption p { color: var(--v3-text-muted); margin-block-start: 6px; }
[data-v3-composition].v3-ed-projects:not([data-v3-composition-layering="none"]) .v3-ed-card {
  display: grid; grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, auto) var(--cp-overlap) auto; align-content: start;
}
[data-v3-composition].v3-ed-projects:not([data-v3-composition-layering="none"]) .v3-ed-card-image { grid-area: 1 / 1 / 3 / 2; }
[data-v3-composition].v3-ed-projects:not([data-v3-composition-layering="none"]) .v3-ed-card-caption {
  grid-area: 2 / 1 / 4 / 2; align-self: start; z-index: 1;
  background: var(--cp-panel); border: 1px solid var(--v3-border); border-radius: 6px;
  margin: 0 clamp(9px, 1.15vw, 18px) 2px; padding: clamp(13px, 1.7vw, 23px);
}
[data-v3-composition].v3-ed-projects .v3-ed-rail { padding-block: 4px; }
[data-v3-composition].v3-ed-projects .v3-ed-rail:not(.v3-ed-photo-grid) { padding-inline: 3px; }
@media (max-width: 1023px) {
  [data-v3-composition][data-v3-composition-surface="architectural-curve"],
  [data-v3-composition][data-v3-composition-surface="editorial-inset"] { width: calc(100% - 32px); }
}
@media (max-width: 767px) {
  [data-v3-composition] { --cp-gutter: clamp(14px, 4.5vw, 23px); --cp-radius: clamp(24px, 9vw, 45px); }
  [data-v3-composition][data-v3-composition-surface="architectural-curve"],
  [data-v3-composition][data-v3-composition-surface="editorial-inset"] { width: calc(100% - 20px); }
  [data-v3-composition][data-v3-composition-layering] { --cp-overlap: 0px; }
  [data-v3-composition] .v3-comp-narrative { gap: 18px; }
  [data-v3-composition] .v3-comp-photo { grid-column: 1; order: 0; }
  [data-v3-composition] .v3-comp-copy { grid-column: 1; order: 0; }
  [data-v3-composition].v3-ed-projects .v3-ed-tools { flex-wrap: wrap; }
  [data-v3-composition].v3-ed-projects:not([data-v3-composition-layering="none"]) .v3-ed-card-caption {
    margin: 0 4px 2px; padding: 13px;
  }
  [data-v3-composition].v3-ed-projects .v3-ed-photo-grid { grid-template-columns: minmax(0,1fr); gap: 18px; }
}

/* C1.3 visual arrangements. Desktop ratios differ intentionally; tablet uses a
   balanced editorial split and mobile has a separate full-width reading flow. */
[data-v3-composition][data-v3-section-variant="editorial-narrative"][data-v3-composition-layout="photo-spread"] .v3-comp-narrative {
  grid-template-columns: minmax(0,1fr);
  gap: clamp(18px,3vw,44px);
}
[data-v3-composition][data-v3-section-variant="editorial-narrative"][data-v3-composition-layout="photo-spread"] .v3-comp-narrative :is(.v3-comp-photo,.v3-comp-copy) {
  grid-column: 1; grid-row: auto; order: 0;
}
[data-v3-composition-layout="photo-spread"] .v3-comp-photo > div[data-v3-field] { aspect-ratio: 16 / 9; }
[data-v3-composition-layout="photo-spread"] .v3-comp-copy {
  width: min(100%, 760px); justify-self: end;
}
[data-v3-composition-layout="photo-spread"] .v3-comp-narrative[data-v3-media-right] .v3-comp-copy { justify-self: start; }
@media (min-width:1024px) {
  [data-v3-composition-layout="image-led"][data-v3-section-variant="editorial-narrative"] .v3-comp-narrative,
  [data-v3-composition-layout="copy-led"][data-v3-section-variant="editorial-narrative"] .v3-comp-narrative {
    grid-template-columns: minmax(0,1.65fr) minmax(0,1fr); 
  }
  [data-v3-composition-layout="image-led"][data-v3-section-variant="editorial-narrative"] .v3-comp-narrative[data-v3-media-right],
  [data-v3-composition-layout="copy-led"][data-v3-section-variant="editorial-narrative"] .v3-comp-narrative:not([data-v3-media-right]) {
    grid-template-columns: minmax(0,1fr) minmax(0,1.65fr);
  }
  [data-v3-composition-layout="image-led"][data-v3-section-variant="editorial-narrative"]:not([data-v3-composition-layering="none"]) .v3-comp-narrative,
  [data-v3-composition-layout="copy-led"][data-v3-section-variant="editorial-narrative"]:not([data-v3-composition-layering="none"]) .v3-comp-narrative {
    grid-template-columns: minmax(0,1.65fr) var(--cp-overlap) minmax(0,1fr);
  }
  [data-v3-composition-layout="image-led"][data-v3-section-variant="editorial-narrative"]:not([data-v3-composition-layering="none"]) .v3-comp-narrative[data-v3-media-right],
  [data-v3-composition-layout="copy-led"][data-v3-section-variant="editorial-narrative"]:not([data-v3-composition-layering="none"]) .v3-comp-narrative:not([data-v3-media-right]) {
    grid-template-columns: minmax(0,1fr) var(--cp-overlap) minmax(0,1.65fr);
  }
  [data-v3-composition-layout="photo-spread"]:not([data-v3-composition-layering="none"]) .v3-comp-copy {
    margin-block-start: calc(-1 * var(--cp-overlap)); margin-inline: clamp(18px,5vw,64px);
  }
}
@media (max-width:767px) {
  [data-v3-composition-layout="photo-spread"] .v3-comp-photo > div[data-v3-field] { aspect-ratio: 4 / 5; }
  [data-v3-composition-layout="photo-spread"] .v3-comp-copy { width:100%; margin:0; }
}
/* Journal: use the same surface, shape and restrained panel overlap vocabulary. */
[data-v3-composition] .v3-comp-journal-row { grid-template-columns:minmax(0,1fr); }
[data-v3-composition] .v3-comp-journal-photo,
[data-v3-composition] .v3-comp-journal-copy { min-inline-size:0; }
[data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-journal-copy {
  padding:clamp(18px,3vw,44px); background:var(--cp-panel); border:1px solid var(--v3-border);
  border-radius:10px; z-index:1;
}
@media(min-width:768px) {
  [data-v3-composition] .v3-comp-journal-row { grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); }
  [data-v3-composition] .v3-comp-journal-row[data-v3-journal-flip] { grid-template-columns:minmax(0,1fr) minmax(0,1.15fr); }
  [data-v3-composition] .v3-comp-journal-photo { grid-column:1; grid-row:1; order:0; }
  [data-v3-composition] .v3-comp-journal-copy { grid-column:2; grid-row:1; order:0; }
  [data-v3-composition] .v3-comp-journal-row[data-v3-journal-flip] .v3-comp-journal-photo { grid-column:2; }
  [data-v3-composition] .v3-comp-journal-row[data-v3-journal-flip] .v3-comp-journal-copy { grid-column:1; }
}
@media(min-width:1024px) {
  [data-v3-composition-layout="image-led"] .v3-comp-journal-row,
  [data-v3-composition-layout="copy-led"] .v3-comp-journal-row[data-v3-journal-flip] { grid-template-columns:minmax(0,1.9fr) minmax(0,1fr); }
  [data-v3-composition-layout="copy-led"] .v3-comp-journal-row,
  [data-v3-composition-layout="image-led"] .v3-comp-journal-row[data-v3-journal-flip] { grid-template-columns:minmax(0,1fr) minmax(0,1.9fr); }
  [data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-journal-row:not([data-v3-journal-flip]) .v3-comp-journal-copy { margin-inline-start:calc(-1 * var(--cp-overlap)); }
  [data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-journal-row[data-v3-journal-flip] .v3-comp-journal-copy { margin-inline-end:calc(-1 * var(--cp-overlap)); }
}
/* Mosaic: a lead plate or offset three-column rhythm, never a masonry JS engine.
   Captions contribute their real height and links wrap on narrow screens. */
[data-v3-composition] .v3-comp-mosaic-card { min-inline-size:0; }
[data-v3-composition] .v3-comp-mosaic-card figcaption { flex-wrap:wrap; min-inline-size:0; }
[data-v3-composition] .v3-comp-mosaic-card figcaption a { white-space:normal; overflow-wrap:anywhere; max-width:100%; }
[data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-mosaic-card {
  display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto var(--cp-overlap) auto; align-content:start;
}
[data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-mosaic-card > [data-v3-field] { grid-area:1 / 1 / 3 / 2; }
[data-v3-composition]:not([data-v3-composition-layering="none"]) .v3-comp-mosaic-card figcaption {
  grid-area:2 / 1 / 4 / 2; z-index:1; align-self:start; padding:clamp(12px,1.6vw,22px);
  margin:0 clamp(4px,1.2vw,18px); background:var(--cp-panel); border:1px solid var(--v3-border); border-radius:6px;
}
[data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic,
[data-v3-composition-layout="feature-grid"] .v3-comp-mosaic { grid-template-columns:minmax(0,1fr); }
[data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card,
[data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card { grid-column:auto; padding-block-start:0; }
[data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card > [data-v3-field],
[data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card > [data-v3-field] { aspect-ratio:4 / 5; }
[data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card:first-child > [data-v3-field] { aspect-ratio:4 / 3; }
@media(min-width:768px){
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic,
  [data-v3-composition-layout="feature-grid"] .v3-comp-mosaic { grid-template-columns:repeat(2,minmax(0,1fr)); }
  [data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card:first-child { grid-column:1 / -1; }
  [data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card:first-child > [data-v3-field] { aspect-ratio:16 / 9; }
}
@media(min-width:1024px){
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic { grid-template-columns:repeat(3,minmax(0,1fr)); align-items:start; }
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:nth-child(3n + 2) { padding-block-start:clamp(28px,5vw,72px); }
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:nth-child(3n) > [data-v3-field] { aspect-ratio:1; }
}

/* Preserve the authored aspect ratio as the reserved frame. The decoded image
   must not contribute a second intrinsic grid height in the spread. */
[data-v3-composition-layout="photo-spread"] .v3-comp-photo { display:flex; flex-direction:column; align-self:start; min-width:0; }
[data-v3-composition-layout="photo-spread"] .v3-comp-photo > div[data-v3-field] { flex:none; }
[data-v3-composition-layout="photo-spread"] .v3-comp-photo > div[data-v3-field] > img { position:absolute; inset:0; }
/* Balance incomplete rows deliberately, instead of leaving an orphan plate. */
@media(min-width:768px) and (max-width:1023px) {
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:last-child:nth-child(odd) {
    grid-column:1 / -1; width:min(100%,680px); justify-self:center;
  }
}
@media(min-width:768px) {
  [data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card:last-child:nth-child(even) {
    grid-column:1 / -1; width:min(100%,860px); justify-self:center;
  }
  [data-v3-composition-layout="feature-grid"] .v3-comp-mosaic-card:last-child:nth-child(even) > [data-v3-field] { aspect-ratio:16 / 10; }
}
@media(min-width:1024px) {
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic { grid-template-columns:repeat(6,minmax(0,1fr)); }
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card { grid-column:span 2; }
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:last-child:nth-child(3n + 1) {
    grid-column:2 / 6; width:min(100%,760px); justify-self:center;
  }
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:last-child:nth-child(3n + 1) > [data-v3-field] { aspect-ratio:16 / 10; }
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:nth-last-child(2):nth-child(3n + 1),
  [data-v3-composition-layout="staggered-grid"] .v3-comp-mosaic-card:last-child:nth-child(3n + 2) { grid-column:span 3; padding-block-start:0; }
}
`;
