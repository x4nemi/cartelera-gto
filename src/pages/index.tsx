import { Skeleton } from "@heroui/react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ActivityRow, ListCard, SectionHeading } from "@/components/activityRow";
import { CalendarCard } from "@/components/calendarCard";
import { EventCard } from "@/components/eventCard";
import { Navbar } from "@/components/navbar";
import { OrganizerCta } from "@/components/organizerCta";
import { SpacesChips } from "@/components/spacesChips";
import { SkyHero } from "@/components/ui/skyHero";
import { ThemeToggle } from "@/components/ui/themeToggle";
import { WeekGlass } from "@/components/weekGlass";
import { useActivities } from "@/hooks/useActivities";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Session } from "@/utils/activity";
import { dayHeading, dayHeadingLong, pluralize, todayTitle, toIso } from "@/utils/activity";

/** One card per post (a split post shares one flyer), soonest first. */
const upcomingEvents = (sessions: Session[], max: number) => {
    const seenPosts = new Set<string>();
    const seenImages = new Set<string>();
    const out: Session[] = [];
    for (const s of sessions) {
        if (s.recurring) continue;
        const key = s.post._id ?? s.post.shortCode;
        const img = s.post.images?.[0];
        if (seenPosts.has(key) || (img && seenImages.has(img))) continue;
        seenPosts.add(key);
        if (img) seenImages.add(img);
        out.push(s);
        if (out.length === max) break;
    }
    return out;
};

const RowsSkeleton = () => (
    <ListCard>
        {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="flex items-center gap-4 px-1 py-3">
                <Skeleton className="size-14 rounded-xl" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-12 rounded" />
                    <Skeleton className="h-4 w-3/5 rounded" />
                    <Skeleton className="h-3 w-1/3 rounded" />
                </div>
            </li>
        ))}
    </ListCard>
);

export const Home = () => {
    const { sessions, byDay, loading } = useActivities();
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const todayIso = toIso(new Date());
    const [selectedIso, setSelectedIso] = useState(todayIso);

    const daySessions = byDay.get(selectedIso) ?? [];
    const events = useMemo(() => upcomingEvents(sessions, 3), [sessions]);
    const nextBusyDay = useMemo(() => sessions.find((s) => s.iso > selectedIso)?.iso, [sessions, selectedIso]);
    const [mobileTitleTop, mobileTitleBottom] = todayTitle().split(/ (?=de )/);

    return (
        <div className="min-h-dvh pb-36 md:pb-20">
            <SkyHero
                className="pb-6 md:pb-12 md:pt-24"
                sunClassName="left-[62%] top-40 size-20 md:left-[48%] md:top-24 md:size-24"
            >
                <div className="mx-auto max-w-6xl px-4 md:px-6">
                    {/* Mobile header */}
                    <div className="flex items-center justify-between md:hidden" style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))" }}>
                        <span className="font-display text-2xl font-extrabold text-ink">Cartelera GTO</span>
                        <ThemeToggle />
                    </div>

                    <h1 className="text-hero mt-8 text-ink md:hidden">
                        {mobileTitleTop}
                        <br />
                        {mobileTitleBottom}
                    </h1>

                    <div className="hidden md:block md:pt-10">
                        <h1 className="text-hero max-w-[30rem] text-ink">Todo lo que pasa en Guanajuato capital, en un solo lugar</h1>
                        <p className="mt-4 font-medium text-ink">Hecha para la comunidad, no para el turismo.</p>
                    </div>

                    <div className="mt-28 md:mt-40">
                        <WeekGlass variant="mobile" className="md:hidden" byDay={byDay} selectedIso={selectedIso} onSelect={setSelectedIso} />
                        <WeekGlass variant="desktop" className="hidden md:grid" byDay={byDay} selectedIso={selectedIso} onSelect={setSelectedIso} />
                    </div>
                </div>
            </SkyHero>

            <main className="mx-auto flex max-w-6xl flex-col gap-14 px-4 pt-6 md:gap-16 md:px-6 md:pt-10">
                <div className="grid gap-8 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] md:items-start">
                    <section aria-live="polite">
                        <SectionHeading
                            title={isDesktop ? dayHeadingLong(selectedIso) : dayHeading(selectedIso)}
                            meta={loading ? null : pluralize(daySessions.length, "actividad", "actividades")}
                        />
                        {loading ? (
                            <RowsSkeleton />
                        ) : daySessions.length === 0 ? (
                            <div className="flex flex-col items-start gap-3 rounded-[1.75rem] bg-card p-6">
                                <p className="font-semibold text-ink">No hay actividades este día.</p>
                                {nextBusyDay && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedIso(nextBusyDay)}
                                        className="flex items-center gap-1.5 text-sm font-semibold text-anil"
                                    >
                                        Ver el siguiente día con actividades
                                        <ArrowRightIcon className="size-4" weight="bold" />
                                    </button>
                                )}
                            </div>
                        ) : (
                            <ListCard>
                                {daySessions.map((s) => (
                                    <ActivityRow
                                        key={s.key}
                                        post={s.post}
                                        recurring={s.recurring}
                                        iso={s.iso}
                                        time={s.time}
                                        kicker={s.time ?? "Todo el día"}
                                        actions={isDesktop ? ["instagram", "like"] : ["like"]}
                                        plainLike={!isDesktop}
                                    />
                                ))}
                            </ListCard>
                        )}
                    </section>

                    <CalendarCard
                        className="hidden md:block"
                        counts={(iso) => byDay.get(iso)?.length ?? 0}
                        selectedIso={selectedIso}
                        onSelect={setSelectedIso}
                    />
                </div>

                {(loading || events.length > 0) && (
                    <section>
                        <div className="mb-4 flex items-baseline justify-between gap-3">
                            <h2 className="text-section text-ink">Próximos eventos</h2>
                            <Link to="/eventos" className="text-sm font-semibold text-anil hover:underline">
                                Ver todos
                            </Link>
                        </div>
                        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
                            {loading
                                ? Array.from({ length: 3 }).map((_, i) => (
                                      <div key={i} className="w-[72%] shrink-0 md:w-auto">
                                          <Skeleton className="aspect-[4/5] w-full rounded-[1.75rem]" />
                                          <Skeleton className="mt-3 h-4 w-2/3 rounded" />
                                          <Skeleton className="mt-2 h-3 w-1/2 rounded" />
                                      </div>
                                  ))
                                : events.map((s) => (
                                      <EventCard
                                          key={s.key}
                                          event={s.post}
                                          iso={s.iso}
                                          time={s.time}
                                          className="w-[72%] shrink-0 snap-start md:w-auto"
                                      />
                                  ))}
                        </div>
                    </section>
                )}

                <SpacesChips />
                <OrganizerCta />
            </main>

            <Navbar />
        </div>
    );
};
