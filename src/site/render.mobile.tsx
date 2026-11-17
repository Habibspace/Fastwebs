// Mobile layouts. These are purpose-built phone designs, not the desktop sections
// squeezed into a narrow column: sticky top bar with a menu, thumb-sized buttons,
// swipeable card rails, list rows instead of grids, and a persistent action bar.
//
// They read the same section props as the desktop renderers, so Pitch Mode, Build
// Mode and text/image selection all keep working in the mobile view.
//
// A variant with no entry here falls back to its desktop renderer (which is still
// responsive), so a new template works on mobile from day one and can adopt
// bespoke mobile layouts section by section.

import React, { useState } from "react";
import { FeatherChevronRight, FeatherMenu, FeatherPhone, FeatherX } from "@subframe/core";
import { Primitives_Button } from "@/ui";
import type { SectionType } from "./types";
import type { VariantRender } from "./render";
import type { VariantIdOf } from "./registry";
import { safeImageUrl } from "./urls";

const RAIL = "flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const Eyebrow = ({ children }: { children: React.ReactNode }) =>
  children ? <span className="text-web-eyebrow font-web-eyebrow uppercase text-text-link">{children}</span> : null;

const SectionTitle = ({ eyebrow, heading }: { eyebrow?: string; heading: string }) => (
  <div className="flex flex-col gap-2 px-5">
    {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
    <span className="text-web-heading-3 font-web-heading-3 text-text-primary">{heading}</span>
  </div>
);

const Photo = ({ url, className, alt }: { url: string; className: string; alt: string }) => {
  const src = safeImageUrl(url);
  return src ? (
    <img src={src} alt={alt} className={`w-full object-cover ${className}`} />
  ) : (
    <div className={`w-full bg-surface-muted ${className}`} />
  );
};

function MobileHeader({ name, links, cta }: { name: string; links: string[]; cta: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative w-full border-b border-solid border-border-subtle bg-surface-page">
      <div className="flex h-14 items-center justify-between pl-5 pr-2">
        <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{name}</span>
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full text-text-primary hover:bg-surface-subtle"
        >
          {open ? <FeatherX className="text-web-heading-4" /> : <FeatherMenu className="text-web-heading-4" />}
        </button>
      </div>
      {open ? (
        <nav className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-solid border-border-subtle bg-surface-page px-5 pb-5 pt-2 shadow-lg">
          {links.filter(Boolean).map((label) => (
            <span
              key={label}
              className="flex items-center justify-between border-b border-solid border-border-subtle py-3.5 text-web-body-large font-web-body-large text-text-primary"
            >
              {label}
              <FeatherChevronRight className="text-text-muted" />
            </span>
          ))}
          {cta ? (
            <Primitives_Button className="mt-4 w-full" variant="primary" size="large">
              {cta}
            </Primitives_Button>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

const header: VariantRender = ({ brand, get }) => (
  <MobileHeader name={brand.name} links={[get("link1"), get("link2"), get("link3"), get("link4")]} cta={get("ctaLabel")} />
);

const heroPhoto: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col gap-7 px-5 pb-10 pt-8">
    <div className="flex flex-col gap-4">
      <Eyebrow>{get("eyebrow")}</Eyebrow>
      <span className="text-web-heading-2 font-web-heading-2 text-text-primary">{get("heading")}</span>
      <span className="text-web-body font-web-body text-text-secondary">{get("description")}</span>
    </div>
    <div className="flex flex-col gap-3">
      <Primitives_Button className="w-full" variant="primary" size="large">{get("primaryLabel")}</Primitives_Button>
      {get("secondaryLabel") ? (
        <Primitives_Button className="w-full" variant="outline" size="large">{get("secondaryLabel")}</Primitives_Button>
      ) : null}
    </div>
    <Photo alt={get("photoAlt")} url={get("imageUrl")} className="aspect-[4/5] rounded-3xl" />
  </div>
);

const heroCentered: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col items-center gap-5 px-5 py-12 text-center">
    <Eyebrow>{get("eyebrow")}</Eyebrow>
    <span className="text-web-heading-2 font-web-heading-2 text-text-primary">{get("heading")}</span>
    <span className="text-web-body font-web-body text-text-secondary">{get("description")}</span>
    <div className="flex w-full flex-col gap-3 pt-2">
      <Primitives_Button className="w-full" variant="primary" size="large">{get("primaryLabel")}</Primitives_Button>
      {get("secondaryLabel") ? (
        <Primitives_Button className="w-full" variant="outline" size="large">{get("secondaryLabel")}</Primitives_Button>
      ) : null}
    </div>
  </div>
);

const stats: VariantRender = ({ get }) => (
  <div className="grid w-full grid-cols-2 gap-3 px-5 pb-10">
    {[1, 2, 3, 4].map((n) => (
      <div key={n} className="flex flex-col gap-1 rounded-2xl border border-solid border-border-subtle bg-surface-subtle p-4">
        <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{get(`stat${n}Value`)}</span>
        <span className="text-web-small font-web-small text-text-muted">{get(`stat${n}Label`)}</span>
      </div>
    ))}
  </div>
);

const servicesList: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col gap-6 pb-12 pt-4">
    <SectionTitle eyebrow={get("eyebrow")} heading={get("heading")} />
    <div className="flex flex-col px-5">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div key={n} className="flex items-start gap-4 border-t border-solid border-border-subtle py-4">
          <span className="w-6 flex-none pt-0.5 text-web-small font-web-small text-text-muted">{String(n).padStart(2, "0")}</span>
          <div className="flex min-w-0 grow flex-col gap-1">
            <span className="text-web-body-large font-web-body-large font-medium text-text-primary">{get(`card${n}Title`)}</span>
            <span className="text-web-small font-web-small text-text-secondary">{get(`card${n}Body`)}</span>
          </div>
          <FeatherChevronRight className="mt-1 flex-none text-text-muted" />
        </div>
      ))}
      {get("linkLabel") ? (
        <span className="border-t border-solid border-border-subtle pt-4 text-web-body font-web-body font-medium text-text-link">{get("linkLabel")}</span>
      ) : null}
    </div>
  </div>
);

const about: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col gap-6 pb-12 pt-4">
    <div className="px-5">
      <Photo alt={get("photoAlt")} url={get("imageUrl")} className="aspect-[4/3] rounded-3xl" />
    </div>
    <SectionTitle eyebrow={get("eyebrow")} heading={get("heading")} />
    <div className="flex flex-col gap-5 px-5">
      {[1, 2, 3].map((n) => (
        <div key={n} className="flex flex-col gap-1 border-l-2 border-solid border-border-strong pl-4">
          <span className="text-web-body font-web-body font-medium text-text-primary">{get(`item${n}Title`)}</span>
          <span className="text-web-small font-web-small text-text-secondary">{get(`item${n}Body`)}</span>
        </div>
      ))}
    </div>
  </div>
);

