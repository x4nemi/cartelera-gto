import { useSyncExternalStore } from "react";

const THEME_COLOR = { light: "#eef1fb", dark: "#0f0c2b" } as const;

const listeners = new Set<() => void>();

const readIsDark = () =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");

function apply(dark: boolean) {
    document.documentElement.classList.toggle("dark", dark);
    const meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light);
    listeners.forEach((l) => l());
}

// Restore the saved choice once, before anything renders.
if (typeof window !== "undefined") {
    const stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") apply(stored === "dark");
    else apply(readIsDark());
}

export function setTheme(dark: boolean) {
    localStorage.setItem("theme", dark ? "dark" : "light");
    apply(dark);
}

export function toggleTheme() {
    setTheme(!readIsDark());
}

/** Reactive "is the dark theme on", shared by every theme toggle. */
export function useIsDark() {
    return useSyncExternalStore(
        (l) => {
            listeners.add(l);
            return () => listeners.delete(l);
        },
        readIsDark,
        () => false
    );
}
