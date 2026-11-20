import { useEffect, useState } from "react";

/** The value, once it has stopped changing for `delay` ms. Keeps typing instant while the previews update calmly. */
export function useDebouncedValue<T>(value: T, delay = 150): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
