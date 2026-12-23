import { CalendarDotsIcon, HeartIcon, HouseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import clsx from "clsx";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { ThemeToggle } from "@/components/ui/themeToggle";

const DESKTOP_LINKS = [
    { label: "Agenda", path: "/agenda" },
    { label: "Eventos", path: "/eventos" },
    { label: "Espacios", path: "/espacios" },
];

const MOBILE_TABS: { label: string; path: string; icon: Icon }[] = [
    { label: "Inicio", path: "/", icon: HouseIcon },
    { label: "Agenda", path: "/agenda", icon: CalendarDotsIcon },
    { label: "Guardados", path: "/favoritos", icon: HeartIcon },
];

/**
 * Floating glass navigation: a top bar on desktop (links, search, saved, theme)
 * and a bottom tab bar plus a round search button on mobile.
 */
export const Navbar = ({ hideTopBar = false }: { hideTopBar?: boolean }) => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [params] = useSearchParams();
    const [query, setQuery] = useState(params.get("q") ?? "");

    useEffect(() => {
        setQuery(params.get("q") ?? "");
    }, [params]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const q = query.trim();
        navigate(q ? `/buscar?q=${encodeURIComponent(q)}` : "/buscar");
    };

    return (
        <>
            {!hideTopBar && (
                <header className="fixed inset-x-0 top-4 z-50 hidden px-6 md:block">
                    <div className="glass mx-auto flex h-14 max-w-6xl items-center gap-4 rounded-full pl-6 pr-2">
                        <Link to="/" className="font-display text-lg font-extrabold text-ink">
                            Cartelera GTO
                        </Link>
                        <nav className="ml-auto flex items-center gap-1" aria-label="Principal">
                            {DESKTOP_LINKS.map(({ label, path }) => {
                                const active = pathname === path;
                                return (
                                    <Link
                                        key={path}
                                        to={path}
                                        aria-current={active ? "page" : undefined}
                                        className={clsx(
                                            "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                                            active ? "text-anil" : "text-ink hover:bg-white/40 dark:hover:bg-white/10"
                                        )}
                                    >
                                        {label}
                                    </Link>
                                );
                            })}
                        </nav>
                        <form onSubmit={submit} className="relative w-44 lg:w-56" role="search">
                            <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-subtle" weight="bold" />
                            <input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Buscar"
                                aria-label="Buscar eventos"
                                className="h-10 w-full rounded-full bg-card/90 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-subtle focus:ring-2 focus:ring-anil/40 dark:bg-tinta/60"
                            />
                        </form>
                        <Link
                            to="/favoritos"
                            aria-label="Guardados"
                            aria-current={pathname === "/favoritos" ? "page" : undefined}
                            className={clsx(
                                "flex size-10 items-center justify-center rounded-full transition-colors hover:bg-white/40 dark:hover:bg-white/10",
                                pathname === "/favoritos" ? "text-bugambilia" : "text-ink"
                            )}
                        >
                            <HeartIcon className="size-5" weight={pathname === "/favoritos" ? "fill" : "bold"} />
                        </Link>
                        <ThemeToggle variant="solid" />
                    </div>
                </header>
            )}

            <div
                className="fixed inset-x-0 z-50 flex items-center gap-3 px-4 md:hidden"
                style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
            >
                <nav className="glass flex flex-1 items-center gap-1 rounded-full p-1.5" aria-label="Principal">
                    {MOBILE_TABS.map(({ label, path, icon: TabIcon }) => {
                        const active = pathname === path;
                        return (
                            <Link
                                key={path}
                                to={path}
                                aria-current={active ? "page" : undefined}
                                className={clsx(
                                    "flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-xs font-semibold transition-colors",
                                    active ? "bg-anil/15 text-anil" : "text-ink"
                                )}
                            >
                                <TabIcon className="size-6" weight={active ? "fill" : "regular"} />
                                {label}
                            </Link>
                        );
                    })}
                </nav>
                <Link
                    to="/buscar"
                    aria-label="Buscar"
                    aria-current={pathname === "/buscar" ? "page" : undefined}
                    className={clsx(
                        "glass flex size-[4.25rem] shrink-0 items-center justify-center rounded-full",
                        pathname === "/buscar" ? "text-anil" : "text-ink"
                    )}
                >
                    <MagnifyingGlassIcon className="size-7" weight="bold" />
                </Link>
            </div>
        </>
    );
};
