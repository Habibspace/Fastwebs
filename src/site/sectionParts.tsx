// Reusable page parts for the site renderer. Plain layout built from theme tokens, so any template
// that uses these layouts gets its palette and type from the template, not from this file.

import React from "react";
import { safeImageUrl } from "./urls";

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <span className="text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-text-muted">{children}</span>
);

/** Full-width photograph with the headline and actions over a dark gradient. Without a photo it sits on the brand surface. */
export function FullBleedHero({
  imageUrl,
  alt,
  eyebrow,
  heading,
  description,
  actions,
}: {
  imageUrl: string;
  alt: string;
  eyebrow: string;
  heading: string;
  description: string;
  actions: React.ReactNode;
}) {
  const src = safeImageUrl(imageUrl);
  return (
    <div className="relative flex min-h-[680px] w-full items-end overflow-hidden bg-surface-brand mobile:min-h-[600px]">
      {src ? <img className="absolute inset-0 h-full w-full object-cover" src={src} alt={alt} /> : null}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/15 to-transparent" />
      <div className="relative flex w-full flex-col items-start gap-5 px-16 pb-20 pt-40 mobile:px-5 mobile:pb-12 mobile:pt-28">
        <span className="text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-white/80">{eyebrow}</span>
        <h2 className="max-w-[760px] text-web-display-l font-web-display-l text-white mobile:text-web-heading-1 mobile:font-web-heading-1">{heading}</h2>
        <p className="max-w-[560px] text-web-body-large font-web-body-large text-white/85">{description}</p>
        {/* The buttons sit on a photo, so they use the light tone scope in both modes (as the call-to-action card does). */}
        <div className="theme-light flex flex-wrap items-center gap-3 pt-2">{actions}</div>
      </div>
    </div>
  );
}

export interface MenuItemView {
  name: string;
  description: string;
  price: string;
}

export interface MenuCategoryView {
  title: string;
  items: MenuItemView[];
}

/** Menu categories in columns. Each row is a dish name, a leader line, the price, and a short description. */
export function MenuCategories({
  eyebrow,
  heading,
  intro,
  categories,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  categories: MenuCategoryView[];
}) {
  const visible = categories.filter((c) => c.title || c.items.length > 0);
  return (
    <div className="flex w-full flex-col gap-14 px-16 py-24 mobile:gap-10 mobile:px-5 mobile:py-14">
      <div className="flex max-w-[640px] flex-col items-start gap-3">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-web-heading-2 font-web-heading-2 text-text-primary">{heading}</h2>
        {intro ? <p className="text-web-body font-web-body text-text-secondary">{intro}</p> : null}
      </div>
      <div className={`grid w-full gap-12 mobile:grid-cols-1 mobile:gap-10 ${visible.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
        {visible.map((cat, ci) => (
          <div key={ci} className="flex flex-col gap-6">
            <h3 className="border-b border-solid border-border-strong pb-3 text-web-heading-4 font-web-heading-4 text-text-primary">{cat.title}</h3>
            {cat.items
              .filter((item) => item.name)
              .map((item, ii) => (
                <div key={ii} className="flex flex-col gap-1">
                  <div className="flex items-baseline gap-3">
                    <span className="text-web-body-large font-web-body-large text-text-primary">{item.name}</span>
                    <span className="min-w-6 flex-1 translate-y-[-4px] border-b border-dotted border-border-strong" aria-hidden />
                    <span className="flex-none text-web-body font-web-body text-text-primary">{item.price}</span>
                  </div>
                  {item.description ? <span className="text-web-small font-web-small text-text-muted">{item.description}</span> : null}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export interface GalleryPhotoView {
  src: string;
  alt: string;
}

/** One large photograph and three smaller ones. A photo with no usable address shows a quiet placeholder. */
export function GalleryMosaic({ eyebrow, heading, photos }: { eyebrow: string; heading: string; photos: GalleryPhotoView[] }) {
  const tile = (p: GalleryPhotoView | undefined, className: string) => (
    <div className={`relative overflow-hidden rounded-xl bg-surface-muted ${className}`}>
      {p && p.src ? <img className="absolute inset-0 h-full w-full object-cover" src={p.src} alt={p.alt} /> : null}
    </div>
  );
  return (
    <div className="flex w-full flex-col gap-10 px-16 py-24 mobile:gap-8 mobile:px-5 mobile:py-14">
      <div className="flex flex-col items-start gap-3">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-web-heading-2 font-web-heading-2 text-text-primary">{heading}</h2>
      </div>
      <div className="grid w-full auto-rows-[240px] grid-cols-3 gap-4 mobile:auto-rows-[150px] mobile:grid-cols-2 mobile:gap-3">
        {tile(photos[0], "col-span-2 row-span-2 mobile:col-span-2 mobile:row-span-2")}
        {tile(photos[1], "")}
        {tile(photos[2], "")}
        {tile(photos[3], "col-span-3 mobile:col-span-2")}
      </div>
    </div>
  );
}
