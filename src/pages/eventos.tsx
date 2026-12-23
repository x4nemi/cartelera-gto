import { Skeleton } from "@heroui/react";
import { useMemo, useState } from "react";

import { EventCard } from "@/components/eventCard";
import { Navbar } from "@/components/navbar";
import { PageHero } from "@/components/ui/pageHero";
import { useActivities } from "@/hooks/useActivities";
import type { Session } from "@/utils/activity";
import { capitalize } from "@/utils/activity";
import { parseLocalDate } from "@/utils/recurrence";

const PAGE = 12;

/** Every upcoming one-off event as a poster grid, grouped by month. */
export const Eventos = () => {
    const { sessions, loading } = useActivities();
    const [shown, setShown] = useState(PAGE);

    const events = useMemo(() => {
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
        }
        return out;
    }, [sessions]);

    const months = useMemo(() => {
        const map = new Map<string, Session[]>();
        for (const s of events.slice(0, shown)) {
            const k = s.iso.slice(0, 7);
            if (!map.has(k)) map.set(k, []);
            map.get(k)!.push(s);
        }
        return [...map.entries()];
    }, [events, shown]);

    return (
        <div className="min-h-dvh pb-36 md:pb-20">
            <PageHero title="Eventos" subtitle="Conciertos, cine, talleres y más. Una sola fecha, no te los pierdas." />

            <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 pt-4 md:px-6 md:pt-6">
                {loading && (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i}>
                                <Skeleton className="aspect-[4/5] w-full rounded-[1.75rem]" />
                                <Skeleton className="mt-3 h-4 w-2/3 rounded" />
                            </div>
                        ))}
                    </div>
                )}

                {!loading && events.length === 0 && (
                    <p className="rounded-[1.75rem] bg-card p-6 font-semibold text-ink">
                        No hay eventos próximos por ahora. Vuelve pronto: estamos sumando nuevos eventos.
                    </p>
                )}

                {months.map(([key, list]) => (
                    <section key={key}>
                        <h2 className="text-section mb-4 text-ink">
                            {capitalize(parseLocalDate(`${key}-01`).toLocaleDateString("es-MX", { month: "long", year: "numeric" }))}
                        </h2>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5">
                            {list.map((s) => (
                                <EventCard key={s.key} event={s.post} iso={s.iso} time={s.time} />
                            ))}
                        </div>
                    </section>
                ))}

                {events.length > shown && (
                    <button
                        type="button"
                        onClick={() => setShown((n) => n + PAGE)}
                        className="self-center rounded-full bg-anil px-6 py-3 font-semibold text-on-anil"
                    >
                        Cargar más
                    </button>
                )}
            </main>

            <Navbar />
        </div>
    );
};
