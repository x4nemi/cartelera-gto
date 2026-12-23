import { Skeleton, Spinner } from "@heroui/react";
import { CaretLeftIcon, InstagramLogoIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { ActivityRow, ListCard, SectionHeading } from "@/components/activityRow";
import { Navbar } from "@/components/navbar";
import { SkyHero } from "@/components/ui/skyHero";
import { ThemeToggle } from "@/components/ui/themeToggle";
import { CosmosAPI } from "@/config/apiClient";
import { useProfile } from "@/hooks/useOrganizer";
import type { PostData } from "@/types";
import {
    dayTimeLabel,
    initialOf,
    isFree,
    isUpcomingEntry,
    nextSession,
    pluralize,
    priceLabel,
    scheduleLabel,
    spaceColor,
} from "@/utils/activity";
import { instagramUrl, mapsUrl, parseLocations } from "@/utils/organizer";
import { isOngoing, parseLocalDate } from "@/utils/recurrence";

/** Every published post of a space, past ones included (as long as they are still stored). */
function useSpacePosts(username: string) {
    const [posts, setPosts] = useState<PostData[]>([]);
    const [loading, setLoading] = useState(true);
    const fetched = useRef<string | null>(null);

    useEffect(() => {
        if (!username || fetched.current === username) return;
        fetched.current = username;
        setLoading(true);
        CosmosAPI.getEvents({ ownerUsername: username, limit: 100 })
            .then((r) => setPosts(r.data))
            // eslint-disable-next-line no-console
            .catch((e) => console.error("Failed to fetch space events:", e))
            .finally(() => setLoading(false));
    }, [username]);

    return { posts, loading };
}

const monthShort = (d: Date) => d.toLocaleDateString("es-MX", { month: "short" }).replace(".", "");
const sinceLabel = (d: Date) => `Desde el ${d.getDate()} de ${d.toLocaleDateString("es-MX", { month: "long" })}`;

interface PastWeekly {
    post: PostData;
    count: number;
    first: Date;
}

export const Organizer = () => {
    const { username = "" } = useParams();
    const { user, loading } = useProfile(username);
    const { posts, loading: loadingPosts } = useSpacePosts(username);
    const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

    const { upcoming, pastOnce, pastWeekly, totalPastSessions, firstPast } = useMemo(() => {
        const now = new Date();
        const upcoming: { post: PostData; recurring: boolean; next: { iso: string; time: string | null } }[] = [];
        const pastOnce: { post: PostData; last: string }[] = [];
        const pastWeekly: PastWeekly[] = [];

        for (const post of posts) {
            const recurring = isOngoing(post.dates, post.endsOn);
            const dates = [...(post.dates ?? [])].sort();
            const past = dates.filter((d) => !isUpcomingEntry(d, now));
            const next = nextSession(post);
            if (next) upcoming.push({ post, recurring, next });
            if (recurring && past.length > 0) {
                pastWeekly.push({ post, count: past.length, first: parseLocalDate(past[0]) });
            } else if (!next && past.length > 0) {
                pastOnce.push({ post, last: past[past.length - 1] });
            }
        }

        upcoming.sort((a, b) =>
            Number(a.recurring) - Number(b.recurring) ||
            `${a.next.iso}${a.next.time ?? ""}`.localeCompare(`${b.next.iso}${b.next.time ?? ""}`)
        );
        pastOnce.sort((a, b) => b.last.localeCompare(a.last));
        pastWeekly.sort((a, b) => b.count - a.count);
        const totalPastSessions = pastWeekly.reduce((n, p) => n + p.count, 0);
        const firstPast = pastWeekly.reduce<Date | null>((m, p) => (!m || p.first < m ? p.first : m), null);
        return { upcoming, pastOnce, pastWeekly, totalPastSessions, firstPast };
    }, [posts]);

    const location = useMemo(() => {
        if (user?.address) return user.address;
        const fromBio = parseLocations(user?.biography)[0];
        if (fromBio) return fromBio;
        const counts = new Map<string, number>();
        for (const p of posts) {
            const loc = p.location?.trim();
            if (loc) counts.set(loc, (counts.get(loc) || 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    }, [user, posts]);

    if (loading) {
        return (
            <div className="flex min-h-dvh items-center justify-center">
                <Spinner size="lg" />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="font-display text-2xl font-extrabold text-ink">No encontramos este espacio</p>
                <p className="text-subtle">No hay ningún espacio con el usuario @{username}.</p>
                <Link to="/" className="rounded-full bg-anil px-6 py-3 font-semibold text-on-anil">
                    Ir al inicio
                </Link>
                <Navbar hideTopBar />
            </div>
        );
    }

    const name = user.fullName || user.username;
    const color = spaceColor(user.username);
    const ig = instagramUrl(user) ?? `https://www.instagram.com/${user.username}/`;
    const directions = user.geo
        ? `https://www.google.com/maps/search/?api=1&query=${user.geo.lat},${user.geo.lng}`
        : location
          ? mapsUrl(location)
          : null;

    const allWeekly = upcoming.length > 0 && upcoming.every((u) => u.recurring);
    const upcomingMeta = allWeekly
        ? pluralize(upcoming.length, "actividad semanal", "actividades semanales")
        : pluralize(upcoming.length, "evento", "eventos");
    const pastCount = pastOnce.length + pastWeekly.length;
    const pastMeta = pastWeekly.length > 0 ? "Por actividad" : pluralize(pastOnce.length, "evento", "eventos");

    const upcomingList = loadingPosts ? (
        <ListSkeleton />
    ) : upcoming.length === 0 ? (
        <p className="rounded-[1.75rem] bg-card p-6 text-ink">Por ahora no hay actividades próximas.</p>
    ) : (
        <ListCard>
            {upcoming.map(({ post, recurring, next }) => (
                <ActivityRow
                    key={post._id ?? post.shortCode}
                    post={post}
                    recurring={recurring}
                    iso={next.iso}
                    time={next.time}
                    kicker={recurring ? scheduleLabel(post) : dayTimeLabel(next.iso, next.time)}
                    subtitle={priceLabel(post)}
                    subtitleTone={isFree(post) ? "agave" : "subtle"}
                    actions={["instagram"]}
                />
            ))}
        </ListCard>
    );

    const pastList = loadingPosts ? (
        <ListSkeleton />
    ) : pastCount === 0 ? (
        <p className="rounded-[1.75rem] bg-card p-6 text-ink">Todavía no hay actividades pasadas.</p>
    ) : (
        <div className="flex flex-col gap-3">
            {pastWeekly.length > 0 && firstPast && (
                <div className="flex items-center gap-4 rounded-[1.75rem] bg-mango px-6 py-4 text-tinta">
                    <span className="font-num text-5xl font-extrabold leading-none md:text-[2.75rem]">{totalPastSessions}</span>
                    <span className="font-semibold leading-snug">
                        sesiones programadas {sinceLabel(firstPast).toLowerCase()}
                    </span>
                </div>
            )}
            <ListCard>
                {pastWeekly.map(({ post, count, first }) => (
                    <ActivityRow
                        key={post._id ?? post.shortCode}
                        post={post}
                        recurring
                        subtitle={sinceLabel(first)}
                        actions={["instagram"]}
                        leading={
                            <span className="font-num flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-soft text-ink">
                                <span className="text-lg font-extrabold leading-none">{count}</span>
                                <span className="text-[0.65rem] font-medium">sesiones</span>
                            </span>
                        }
                    />
                ))}
                {pastOnce.map(({ post, last }) => {
                    const d = parseLocalDate(last);
                    const time = last.length >= 16 ? last.slice(11, 16) : null;
                    const weekday = d.toLocaleDateString("es-MX", { weekday: "long" });
                    return (
                        <ActivityRow
                            key={post._id ?? post.shortCode}
                            post={post}
                            recurring={false}
                            subtitle={[`${weekday}${time ? ` ${time}` : ""}`, priceLabel(post)].join(" · ")}
                            actions={["instagram"]}
                            leading={
                                <span className="font-num flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-soft text-ink">
                                    <span className="text-xl font-extrabold leading-none">{d.getDate()}</span>
                                    <span className="text-xs font-medium">{monthShort(d)}</span>
                                </span>
                            }
                        />
                    );
                })}
            </ListCard>
        </div>
    );

    return (
        <div className="min-h-dvh pb-36 md:pb-20">
            <SkyHero className="pb-6 md:pb-10" sunClassName="left-1/2 top-16 size-20 -translate-x-1/2 md:top-4 md:size-24" blobs>
                <div className="mx-auto max-w-6xl px-4 md:px-6" style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))" }}>
                    <div className="flex items-center justify-between">
                        <Link
                            to="/"
                            className="glass flex h-12 items-center gap-2 rounded-full pl-4 pr-6 font-semibold text-ink md:h-11"
                        >
                            <CaretLeftIcon className="size-5" weight="bold" />
                            Inicio
                        </Link>
                        <ThemeToggle />
                    </div>

                    <section className="glass mt-24 flex flex-col gap-5 rounded-[2rem] p-6 md:mt-40 md:flex-row md:items-center md:gap-8 md:p-6">
                        <div className="flex items-center gap-5">
                            <span
                                aria-hidden
                                className="font-num flex size-20 shrink-0 items-center justify-center rounded-[1.35rem] text-4xl font-extrabold md:size-24 md:text-5xl"
                                style={{ backgroundColor: color.bg, color: color.fg }}
                            >
                                {initialOf(name)}
                            </span>
                            <div className="min-w-0">
                                <h1 className="font-display text-[1.75rem] font-extrabold leading-tight text-ink md:text-4xl">{name}</h1>
                                <p className="text-ink/80">@{user.username}</p>
                            </div>
                        </div>
                        {user.biography && (
                            <p className="line-clamp-5 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink md:flex-1 md:text-sm">
                                {user.biography}
                            </p>
                        )}
                        <div className="flex gap-3 md:w-56 md:flex-col">
                            <a
                                href={ig}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-anil font-semibold text-on-anil md:h-11 md:flex-none md:text-sm"
                            >
                                <InstagramLogoIcon className="size-6 md:size-5" weight="bold" />
                                Instagram
                            </a>
                            {directions && (
                                <a
                                    href={directions}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex h-14 flex-1 items-center justify-center rounded-full bg-card font-semibold text-ink md:h-11 md:flex-none md:text-sm"
                                >
                                    Cómo llegar
                                </a>
                            )}
                        </div>
                    </section>
                </div>
            </SkyHero>

            <main className="mx-auto max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
                {/* Mobile: one list at a time */}
                <div className="md:hidden">
                    <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-soft p-1.5" role="tablist">
                        {(
                            [
                                { id: "upcoming", label: `Próximos ${loadingPosts ? "" : upcoming.length}` },
                                { id: "past", label: `Ya pasaron ${loadingPosts ? "" : pastCount}` },
                            ] as const
                        ).map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={tab === t.id}
                                onClick={() => setTab(t.id)}
                                className={clsx(
                                    "h-14 rounded-full text-lg font-semibold transition-colors",
                                    tab === t.id ? "bg-card text-anil shadow-sm" : "text-ink"
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                    {tab === "upcoming" ? upcomingList : pastList}
                </div>

                {/* Desktop: side by side */}
                <div className="hidden gap-8 md:grid md:grid-cols-2 md:items-start">
                    <section>
                        <SectionHeading title="Próximos" meta={loadingPosts ? null : upcomingMeta} />
                        {upcomingList}
                    </section>
                    <section>
                        <SectionHeading title="Ya pasaron" meta={loadingPosts ? null : pastMeta} />
                        {pastList}
                    </section>
                </div>
            </main>

            <Navbar hideTopBar />
        </div>
    );
};

const ListSkeleton = () => (
    <ListCard>
        {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="flex items-center gap-4 px-1 py-3">
                <Skeleton className="size-14 rounded-xl" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-24 rounded" />
                    <Skeleton className="h-4 w-3/5 rounded" />
                </div>
            </li>
        ))}
    </ListCard>
);
