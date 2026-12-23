import { HeartIcon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

import { ActivityRow, ListCard } from "@/components/activityRow";
import { Navbar } from "@/components/navbar";
import { PageHero } from "@/components/ui/pageHero";
import { useLikedEvents } from "@/hooks/useLikedEvents";
import { dayTimeLabel, nextSession, pluralize, scheduleLabel } from "@/utils/activity";
import { isOngoing } from "@/utils/recurrence";

/** Saved events that still have a date ahead, soonest first. */
export const Favorites = () => {
    const liked = useLikedEvents();

    const upcoming = liked
        .map((post) => ({ post, next: nextSession(post), recurring: isOngoing(post.dates, post.endsOn) }))
        .filter((x): x is typeof x & { next: NonNullable<typeof x.next> } => !!x.next)
        .sort((a, b) => `${a.next.iso}${a.next.time ?? ""}`.localeCompare(`${b.next.iso}${b.next.time ?? ""}`));

    return (
        <div className="min-h-dvh pb-36 md:pb-20">
            <PageHero
                title="Guardados"
                subtitle={upcoming.length > 0 ? pluralize(upcoming.length, "actividad guardada", "actividades guardadas") : undefined}
            />
            <main className="mx-auto max-w-3xl px-4 pt-2 md:px-6 md:pt-4">
                {upcoming.length === 0 ? (
                    <div className="flex flex-col items-start gap-3 rounded-[1.75rem] bg-card p-6">
                        <span className="flex size-12 items-center justify-center rounded-full bg-bugambilia/15 text-bugambilia">
                            <HeartIcon className="size-6" weight="fill" />
                        </span>
                        <p className="font-semibold text-ink">Aún no tienes nada guardado.</p>
                        <p className="text-subtle">Toca el corazón de una actividad para tenerla a la mano aquí.</p>
                        <Link to="/agenda" className="mt-1 rounded-full bg-anil px-5 py-2.5 text-sm font-semibold text-on-anil">
                            Ver la agenda
                        </Link>
                    </div>
                ) : (
                    <ListCard>
                        {upcoming.map(({ post, next, recurring }) => (
                            <ActivityRow
                                key={post._id ?? post.shortCode}
                                post={post}
                                recurring={recurring}
                                iso={next.iso}
                                time={next.time}
                                kicker={recurring ? scheduleLabel(post) : dayTimeLabel(next.iso, next.time)}
                            />
                        ))}
                    </ListCard>
                )}
            </main>
            <Navbar />
        </div>
    );
};
