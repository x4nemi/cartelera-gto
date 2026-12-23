import { Skeleton } from "@heroui/react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { ActivityRow, ListCard } from "@/components/activityRow";
import { Navbar } from "@/components/navbar";
import { PageHero } from "@/components/ui/pageHero";
import { useActivities } from "@/hooks/useActivities";
import type { PostData } from "@/types";
import { dayTimeLabel, nextSession, pluralize, scheduleLabel } from "@/utils/activity";
import { isOngoing } from "@/utils/recurrence";

const normalize = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();

const matches = (post: PostData, q: string) =>
    normalize(
        [post.title, post.location, post.owner?.fullName, post.owner?.username, ...(post.tags ?? [])].filter(Boolean).join(" ")
    ).includes(q);

export const Search = () => {
    const [params, setParams] = useSearchParams();
    const { posts, loading } = useActivities();
    const [query, setQuery] = useState(params.get("q") ?? "");
    const q = normalize((params.get("q") ?? "").trim());

    useEffect(() => {
        setQuery(params.get("q") ?? "");
    }, [params]);

    const results = useMemo(() => {
        if (!q) return [];
        return posts
            .filter((p) => matches(p, q))
            .map((post) => ({ post, next: nextSession(post), recurring: isOngoing(post.dates, post.endsOn) }))
            .filter((x): x is typeof x & { next: NonNullable<typeof x.next> } => !!x.next)
            .sort((a, b) => `${a.next.iso}${a.next.time ?? ""}`.localeCompare(`${b.next.iso}${b.next.time ?? ""}`));
    }, [posts, q]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const next = query.trim();
        setParams(next ? { q: next } : {});
    };

    return (
        <div className="min-h-dvh pb-36 md:pb-20">
            <PageHero title="Buscar">
                <form onSubmit={submit} role="search" className="glass relative mt-6 flex items-center rounded-full">
                    <MagnifyingGlassIcon className="pointer-events-none absolute left-5 size-6 text-ink" weight="bold" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Una clase, un lugar, un tema…"
                        aria-label="Buscar actividades"
                        className="h-16 w-full rounded-full bg-transparent pl-14 pr-6 text-lg text-ink outline-none placeholder:text-ink/60"
                    />
                </form>
            </PageHero>

            <main className="mx-auto max-w-3xl px-4 pt-2 md:px-6 md:pt-4">
                {loading ? (
                    <Skeleton className="h-48 w-full rounded-[1.75rem]" />
                ) : !q ? (
                    <p className="text-subtle">Busca entre todas las actividades próximas: títulos, espacios, lugares y temas.</p>
                ) : results.length === 0 ? (
                    <p className="rounded-[1.75rem] bg-card p-6 font-semibold text-ink">Nada coincide con “{params.get("q")}”.</p>
                ) : (
                    <>
                        <p className="mb-3 text-sm text-subtle">{pluralize(results.length, "resultado", "resultados")}</p>
                        <ListCard>
                            {results.map(({ post, next, recurring }) => (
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
                    </>
                )}
            </main>
            <Navbar />
        </div>
    );
};
