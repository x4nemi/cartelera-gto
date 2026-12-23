import { Skeleton } from "@heroui/react";
import { CalendarDotsIcon, ListBulletsIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { useMemo, useState } from "react";

import { ActivityRow, ListCard, SectionHeading } from "@/components/activityRow";
import { CalendarCard } from "@/components/calendarCard";
import { Navbar } from "@/components/navbar";
import { SkyHero } from "@/components/ui/skyHero";
import { useActivities } from "@/hooks/useActivities";
import type { Session } from "@/utils/activity";
import { dayHeading, isFree, pluralize, toIso } from "@/utils/activity";

type Filter = "todo" | "eventos" | "semanales" | "gratis";
type View = "calendar" | "list";

const FILTERS: { id: Filter; label: string; test: (s: Session) => boolean }[] = [
    { id: "todo", label: "Todo", test: () => true },
    { id: "eventos", label: "Eventos", test: (s) => !s.recurring },
    { id: "semanales", label: "Semanales", test: (s) => s.recurring },
    { id: "gratis", label: "Gratis", test: (s) => isFree(s.post) },
];

/** How many upcoming days the list view shows per step. */
const LIST_DAYS_STEP = 14;

export const Agenda = () => {
    const { sessions, loading } = useActivities();
    const todayIso = toIso(new Date());
    const [filter, setFilter] = useState<Filter>("todo");
    const [view, setView] = useState<View>("calendar");
    const [selectedIso, setSelectedIso] = useState(todayIso);
    const [listDays, setListDays] = useState(LIST_DAYS_STEP);

    const filtered = useMemo(() => {
        const test = FILTERS.find((f) => f.id === filter)!.test;
        return sessions.filter(test);
    }, [sessions, filter]);

    const byDay = useMemo(() => {
        const map = new Map<string, Session[]>();
        for (const s of filtered) {
            const list = map.get(s.iso);
            if (list) list.push(s);
            else map.set(s.iso, [s]);
        }
        return map;
    }, [filtered]);

    const days = useMemo(() => [...byDay.keys()].sort(), [byDay]);
    const listGroups = days.slice(0, listDays);
    const selected = byDay.get(selectedIso) ?? [];

    const selectDay = (iso: string) => {
        setSelectedIso(iso);
        if (view === "list") {
            document.getElementById(`dia-${iso}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const rows = (list: Session[]) => (
        <ListCard>
            {list.map((s) => (
                <ActivityRow
                    key={s.key}
                    post={s.post}
                    recurring={s.recurring}
                    iso={s.iso}
                    time={s.time}
                    kicker={s.time ?? "Todo el día"}
                    actions={["instagram"]}
                />
            ))}
        </ListCard>
    );

    return (
        <div className="min-h-dvh pb-36 md:pb-20">
            <SkyHero className="pb-28 md:pb-32 md:pt-24" sunClassName="left-[44%] top-12 size-24 md:left-[28%] md:top-28" blobs={false}>
                <div className="mx-auto max-w-6xl px-4 md:px-6" style={{ paddingTop: "max(1.5rem, env(safe-area-inset-top))" }}>
                    <div className="flex items-center justify-between gap-4 md:pt-8">
                        <h1 className="text-hero text-ink">Agenda</h1>
                        <div className="glass flex items-center gap-1 rounded-full p-1.5" role="group" aria-label="Vista">
                            {(
                                [
                                    { id: "list", label: "Lista", icon: ListBulletsIcon },
                                    { id: "calendar", label: "Calendario", icon: CalendarDotsIcon },
                                ] as const
                            ).map(({ id, label, icon: ViewIcon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setView(id)}
                                    aria-pressed={view === id}
                                    aria-label={label}
                                    className={clsx(
                                        "flex h-12 w-16 items-center justify-center rounded-full transition-colors md:h-10 md:w-14",
                                        view === id ? "bg-card text-anil" : "text-ink"
                                    )}
                                >
                                    <ViewIcon className="size-6" weight={view === id ? "duotone" : "bold"} />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="no-scrollbar -mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrar">
                        {FILTERS.map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setFilter(f.id)}
                                aria-pressed={filter === f.id}
                                className={clsx(
                                    "h-12 shrink-0 rounded-full px-6 text-[1.05rem] font-semibold transition-colors md:h-11 md:text-base",
                                    filter === f.id ? "glass !bg-anil text-on-anil" : "glass text-ink"
                                )}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>
            </SkyHero>

            <main className="relative z-10 mx-auto -mt-20 grid max-w-6xl gap-8 px-4 md:-mt-24 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] md:items-start md:px-6">
                <div className={clsx(view === "list" && "hidden md:block", "md:sticky md:top-24")}>
                    <CalendarCard
                        counts={(iso) => byDay.get(iso)?.length ?? 0}
                        selectedIso={selectedIso}
                        onSelect={selectDay}
                        className="shadow-[0_24px_50px_-30px_rgb(27_23_80/0.45)]"
                    />
                </div>

                <div className={clsx(view === "list" && "-mt-2 md:mt-0")}>
                    {loading ? (
                        <ListCard>
                            {Array.from({ length: 4 }).map((_, i) => (
                                <li key={i} className="flex items-center gap-4 px-1 py-3">
                                    <Skeleton className="size-14 rounded-xl" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-3 w-12 rounded" />
                                        <Skeleton className="h-4 w-3/5 rounded" />
                                    </div>
                                </li>
                            ))}
                        </ListCard>
                    ) : view === "calendar" ? (
                        <section className="md:pt-24" aria-live="polite">
                            <SectionHeading title={dayHeading(selectedIso)} meta={pluralize(selected.length, "actividad", "actividades")} />
                            {selected.length > 0 ? (
                                rows(selected)
                            ) : (
                                <p className="rounded-[1.75rem] bg-card p-6 font-semibold text-ink">
                                    No hay actividades{filter === "todo" ? "" : " con este filtro"} este día.
                                </p>
                            )}
                        </section>
                    ) : (
                        <div className="flex flex-col gap-8 pt-24 md:pt-24">
                            {listGroups.length === 0 && (
                                <p className="rounded-[1.75rem] bg-card p-6 font-semibold text-ink">No hay actividades próximas con este filtro.</p>
                            )}
                            {listGroups.map((iso) => {
                                const list = byDay.get(iso)!;
                                return (
                                    <section key={iso} id={`dia-${iso}`} className="scroll-mt-24">
                                        <SectionHeading as="h2" title={dayHeading(iso)} meta={pluralize(list.length, "actividad", "actividades")} />
                                        {rows(list)}
                                    </section>
                                );
                            })}
                            {days.length > listDays && (
                                <button
                                    type="button"
                                    onClick={() => setListDays((n) => n + LIST_DAYS_STEP)}
                                    className="self-center rounded-full bg-anil px-6 py-3 font-semibold text-on-anil"
                                >
                                    Ver más días
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </main>

            <Navbar />
        </div>
    );
};
