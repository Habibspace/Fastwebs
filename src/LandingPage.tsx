
import React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Cta_CenteredCard } from "@/ui/components/Cta_CenteredCard";
import { SiteFooter, SiteHeader } from "@/pages/site/SiteChrome";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import { Primitives_Badge } from "@/ui/components/Primitives_Badge";
import { Primitives_Button } from "@/ui/components/Primitives_Button";
import { Primitives_Card } from "@/ui/components/Primitives_Card";
import { CARD_THUMB_HEIGHT, TemplateThumbnail } from "@/site/TemplatePreview";
import { PUBLIC_TEMPLATE_CATALOG } from "@/templates/catalogMeta";
import { filterByIndustry, listIndustries } from "@/site/catalogue";
import { BRAND_NAME_PARAM, DETAIL_KEYS, brandDetailsFromParams, normalizeBrandName, normalizeDetail, type BrandDetails } from "@/site/personalize";
import { viewerPath } from "@/site/share";
import { HeroPersonalizer } from "@/pages/landing/HeroPersonalizer";
import { NicheFilter } from "@/pages/landing/NicheFilter";

function FastwebsLandingPage() {
    // The business name and industry are plain state here, mirrored into the address so Back from a template
    // restores them. (Typing must not wait on the router, so the address follows the fields, not the other way round.)
    const [params, setParams] = useSearchParams();
    const allTemplates = PUBLIC_TEMPLATE_CATALOG;
    const industries = listIndustries(allTemplates);
    const [nameInput, setNameInput] = React.useState(() => params.get(BRAND_NAME_PARAM) ?? "");
    const [chosenIndustry, setIndustry] = React.useState(() => params.get("industry") ?? "");
    // Contact details (phone, email, social profiles). Hidden in the hero until the person opens them.
    const [detailsInput, setDetailsInput] = React.useState<BrandDetails>(() => brandDetailsFromParams(params));
    const setDetail = (key: (typeof DETAIL_KEYS)[number], value: string) =>
        setDetailsInput((prev) => ({ ...prev, [key]: value }));
    const industry = industries.includes(chosenIndustry) ? chosenIndustry : "";
    React.useEffect(() => {
        const next = new URLSearchParams(params);
        const setOrDelete = (key: string, value: string) => {
            if (value) next.set(key, value);
            else next.delete(key);
        };
        setOrDelete(BRAND_NAME_PARAM, nameInput);
        setOrDelete("industry", industry);
        for (const key of DETAIL_KEYS) setOrDelete(key, normalizeDetail(detailsInput[key]));
        if (next.toString() === params.toString()) return;
        setParams(next, { replace: true });
    }, [nameInput, industry, detailsInput, params, setParams]);
    const brandName = normalizeBrandName(nameInput);
    const visibleTemplates = filterByIndustry(allTemplates, industry);
    const navigate = useNavigate();
    return (
        <div className="flex h-full w-full flex-col items-start gap-2 bg-surface-page">
            <SiteHeader />
            <div className="flex w-full flex-col items-center bg-surface-page">
                <div className="flex w-full max-w-[1200px] flex-col items-center gap-6 px-6 pb-12 pt-16 mobile:px-4 mobile:pb-8 mobile:pt-12">
                    <Primitives_Badge variant="brand" size="medium">
                        Made For Freelancers
                    </Primitives_Badge>
                    <div className="flex max-w-[960px] flex-col items-center text-center">
                        <span className="text-web-display-xl font-web-display-xl text-text-primary text-center mobile:text-web-heading-1 mobile:font-web-heading-1">
                            Build your website
                        </span>
                        <span className="text-web-display-xl font-web-display-xl text-text-primary text-center mobile:text-web-heading-1 mobile:font-web-heading-1">
                            in minutes
                        </span>
                    </div>
                    <div className="flex max-w-[760px] flex-col items-center gap-1 text-web-lead font-web-lead text-text-secondary text-center mobile:text-web-body-large mobile:font-web-body-large">
                        <span>Your clients need websites. You need a faster way to build them. Meet Fastwebs.</span>
                        <span>Just put your brand name, select a template, and send to your client.</span>
                    </div>
                    <div className="mt-2 flex w-full justify-center">
                        <HeroPersonalizer
                            name={nameInput}
                            onNameChange={setNameInput}
                            details={detailsInput}
                            onDetailChange={setDetail}
                        />
                    </div>
                </div>
            </div>
            <div id="templates-section" className="flex w-full flex-col items-center bg-surface-subtle">
                <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 pb-24 pt-8 mobile:gap-8 mobile:px-4 mobile:pb-16 mobile:pt-6">
                    {/* Industry filter: one chip per industry that has a template, so every chip shows something. */}
                    <NicheFilter
                        options={["All", ...industries]}
                        active={industry || "All"}
                        onSelect={(name) => setIndustry(name === "All" ? "" : name)}
                    />
                    <div className="flex w-full flex-col items-start gap-6 mobile:gap-4">
                        {/* One card per registered template, in the same order and markup as the marketplace page. */}
                        <div id="template-grid" className="grid w-full grid-cols-3 gap-6 items-stretch tablet:grid-cols-2 mobile:grid-cols-1 mobile:gap-4">
                            {visibleTemplates.map((t, index) => {
                                // The brand leads, as typed in the box above (falling back to the template's name); the niche sits on the right.
                                const shownName = brandName || t.name;
                                return (
                                    <Link
                                        key={t.id}
                                        to={viewerPath(t.id, { name: brandName, ...detailsInput })}
                                        aria-label={`${shownName} ${t.category} template`}
                                        className="flex w-full flex-col items-start rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                                    >
                                        <Platform_TemplateCard
                                            className="cursor-pointer transition-transform hover:-translate-y-1"
                                            category={t.category}
                                            name={shownName}
                                            media={
                                                <TemplateThumbnail
                                                    id={t.id}
                                                    bleed
                                                    height={CARD_THUMB_HEIGHT}
                                                    thumbnailUrl={t.thumbnailUrl}
                                                    thumbnailWidth={t.thumbnailWidth}
                                                    thumbnailHeight={t.thumbnailHeight}
                                                    priority={index < 3}
                                                />
                                            }
                                        />
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex w-full flex-col items-center bg-surface-page">
                <div className="flex w-full max-w-[1200px] flex-col items-center gap-12 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
                    <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">
                        From zero to live in three steps.
                    </span>
                    <div className="flex w-full gap-6 items-stretch mobile:flex-col mobile:gap-4">
                        <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                            <Primitives_Card
                                className="w-full grow shrink-0 basis-0"
                                variant="surface-subtle"
                                density="spacious"
                                bordered={true}
                            >
                                <div className="flex w-full flex-col items-start gap-4">
                                    <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-surface-brand">
                                        <span className="text-web-heading-4 font-web-heading-4 text-text-on-brand">
                                            1
                                        </span>
                                    </div>
                                    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                                        Select Your Sector
                                    </span>
                                    <span className="text-web-body font-web-body text-text-secondary">
                                        Pick your industry and get curated templates instantly.
                                    </span>
                                </div>
                            </Primitives_Card>
                        </div>
                        <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                            <Primitives_Card
                                className="w-full grow shrink-0 basis-0"
                                variant="surface-subtle"
                                density="spacious"
                                bordered={true}
                            >
                                <div className="flex w-full flex-col items-start gap-4">
                                    <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-surface-brand">
                                        <span className="text-web-heading-4 font-web-heading-4 text-text-on-brand">
                                            2
                                        </span>
                                    </div>
                                    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                                        Fill In the Details
                                    </span>
                                    <span className="text-web-body font-web-body text-text-secondary">
                                        Add only what you have. Start with a name and phone. See
                                        changes live.
                                    </span>
                                </div>
                            </Primitives_Card>
                        </div>
                        <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                            <Primitives_Card
                                className="w-full grow shrink-0 basis-0"
                                variant="surface-subtle"
                                density="spacious"
                                bordered={true}
                            >
                                <div className="flex w-full flex-col items-start gap-4">
                                    <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-surface-brand">
                                        <span className="text-web-heading-4 font-web-heading-4 text-text-on-brand">
                                            3
                                        </span>
                                    </div>
                                    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                                        Launch Your Site
                                    </span>
                                    <span className="text-web-body font-web-body text-text-secondary">
                                        One click to publish your client&#39;s demo site on a custom
                                        subdomain.
                                    </span>
                                </div>
                            </Primitives_Card>
                        </div>
                    </div>
                </div>
            </div>
            <Cta_CenteredCard
                heading="Ready to build sites your clients actually love?"
                description=""
                actions={
                    <Primitives_Button
                        variant="inverse"
                        size="large"
                        onClick={() => navigate("/dashboard")}
                    >
                        Start Building — It&#39;s Free
                    </Primitives_Button>
                }
            />
            <SiteFooter />
        </div>
    );
}

export default FastwebsLandingPage;
