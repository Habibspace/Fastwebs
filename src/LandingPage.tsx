
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Cta_CenteredCard } from "@/ui/components/Cta_CenteredCard";
import { Footer_Simple } from "@/ui/components/Footer_Simple";
import { Header_Simple } from "@/ui/components/Header_Simple";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import { Primitives_Badge } from "@/ui/components/Primitives_Badge";
import { Primitives_Button } from "@/ui/components/Primitives_Button";
import { Primitives_Card } from "@/ui/components/Primitives_Card";
import { Primitives_MediaFrame } from "@/ui/components/Primitives_MediaFrame";
import { FeatherImage, FeatherSearch } from "@subframe/core";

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
                link1={<Link to="/features" className="transition-colors hover:text-text-primary">Features</Link>}
                link2={<Link to="/templates" className="transition-colors hover:text-text-primary">Templates</Link>}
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
                    <span className="max-w-[760px] text-web-lead font-web-lead text-text-secondary text-center mobile:text-web-body-large mobile:font-web-body-large">
                        Your clients need websites. You need a faster way to build them.
                        Meet Fastwebs. Just choose a template, launch and send to your
                        clients.
                    </span>
                    <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-4 mobile:flex-col mobile:flex-nowrap mobile:items-stretch">
                        <Primitives_Button
                            variant="primary"
                            size="large"
                            onClick={() => navigate("/dashboard")}
                        >
                            Start Building - Free
                        </Primitives_Button>
                        <button
                            type="button"
                            className="flex h-12 items-center justify-center gap-2 rounded-lg border border-solid border-neutral-border bg-surface-page px-6 cursor-pointer mobile:w-full"
                            onClick={() => {
                                const el = document.getElementById("templates-section");
                                el?.scrollIntoView({ behavior: "smooth" });
                            }}
                        >
                            <span className="text-web-body-large font-web-body-large text-text-primary">
                                Search Templates
                            </span>
                            <FeatherSearch className="text-web-body-large font-web-body-large text-text-primary" />
                        </button>
                    </div>
                </div>
            </div>
            <div id="templates-section" className="flex w-full flex-col items-center bg-surface-subtle">
                <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
                    <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">
                        Templates for your niche
                    </span>
                    <div className="flex w-full flex-wrap items-center justify-center gap-2">
                        <Primitives_Badge variant="brand" size="medium">
                            All
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Healthcare
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Home Services
                        </Primitives_Badge>
                        <Primitives_Badge variant="neutral" size="medium">
                            Legal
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
                                    onClick={() => navigate("/templates/smithdental")}
                                    category="Healthcare"
                                    name="Smith Dental"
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
                                    category="Home Services"
                                    name="Hartwell Plumbing"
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
                                    category="Legal"
                                    name="Parker & Wells Law"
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
            <Footer_Simple
                logo={
                    <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                        Fastwebs
                    </span>
                }
                link1={<Link to="/features" className="transition-colors hover:text-text-primary">Features</Link>}
                link2={<Link to="/templates" className="transition-colors hover:text-text-primary">Templates</Link>}
                link3={<Link to="/privacy" className="transition-colors hover:text-text-primary">Privacy</Link>}
                link4={<Link to="/terms" className="transition-colors hover:text-text-primary">Terms</Link>}
                copyright="© 2026 Fastwebs. All rights reserved."
            />
        </div>
    );
}

export default FastwebsLandingPage;
