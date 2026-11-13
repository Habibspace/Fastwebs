import React from "react";
import {
  Template_CarePulse,
  Template_Apex,
  Template_BuildCraft,
} from "@/ui";
import type { TemplateData } from "./types";

export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  sectorLabel: string;
  description: string;
  defaultData: TemplateData;
  component: React.ComponentType<{ className?: string }>;
}

export const TEMPLATES: Record<string, TemplateDefinition> = {
  carepulse: {
    id: "carepulse",
    name: "CarePulse",
    category: "Healthcare",
    sectorLabel: "MEDICAL",
    description: "A calm, modern clinic & healthcare practice site built around appointment requests.",
    component: Template_CarePulse,
    defaultData: {
      siteName: "CarePulse Health",
      heroHeading: "Exceptional Medical Care for You & Your Family",
      heroEyebrow: "Accepting new patients",
      heroDescription: "Comprehensive healthcare services delivered by compassionate, board-certified specialists.",
      doctorBio: "Board-certified lead practitioner with over 15 years of dedicated community clinical care.",
      service1: "Primary Care",
      service2: "Specialized Diagnostics",
      service3: "Pediatric & Family Care",
      contactPhone: "(555) 019-2831",
    },
  },
  apex: {
    id: "apex",
    name: "Apex",
    category: "Law & Professional",
    sectorLabel: "LEGAL",
    description: "An authoritative legal firm site with practice areas, case results, and consultation booking.",
    component: Template_Apex,
    defaultData: {
      siteName: "Apex Legal Partners",
      heroHeading: "Dedicated Legal Defense & High-Stakes Corporate Counsel",
      heroEyebrow: "Corporate and litigation counsel",
      heroDescription: "Over 25 years of proven legal representation protecting your business, assets, and reputation.",
      doctorBio: "Senior managing partner specializing in complex commercial dispute resolution.",
      service1: "Corporate & Business Law",
      service2: "Commercial Litigation & Dispute Resolution",
      service3: "Intellectual Property Protection",
      contactPhone: "555-014-9900",
    },
  },
  buildcraft: {
    id: "buildcraft",
    name: "BuildCraft",
    category: "Trades & Home Services",
    sectorLabel: "TRADES",
    description: "A high-contrast construction & trades site with fast quote forms and service highlights.",
    component: Template_BuildCraft,
    defaultData: {
      siteName: "BuildCraft Contractors",
      heroHeading: "Building Quality Commercial & Residential Spaces That Last",
      heroEyebrow: "Licensed & Insured General Contractors",
      heroDescription: "From complete commercial build-outs to custom residential renovations, we deliver on time and within budget.",
      doctorBio: "Master builder with 20+ years executing residential builds and commercial fit-outs.",
      service1: "Commercial Construction",
      service2: "Custom Residential Renovations",
      service3: "Project Management & Design-Build",
      contactPhone: "555-018-4422",
    },
  },
};

export function getTemplate(id?: string): TemplateDefinition | undefined {
  if (!id) return undefined;
  return TEMPLATES[id.toLowerCase()];
}

export const TEMPLATE_LIST = Object.values(TEMPLATES);
