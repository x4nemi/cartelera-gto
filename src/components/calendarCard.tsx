import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { useEffect, useState } from "react";

import { capitalize, toIso } from "@/utils/activity";

const DOW = ["L", "M", "M", "J", "V", "S", "D"];

/**
 * Month calendar (Monday first). Past days are plain numbers; today onward
 * sit in soft tiles, with the day's activity count in a small badge on top.
 * Bugambilia marks today, añil the chosen day.
 */
export const CalendarCard = ({
    counts,
    selectedIso,
    onSelect,
    className,
}: {
    counts: (iso: string) => number;
    selectedIso: string;
    onSelect: (iso: string) => void;
    className?: string;
}) => {
    const todayIso = toIso(new Date());
    const [month, setMonth] = useState(() => {
        const d = new Date(`${selectedIso}T00:00`);
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });

    // Follow the selection when it moves to another month (e.g. from the week strip).
    useEffect(() => {
        const d = new Date(`${selectedIso}T00:00`);
        setMonth((m) =>
            m.getFullYear() === d.getFullYear() && m.getMonth() === d.getMonth()
                ? m
                : new Date(d.getFullYear(), d.getMonth(), 1)
        );
    }, [selectedIso]);

    const year = month.getFullYear();
    const mon = month.getMonth();
    const lead = (new Date(year, mon, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, mon + 1, 0).getDate();
    const isCurrentMonth = year === new Date().getFullYear() && mon === new Date().getMonth();
    const title = `${capitalize(month.toLocaleDateString("es-MX", { month: "long" }))} ${year}`;

    return (
        <section className={clsx("rounded-[1.75rem] bg-card p-4 md:p-5", className)} aria-label="Calendario">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-ink md:text-[1.35rem]">{title}</h2>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        aria-label="Mes anterior"
                        disabled={isCurrentMonth}
                        onClick={() => setMonth(new Date(year, mon - 1, 1))}
                        className="flex size-9 items-center justify-center rounded-full bg-soft text-ink transition-colors hover:bg-soft-strong disabled:opacity-40"
                    >
                        <CaretLeftIcon className="size-4" weight="bold" />
                    </button>
                    <button
                        type="button"
                        aria-label="Mes siguiente"
                        onClick={() => setMonth(new Date(year, mon + 1, 1))}
                        className="flex size-9 items-center justify-center rounded-full bg-soft text-ink transition-colors hover:bg-soft-strong"
                    >
                        <CaretRightIcon className="size-4" weight="bold" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-subtle">
                {DOW.map((d, i) => (
                    <span key={i} className="py-1.5">
                        {d}
                    </span>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: lead }).map((_, i) => (
                    <span key={`lead-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                    const iso = toIso(new Date(year, mon, i + 1));
                    const past = iso < todayIso;
                    const count = past ? 0 : counts(iso);
                    const isToday = iso === todayIso;
                    const isSelected = iso === selectedIso;

                    if (past) {
                        return (
                            <span key={iso} className="font-num flex aspect-square items-center justify-center text-sm text-subtle/80">
                                {i + 1}
                            </span>
                        );
                    }

                    const tone = isSelected
                        ? "bg-anil text-on-anil"
                        : isToday
                          ? "bg-bugambilia text-on-bugambilia"
                          : "bg-soft text-ink hover:bg-soft-strong";

                    return (
                        <button
                            key={iso}
                            type="button"
                            onClick={() => onSelect(iso)}
                            aria-pressed={isSelected}
                            aria-label={`${i + 1}${count ? `, ${count} actividades` : ", sin actividades"}${isToday ? ", hoy" : ""}`}
                            className={clsx(
                                "font-num flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 transition-colors md:min-h-11",
                                tone
                            )}
                        >
                            {count > 0 && (
                                <span
                                    className={clsx(
                                        "min-w-7 rounded-full px-1.5 text-xs font-bold leading-5",
                                        isSelected || isToday ? "bg-white/95 text-tinta dark:bg-tinta/85 dark:text-white" : "bg-badge text-anil"
                                    )}
                                >
                                    {count}
                                </span>
                            )}
                            <span className="text-sm font-bold leading-none">{i + 1}</span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
};
