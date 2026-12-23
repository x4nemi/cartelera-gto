import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import clsx from "clsx";

import { toggleTheme, useIsDark } from "@/hooks/useTheme";

/** Round theme switch. `solid` is the filled ink circle of the desktop top bar. */
export const ThemeToggle = ({ variant = "glass", className }: { variant?: "glass" | "solid"; className?: string }) => {
    const isDark = useIsDark();
    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Cambiar a tema de día" : "Cambiar a tema de noche"}
            className={clsx(
                "flex shrink-0 items-center justify-center rounded-full transition-transform active:scale-95",
                variant === "solid"
                    ? "size-10 bg-tinta text-white dark:bg-white dark:text-tinta"
                    : "glass size-12 text-ink md:size-11",
                className
            )}
        >
            {isDark ? <SunIcon className="size-5" weight="bold" /> : <MoonIcon className="size-5" weight="bold" />}
        </button>
    );
};
