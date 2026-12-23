import clsx from "clsx";

import type { Session } from "@/utils/activity";
import { capitalize, titleOf, toIso } from "@/utils/activity";

const LETTER = ["D", "L", "M", "M", "J", "V", "S"];

const addDays = (d: Date, n: number) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
};

/** Seven days starting today (desktop) or the Monday-first week holding today (mobile). */
export const weekDays = (mode: "fromToday" | "calendarWeek") => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = mode === "fromToday" ? today : addDays(today, -((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
};

/**
 * The floating glass week. Desktop shows each day's count and first activity;
 * mobile is a compact strip of letters, numbers and count pills. The chosen day
 * is a solid añil tile.
 */
export const WeekGlass = ({
    byDay,
    selectedIso,
    onSelect,
    variant,
    className,
}: {
    byDay: Map<string, Session[]>;
    selectedIso: string;
    onSelect: (iso: string) => void;
    variant: "desktop" | "mobile";
    className?: string;
}) => {
    const todayIso = toIso(new Date());
    const days = weekDays(variant === "desktop" ? "fromToday" : "calendarWeek");

    if (variant === "mobile") {
        return (
            <div className={clsx("glass grid grid-cols-7 gap-1 rounded-[2.25rem] p-2", className)} role="group" aria-label="Semana">
                {days.map((d) => {
                    const iso = toIso(d);
                    const count = byDay.get(iso)?.length ?? 0;
                    const selected = iso === selectedIso;
                    const past = iso < todayIso;
                    return (
                        <button
                            key={iso}
                            type="button"
                            disabled={past}
                            onClick={() => onSelect(iso)}
                            aria-pressed={selected}
                            aria-label={`${capitalize(d.toLocaleDateString("es-MX", { weekday: "long" }))} ${d.getDate()}, ${count} actividades`}
                            className={clsx(
                                "font-num flex flex-col items-center gap-1 rounded-[1.75rem] py-3 transition-colors",
                                selected ? "bg-anil text-on-anil" : "text-ink disabled:opacity-90"
                            )}
                        >
                            <span className="text-base font-bold leading-none">{LETTER[d.getDay()]}</span>
                            <span className="text-[1.6rem] font-extrabold leading-tight">{d.getDate()}</span>
                            <span
                                className={clsx(
                                    "min-w-9 rounded-full px-2 text-sm font-bold leading-6",
                                    count === 0 && "invisible",
                                    selected ? "bg-white text-anil dark:bg-tinta dark:text-white" : "bg-badge text-anil"
                                )}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>
        );
    }

    return (
        <div className={clsx("glass grid grid-cols-7 gap-1 rounded-[2rem] p-2", className)} role="group" aria-label="Próximos siete días">
            {days.map((d) => {
                const iso = toIso(d);
                const sessions = byDay.get(iso) ?? [];
                const selected = iso === selectedIso;
                const label = iso === todayIso ? "Hoy" : capitalize(d.toLocaleDateString("es-MX", { weekday: "long" }));
                return (
                    <button
                        key={iso}
                        type="button"
                        onClick={() => onSelect(iso)}
                        aria-pressed={selected}
                        className={clsx(
                            "flex min-h-[8.5rem] flex-col rounded-[1.5rem] p-3 text-left transition-colors",
                            selected ? "bg-anil text-on-anil" : "text-ink hover:bg-white/30 dark:hover:bg-white/5"
                        )}
                    >
                        <span className="flex items-center justify-between gap-1">
                            <span className="truncate text-sm font-medium">{label}</span>
                            {sessions.length > 0 && (
                                <span
                                    className={clsx(
                                        "font-num min-w-6 rounded-full px-1.5 text-center text-xs font-bold leading-5",
                                        selected ? "bg-white text-anil dark:bg-tinta dark:text-white" : "bg-badge text-anil"
                                    )}
                                >
                                    {sessions.length}
                                </span>
                            )}
                        </span>
                        <span className="font-num text-[2rem] font-extrabold leading-tight">{d.getDate()}</span>
                        <span className="mt-auto line-clamp-3 text-xs font-medium leading-snug">
                            {sessions[0] ? titleOf(sessions[0].post) : "Sin actividades"}
                        </span>
                    </button>
                );
            })}
        </div>
    );
};
