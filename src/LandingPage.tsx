
import React from "react";
import { useNavigate } from "react-router-dom";
import { Cta_CenteredCard } from "@/ui/components/Cta_CenteredCard";
import { Footer_Simple } from "@/ui/components/Footer_Simple";
import { Header_Simple } from "@/ui/components/Header_Simple";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import { Primitives_Badge } from "@/ui/components/Primitives_Badge";
import { Primitives_Button } from "@/ui/components/Primitives_Button";
import { Primitives_Card } from "@/ui/components/Primitives_Card";
import { Primitives_MediaFrame } from "@/ui/components/Primitives_MediaFrame";
import { FeatherImage } from "@subframe/core";

function FastwebsLandingPage() {
    const navigate = useNavigate();
    return (
        <div className="flex h-full w-full flex-col items-start gap-2 bg-surface-page">
            <Header_Simple
                logo={
                    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                        Fastwebs
                    </span>
                }
                link1="Features"
                link2="Templates"
                link3=""
                link4=""
                action={
                    <Primitives_Button
                        size="medium"
                        onClick={() => navigate("/dashboard")}
                    >
                        Get Started
                    </Primitives_Button>
                }
            />
            <div className="flex w-full flex-col items-center bg-surface-page">
                <div className="flex w-full max-w-[1200px] flex-col items-center gap-6 px-6 py-24 mobile:px-4 mobile:py-16">
                    <Primitives_Badge variant="brand" size="medium">
                        ZERO DECISION FATIGUE
                    </Primitives_Badge>
                    <span className="max-w-[960px] text-web-display-xl font-web-display-xl text-text-primary text-center mobile:text-web-heading-1 mobile:font-web-heading-1">
                        Build your website in minutes
                    </span>
                    <span className="max-w-[760px] text-web-lead font-web-lead text-text-secondary text-center mobile:text-web-body-large mobile:font-web-body-large">
                        Struggling with website building? Hits AI limit? Here is your
                        perfect solution. FASTWEBS - No code, no chats, just quick results.
                    </span>
                    <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-4 mobile:flex-col mobile:flex-nowrap mobile:items-stretch">
                        <Primitives_Button
                            variant="primary"
                            size="large"
                            onClick={() => navigate("/dashboard")}
                        >
                            Start Building Free
                        </Primitives_Button>
                        <Primitives_Button
                            variant="outline"
                            size="large"
                            onClick={() => {
                                const el = document.getElementById("templates-section");
                                el?.scrollIntoView({ behavior: "smooth" });
                            }}
                        >
                            View Templates
                        </Primitives_Button>
                    </div>
                </div>
            </div>
            <div id="templates-section" className="flex w-full flex-col items-center bg-surface-subtle">
                <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
                    <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">
                        Templates for every industry
                    </span>
                    <div className="flex w-full flex-wrap items-center justify-center gap-2">
                        <Primitives_Badge variant="brand" size="medium">
                            All
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Healthcare
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Trades &amp; Home Services
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Law &amp; Professional
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Education
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Beauty &amp; Wellness
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Fitness
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Real Estate
                        </Primitives_Badge>
                    </div>
                    <div className="flex w-full flex-col items-start gap-6 mobile:gap-4">
                        <div className="flex w-full gap-6 items-stretch mobile:flex-col mobile:gap-4">
                            <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                                <Platform_TemplateCard
                                    className="cursor-pointer transition-transform hover:-translate-y-1"
                                    onClick={() => navigate("/templates/carepulse")}
                                    category="Healthcare"
                                    name="Smith Dental"
                                    description="A clean, trustworthy practice site with online booking and service pages."
                                    ctaLabel="Preview template"
                                    media={
                                        <Primitives_MediaFrame aspectRatio="16-9" corner="large">
                                            <div className="flex flex-col items-center gap-2">
                                                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                                                <span className="text-web-small font-web-small text-text-muted">
                                                    Live site preview
                                                </span>
                                            </div>
                                        </Primitives_MediaFrame>
                                    }
                                />
                            </div>
                            <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                                <Platform_TemplateCard
                                    className="cursor-pointer transition-transform hover:-translate-y-1"
                                    onClick={() => navigate("/templates/carepulse")}
                                    category="Healthcare"
                                    name="Lumen Health"
                                    description="A calm, modern clinic site built around appointment requests."
                                    ctaLabel="Preview template"
                                    media={
                                        <Primitives_MediaFrame aspectRatio="16-9" corner="large">
                                            <div className="flex flex-col items-center gap-2">
                                                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                                                <span className="text-web-small font-web-small text-text-muted">
                                                    Live site preview
                                                </span>
                                            </div>
                                        </Primitives_MediaFrame>
                                    }
                                />
                            </div>
                            <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                                <Platform_TemplateCard
                                    className="cursor-pointer transition-transform hover:-translate-y-1"
                                    onClick={() => navigate("/templates/buildcraft")}
                                    category="Trades & Home Services"
                                    name="Hartwell Plumbing"
                                    description="A bold, high-contrast site with fast quote forms and service areas."
                                    ctaLabel="Preview template"
                                    media={
                                        <Primitives_MediaFrame aspectRatio="16-9" corner="large">
                                            <div className="flex flex-col items-center gap-2">
                                                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                                                <span className="text-web-small font-web-small text-text-muted">
                                                    Live site preview
                                                </span>
                                            </div>
                                        </Primitives_MediaFrame>
                                    }
                                />
                            </div>
                        </div>
                        <div className="flex w-full gap-6 items-stretch mobile:flex-col mobile:gap-4">
                            <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                                <Platform_TemplateCard
                                    className="cursor-pointer transition-transform hover:-translate-y-1"
                                    onClick={() => navigate("/templates/apex")}
                                    category="Law & Professional"
                                    name="Parker & Wells Law"
                                    description="An authoritative firm site with practice areas and case results."
                                    ctaLabel="Preview template"
                                    media={
                                        <Primitives_MediaFrame aspectRatio="16-9" corner="large">
                                            <div className="flex flex-col items-center gap-2">
                                                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                                                <span className="text-web-small font-web-small text-text-muted">
                                                    Live site preview
                                                </span>
                                            </div>
                                        </Primitives_MediaFrame>
                                    }
                                />
                            </div>
                            <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                                <Platform_TemplateCard
                                    category="Education"
                                    name="Brightpath Tutoring"
                                    description="A friendly learning site with programs, pricing and enrollment."
                                    ctaLabel="Preview template"
                                    media={
                                        <Primitives_MediaFrame aspectRatio="16-9" corner="large">
                                            <div className="flex flex-col items-center gap-2">
                                                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                                                <span className="text-web-small font-web-small text-text-muted">
                                                    Live site preview
                                                </span>
                                            </div>
                                        </Primitives_MediaFrame>
                                    }
                                />
                            </div>
                            <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
                                <Platform_TemplateCard
                                    category="Fitness"
                                    name="Summit Fitness"
                                    description="An energetic gym site with class schedules and membership plans."
                                    ctaLabel="Preview template"
                                    media={
                                        <Primitives_MediaFrame aspectRatio="16-9" corner="large">
                                            <div className="flex flex-col items-center gap-2">
                                                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                                                <span className="text-web-small font-web-small text-text-muted">
                                                    Live site preview
                                                </span>
                                            </div>
                                        </Primitives_MediaFrame>
                                    }
                                />
                            </div>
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
                                        Smart forms only ask what your industry needs. See changes
                                        live.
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
            <Footer_Simple
                logo={
                    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                        Fastwebs
                    </span>
                }
                link1="Features"
                link2="Templates"
                link3="Privacy"
                link4="Terms"
                copyright="© 2026 Fastwebs. All rights reserved."
            />
        </div>
    );
}

export default FastwebsLandingPage;