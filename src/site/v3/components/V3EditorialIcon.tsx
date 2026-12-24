import type { SVGProps } from "react";

const paths = {
  left: "M20 12H4m6-6-6 6 6 6",
  right: "M4 12h16m-6-6 6 6-6 6",
  external: "M6 18 18 6M9 6h9v9",
  instagram: "M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zm11 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm2-5h.01",
  linkedin: "M6 10v8m0-11h.01m5 3v8m0-5a3 3 0 0 1 6 0v5",
  facebook: "M15 5h-1.5A2.5 2.5 0 0 0 11 7.5V20m-3-9h7",
};
export type V3EditorialIconName = keyof typeof paths;

export function V3EditorialIcon({name,...props}:SVGProps<SVGSVGElement> & {name:V3EditorialIconName}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}><path d={paths[name]}/></svg>;
}
