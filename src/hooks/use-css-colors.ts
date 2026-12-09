import { useEffect, useState } from "react";

/** The current values of CSS colour variables, re-read when light or dark mode changes. */
export function useCssColors(names: readonly string[]): string[] {
  const key = names.join(",");
  const [colors, setColors] = useState<string[]>(() => names.map((name) => `var(${name})`));

  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      setColors(key.split(",").map((name) => style.getPropertyValue(name).trim() || `var(${name})`));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [key]);

  return colors;
}
