import { useState } from "react";
import { resolveV3LinkTarget } from "../blueprint";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

/** Editorial schedule or session directory. Group order follows the authored rows, not a hard-coded locale. */
export function V3Timetable({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (value: unknown) => typeof value === "string" ? interpolateBrandTokens(value, doc.brand).trim() : "";
  const data = section.data;
  const directory = section.options?.scheduleLayout === "directory";
  const items = Array.isArray(data.items) ? data.items : [];
  const groups = new Map<string, { label: string; rows: Array<{ item: ListItemV3; index: number }> }>();
  const [selection, setSelection] = useState("");
  for (const [index, item] of items.entries()) {
    const day = directory ? "" : text(item.day);
    const key = directory ? "directory" : day ? "day:" + day.normalize("NFKC").toLowerCase() : "unscheduled";
    const group = groups.get(key) ?? { label: day || text(data.unscheduledLabel) || "Day to be confirmed", rows: [] };
    group.rows.push({ item, index }); groups.set(key, group);
  }
  const active = interactive && !directory && section.options?.showDayFilter !== false && groups.has(selection) ? selection : "";
  const showFilter = !directory && section.options?.showDayFilter !== false && groups.size > 1;
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-timetable"
    data-schedule-layout={directory ? "directory" : "weekly"}>
    <div className="v3-timetable-inner">
      <header className="v3-timetable-intro">
        {text(data.eyebrow) && <p className="v3-timetable-kicker" data-v3-field="eyebrow">{text(data.eyebrow)}</p>}
        <h2 data-v3-field="heading">{text(data.heading)}</h2>
        {text(data.description) && <p data-v3-field="description" className="v3-timetable-lede">{text(data.description)}</p>}
        {text(data.notice) && <p className="v3-timetable-notice" data-v3-field="notice">{text(data.notice)}</p>}
      </header>
      {showFilter && <div className="v3-timetable-days" role="group" aria-label="Filter sessions by day">
        <button type="button" aria-pressed={!active} disabled={!interactive} onClick={() => setSelection("")} data-v3-field="allLabel">{text(data.allLabel) || "All days"}</button>
        {Array.from(groups, ([key, group]) => <button key={key} type="button" disabled={!interactive} aria-pressed={active === key} onClick={() => setSelection(key)}>{group.label}</button>)}
      </div>}
      {items.length === 0 && <p className="v3-timetable-empty" data-v3-field="emptyLabel">{text(data.emptyLabel) || "No sessions have been listed yet."}</p>}
      {Array.from(groups, ([key, group]) => (!active || active === key) && <div key={key} className="v3-timetable-group">
        {!directory && <h3 className="v3-timetable-day" data-v3-field={key === "unscheduled" ? "unscheduledLabel" : `items[${group.rows[0]!.index}].day`}>{group.label}</h3>}
        <ul className="v3-timetable-rows" role="list">
          {group.rows.map(({ item, index }) => {
            const path = (field: string) => `items[${index}].${field}`;
            const target = item.link as LinkTargetV3 | undefined;
            const action = section.options?.showActions !== false && text(item.linkLabel) && resolveV3LinkTarget(target, doc, page.id);
            return <li className="v3-timetable-row" data-session-image={directory && Boolean(item.image) ? "true" : undefined} key={item.id} data-v3-item-id={item.id}>
              {directory && item.image && <V3Media media={item.image} fieldKey={path("image")} responsiveFrame className="v3-timetable-image" sizes="(min-width: 1024px) 34vw, (min-width: 768px) 38vw, 92vw" motion="subtle-zoom" />}
              {!directory && <div className="v3-timetable-time">
                <strong data-v3-field={path("time")}>{text(item.time) || "Time TBC"}</strong>
                {text(item.duration) && <span data-v3-field={path("duration")}>{text(item.duration)}</span>}
              </div>}
              <div className="v3-timetable-details">
                {(text(item.category) || text(item.level)) && <div className="v3-timetable-labels">
                  {text(item.category) && <span data-v3-field={path("category")}>{text(item.category)}</span>}
                  {text(item.level) && <span data-v3-field={path("level")}>{text(item.level)}</span>}
                </div>}
                <h3 data-v3-field={path("title")}>{text(item.title)}</h3>
                {section.options?.showDescriptions !== false && text(item.description) && <p data-v3-field={path("description")}>{text(item.description)}</p>}
                <div className="v3-timetable-facts">
                  {directory && text(item.duration) && <span data-v3-field={path("duration")}>{text(item.duration)}</span>}
                  {section.options?.showInstructor !== false && text(item.instructor) && <span data-v3-field={path("instructor")}>{text(item.instructor)}</span>}
                  {section.options?.showLocation !== false && text(item.location) && <span data-v3-field={path("location")}>{text(item.location)}</span>}
                </div>
              </div>
              {action && <V3Link target={target} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} dataField={path("linkLabel")} className="v3-timetable-action">{text(item.linkLabel)} <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 8h10M9 4l4 4-4 4" /></svg></V3Link>}
            </li>;
          })}
        </ul>
      </div>)}
    </div>
  </section>;
}