const team: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col gap-6 pb-12 pt-4">
    <SectionTitle eyebrow={get("eyebrow")} heading={get("heading")} />
    <div className={RAIL}>
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="flex w-[72%] flex-none snap-center flex-col overflow-hidden rounded-3xl border border-solid border-border-subtle bg-surface-subtle"
        >
          <Photo alt={get(`member${n}Name`)} url={get(`member${n}Image`)} className="aspect-[4/5]" />
          <div className="flex flex-col gap-1 p-4">
            <span className="text-web-body-large font-web-body-large font-medium text-text-primary">{get(`member${n}Name`)}</span>
            <span className="text-web-small font-web-small text-text-link">{get(`member${n}Role`)}</span>
            <span className="pt-1 text-web-small font-web-small text-text-secondary">{get(`member${n}Bio`)}</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const testimonials: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col gap-6 pb-12 pt-4">
    <SectionTitle eyebrow={get("eyebrow")} heading={get("heading")} />
    <div className={RAIL}>
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="flex w-[84%] flex-none snap-center flex-col justify-between gap-5 rounded-3xl border border-solid border-border-subtle bg-surface-subtle p-5"
        >
          <span className="text-web-body font-web-body text-text-primary">{get(`review${n}Quote`)}</span>
          <div className="flex flex-col">
            <span className="text-web-small font-web-small font-medium text-text-primary">{get(`review${n}Author`)}</span>
            <span className="text-web-small font-web-small text-text-muted">{get(`review${n}Role`)}</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const ctaCard: VariantRender = ({ get }) => (
  <div className="w-full px-5 pb-12">
    <div className="flex w-full flex-col gap-5 rounded-3xl bg-surface-brand p-6">
      <div className="flex flex-col gap-2">
        <span className="text-web-heading-3 font-web-heading-3 text-text-inverse">{get("heading")}</span>
        <span className="text-web-body font-web-body text-text-link-inverse">{get("description")}</span>
      </div>
      <div className="theme-light contents">
        <Primitives_Button className="w-full" variant="inverse" size="large">{get("primaryLabel")}</Primitives_Button>
        {get("secondaryLabel") ? (
          <Primitives_Button className="w-full" variant="inverse-outline" size="large">{get("secondaryLabel")}</Primitives_Button>
        ) : null}
      </div>
    </div>
  </div>
);

