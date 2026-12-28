import { useEffect, useState } from "react";

/** Dark/light mode, persisted to localStorage, defaulting to dark. */
export function useTheme() {
  // index.html sets the class from the saved theme before the page first paints.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return { dark, toggleTheme: () => setDark((d) => !d) };
}
