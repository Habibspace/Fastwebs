import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Primitives_Badge,
  Primitives_Button,
  Primitives_FormField,
} from "@/ui";
import { getTemplate, TEMPLATES, TEMPLATE_LIST } from "@/templates/registry";
import type { TemplateData } from "@/templates/types";
import { TemplateRenderer } from "@/templates/TemplateRenderer";

export default function EditorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTemplate = searchParams.get("template") || "carepulse";
  const [activeTemplateId, setActiveTemplateId] = useState(
    TEMPLATES[queryTemplate.toLowerCase()] ? queryTemplate.toLowerCase() : "carepulse"
  );

  const activeDef = getTemplate(activeTemplateId) || TEMPLATES.carepulse;

  // Template editable state initialized from template defaults
  const [templateData, setTemplateData] = useState<TemplateData>(activeDef.defaultData);
  const [isPublished, setIsPublished] = useState(false);

  // When active template changes, load its default data if not already customized
  const handleSelectTemplate = (id: string) => {
    setActiveTemplateId(id);
    setSearchParams({ template: id });
    const nextDef = getTemplate(id);
    if (nextDef) {
      setTemplateData(nextDef.defaultData);
      setIsPublished(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get("template");
    if (q && TEMPLATES[q.toLowerCase()] && q.toLowerCase() !== activeTemplateId) {
      setActiveTemplateId(q.toLowerCase());
      setTemplateData(TEMPLATES[q.toLowerCase()].defaultData);
    }
  }, [searchParams]);

  const updateField = (field: keyof TemplateData, value: string) => {
    setTemplateData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Top Banner Navigation */}
      <div className="flex w-full items-center justify-between border-b border-solid border-border-subtle bg-surface-page px-6 py-3 gap-4 mobile:px-4">
        <div className="flex items-center gap-4 mobile:gap-3">
          <Link
            to="/"
            className="text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80 transition-opacity"
          >
            Fastwebs
          </Link>
          <span className="text-web-small font-web-small text-text-muted mobile:hidden">
            Editor &gt; {activeDef.name} ({activeDef.category})
          </span>
        </div>

        {/* Template Switcher Pills */}
        <div className="flex items-center gap-2">
          <span className="text-web-small font-web-small text-text-muted hidden sm:inline">
            Template:
          </span>
          <div className="flex items-center gap-1 bg-surface-subtle p-1 rounded-lg border border-solid border-border-subtle">
            {TEMPLATE_LIST.map((t) => (
              <button
                key={t.id}
                onClick={() => handleSelectTemplate(t.id)}
                type="button"
                className={`text-web-small font-web-small px-3 py-1 rounded-md transition-all ${
                  t.id === activeTemplateId
                    ? "bg-surface-page text-text-primary font-medium shadow-sm"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/dashboard">
            <Primitives_Button variant="ghost" size="small">
              ← Dashboard
            </Primitives_Button>
          </Link>
        </div>
      </div>

      {/* Main Workspace: Left Editor Sidebar + Right Live Preview */}
      <div className="flex w-full flex-1 items-stretch mobile:flex-col">
        {/* Editor Form Sidebar */}
        <div className="flex w-[380px] flex-none flex-col items-start gap-5 border-r border-solid border-border-subtle bg-surface-subtle px-6 py-8 mobile:w-full mobile:px-4 mobile:py-6 mobile:border-b mobile:border-r-0">
          <div className="flex w-full items-center justify-between">
            <Primitives_Badge variant="accent" size="medium">
              {activeDef.sectorLabel}
            </Primitives_Badge>
            <span className="text-web-caption text-text-muted">Live Auto-Sync</span>
          </div>

          <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
            Sector-Specific Form
          </span>

          {/* Business / Practice Name */}
          <Primitives_FormField label="Business / Practice Name" helpText="">
            <Primitives_FormField.Input
              placeholder="e.g. Smith Dental"
              value={templateData.siteName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("siteName", e.target.value)
              }
            />
          </Primitives_FormField>

          {/* HERO HEADLINE - The Core Live Editable Field */}
          <Primitives_FormField
            label="Headline"
            helpText="Changes appear immediately in the live preview on the right"
          >
            <Primitives_FormField.Input
              placeholder="e.g. Gentle Care for Your Family"
              value={templateData.heroHeading}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("heroHeading", e.target.value)
              }
            />
          </Primitives_FormField>

          {/* Eyebrow / Tagline */}
          <Primitives_FormField label="Eyebrow / Sub-tagline" helpText="">
            <Primitives_FormField.Input
              placeholder="e.g. Accepting new patients"
              value={templateData.heroEyebrow || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("heroEyebrow", e.target.value)
              }
            />
          </Primitives_FormField>

          {/* Hero Description */}
          <div className="flex w-full flex-col items-start gap-2">
            <span className="text-web-small font-web-small text-text-primary">
              Hero Description
            </span>
            <div className="flex h-24 w-full flex-none items-start rounded-lg border border-solid border-border-strong bg-surface-page px-3 py-3 focus-within:border-2 focus-within:border-solid focus-within:border-focus-ring">
              <textarea
                className="grow shrink-0 basis-0 self-stretch text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted resize-none bg-transparent"
                placeholder="Brief summary of services..."
                value={templateData.heroDescription || ""}
                onChange={(e) => updateField("heroDescription", e.target.value)}
              />
            </div>
          </div>

          {/* Service Highlights */}
          <span className="text-web-small font-web-small font-medium text-text-primary pt-2">
            Featured Services
          </span>
          <Primitives_FormField label="Service 1" helpText="">
            <Primitives_FormField.Input
              placeholder="Service 1 (e.g. Cleaning)"
              value={templateData.service1 || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("service1", e.target.value)
              }
            />
          </Primitives_FormField>

          <Primitives_FormField label="Service 2" helpText="">
            <Primitives_FormField.Input
              placeholder="Service 2 (e.g. Whitening)"
              value={templateData.service2 || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("service2", e.target.value)
              }
            />
          </Primitives_FormField>

          <Primitives_FormField label="Service 3" helpText="">
            <Primitives_FormField.Input
              placeholder="Service 3 (e.g. Implants)"
              value={templateData.service3 || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("service3", e.target.value)
              }
            />
          </Primitives_FormField>

          {/* Contact Phone */}
          <Primitives_FormField label="Contact Phone" helpText="">
            <Primitives_FormField.Input
              type="tel"
              placeholder="555-0123"
              value={templateData.contactPhone || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateField("contactPhone", e.target.value)
              }
            />
          </Primitives_FormField>

          {/* Publish Site Button */}
          <Primitives_Button
            className="h-12 w-full flex-none self-stretch mt-3"
            variant={isPublished ? "secondary" : "primary"}
            size="large"
            onClick={() => setIsPublished(true)}
          >
            {isPublished ? "✓ Changes Published" : "Publish Site"}
          </Primitives_Button>
        </div>

        {/* Live Preview Area */}
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 bg-surface-muted px-6 py-8 mobile:px-4 mobile:py-6 overflow-x-hidden">
          <div className="flex w-full items-center justify-between">
            <Primitives_Badge variant="success" size="small" dot={true}>
              LIVE PREVIEW — {activeDef.name.toUpperCase()}
            </Primitives_Badge>
            <div className="flex items-center gap-2">
              <span className="text-web-small text-text-muted">
                Rendering through Client Template System
              </span>
            </div>
          </div>

          {/* Rendered Live Template Frame */}
          <div className="w-full overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page shadow-md transition-all">
            <TemplateRenderer
              templateId={activeTemplateId}
              data={templateData}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