const location: VariantRender = ({ get }) => (
  <div className="flex w-full flex-col gap-6 pb-12 pt-4">
    <SectionTitle eyebrow={get("eyebrow")} heading={get("heading")} />
    <div className="flex flex-col px-5">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="flex items-baseline justify-between gap-4 border-t border-solid border-border-subtle py-3.5 last:border-b">
          <span className="text-web-small font-web-small text-text-muted">{get(`row${n}Label`)}</span>
          <span className="text-right text-web-body font-web-body text-text-primary">{get(`row${n}Value`)}</span>
        </div>
      ))}
    </div>
    <div className="px-5">
      <Photo alt={get("photoAlt")} url={get("imageUrl")} className="aspect-[4/3] rounded-3xl" />
    </div>
  </div>
);

const footer: VariantRender = ({ brand, get }) => (
  <div className="flex w-full flex-col items-center gap-5 border-t border-solid border-border-subtle px-5 py-8 text-center">
    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{brand.name}</span>
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
      {["link1", "link2", "link3"].map((k) =>
        get(k) ? (
          <span key={k} className="text-web-small font-web-small text-text-secondary">{get(k)}</span>
        ) : null,
      )}
    </div>
    <span className="text-web-small font-web-small text-text-muted">{get("copyright")}</span>
  </div>
);

/**
 * Purpose-built phone layouts, keyed by the same typed variant ids as the desktop renderers.
 * Variants without an entry fall back to their desktop renderer.
 */
export const MOBILE_RENDERERS: { [T in SectionType]?: { [V in VariantIdOf<T>]?: VariantRender } } = {
  header: { simple: header, dropdown: header },
  hero: { "split-photo": heroPhoto, centered: heroCentered },
  stats: { "four-up": stats },
  services: { "six-cards": servicesList },
  about: { "split-details": about },
  team: { "three-cards": team },
  testimonials: { "quote-cards": testimonials },
  cta: { band: ctaCard, centered: ctaCard },
  location: { "info-split": location },
  footer: { minimal: footer, simple: footer },
};

/** Persistent thumb-reach bar: call and book. Sticks to the bottom of the phone screen. */
export function MobileActionBar({ phone, label }: { phone: string; label: string }) {
  if (!phone && !label) return null;
  return (
    <div className="sticky bottom-0 z-30 mt-auto flex w-full gap-2 border-t border-solid border-border-subtle bg-surface-page px-4 py-3">
      {phone ? (
        <Primitives_Button className="flex-1" variant="outline" size="large" icon={<FeatherPhone />}>
          Call
        </Primitives_Button>
      ) : null}
      {label ? (
        <Primitives_Button className="flex-[2]" variant="primary" size="large">
          {label}
        </Primitives_Button>
      ) : null}
    </div>
  );
}
