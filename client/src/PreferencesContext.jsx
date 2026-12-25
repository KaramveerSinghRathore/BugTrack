/* eslint-disable react-refresh/only-export-components -- provider and its context hook share one context module */
import { createContext, useContext, useEffect, useState } from "react";

export const DEFAULT_PREFERENCES = {
  defaultIssuePriority: "Low",
  defaultIssueStatus: "Open",
  theme: "system",
  tableDensity: "comfortable",
  issuesPerPage: 10,
  dateFormat: "day-month-year",
  defaultIssuesView: "table",
};

const STORAGE_KEY = "bugtrack-preferences";
const PreferencesContext = createContext(null);

const loadPreferences = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...DEFAULT_PREFERENCES, ...saved };
  } catch {
    return DEFAULT_PREFERENCES;
  }
};

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(loadPreferences);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));

    const applyTheme = () => {
      const systemIsDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      const theme = preferences.theme === "system"
        ? (systemIsDark ? "dark" : "light")
        : preferences.theme;
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    };

    applyTheme();
    const mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (preferences.theme === "system" && mediaQuery) {
      mediaQuery.addEventListener("change", applyTheme);
      return () => mediaQuery.removeEventListener("change", applyTheme);
    }
  }, [preferences]);

  return (
    <PreferencesContext.Provider value={{ preferences, setPreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used inside PreferencesProvider");
  return context;
}
