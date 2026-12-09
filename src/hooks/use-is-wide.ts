import { useEffect, useState } from "react";

/** True on screens at least `minWidth` pixels wide; false until the page has loaded. */
export function useIsWide(minWidth = 1280) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${minWidth}px)`);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [minWidth]);
  return wide;
}
