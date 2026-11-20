import { useCallback, useEffect, useRef, useState } from "react";

/** Put text on the clipboard. Uses the Clipboard API; falls back to a hidden field where it is unavailable (plain http). */
export async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the fallback */
  }
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    // Inside an open dialog the field must live in it, or the dialog's focus trap takes the selection back.
    const host = (document.activeElement as HTMLElement | null)?.closest('[role="dialog"]') ?? document.body;
    host.appendChild(field);
    field.select();
    const ok = document.execCommand("copy");
    host.removeChild(field);
    return ok;
  } catch {
    return false;
  }
}

/** Copy with feedback: `copied` names what was just copied for two seconds; `failed` is set when the browser refused. */
export function useCopyToClipboard<K extends string>() {
  const [copied, setCopied] = useState<K | null>(null);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(async (key: K, text: string) => {
    const ok = await writeClipboard(text);
    window.clearTimeout(timer.current);
    setFailed(!ok);
    setCopied(ok ? key : null);
    if (ok) timer.current = window.setTimeout(() => setCopied(null), 2000);
    return ok;
  }, []);

  return { copied, failed, copy };
}
