import { useEffect, useState } from "react";
import { useEvents } from "@/hooks/useEvents";
import { getDisplay, capitalize } from "@/utils/postDisplay";
import { PostData } from "@/types";
import { EventCard } from "./eventCard";
import { EventCardSkeleton } from "./eventCardSkeleton";

/** Pinterest-style masonry feed: events ordered by date, grouped by month. */
export const MasonryEventFeed = () => {
    const { posts, loading, loadingMore, hasMore, loadMore } = useEvents();

    // The API paginates by scan order, not event date, so a single page can mix
    // months and a later page can backfill earlier months. "Cargar más" keeps
    // fetching pages until none are left, so a month never shows up half-loaded.
    // The view is frozen while that happens so cards don't reshuffle mid-fetch —
    // it swaps to the fully-loaded list in one go once every page is in.
    const [loadingAll, setLoadingAll] = useState(false);
    const [frozenPosts, setFrozenPosts] = useState<PostData[] | null>(null);
    useEffect(() => {
        if (!loadingAll || loadingMore) return;
        if (!hasMore) {
            setLoadingAll(false);
            setFrozenPosts(null);
            return;
        }
        loadMore();
    }, [loadingAll, loadingMore, hasMore, loadMore]);

    const items = (frozenPosts ?? posts)
        .map((post) => ({ post, display: getDisplay(post) }))
        .filter((entry): entry is { post: PostData; display: NonNullable<ReturnType<typeof getDisplay>> } => entry.display !== null)
        .sort((a, b) => {
            const aKey = `${a.display.iso}T${a.display.time ?? "99:99"}`;
            const bKey = `${b.display.iso}T${b.display.time ?? "99:99"}`;
            return aKey < bKey ? -1 : 1;
        });

    const monthGroups = new Map<
        string,
        { date: Date; items: { post: PostData; time: string | null }[] }
    >();
    items.forEach(({ post, display }) => {
        const monthKey = display.iso.slice(0, 7);
        if (!monthGroups.has(monthKey)) monthGroups.set(monthKey, { date: display.date, items: [] });
        monthGroups.get(monthKey)!.items.push({ post, time: display.time });
    });
    const months = [...monthGroups.entries()].sort(([a], [b]) => (a < b ? -1 : 1));

    return (
        <div className="flex flex-col gap-8">
            {loading && (
                <div className="columns-2 gap-4 md:columns-2 lg:columns-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="mb-4 break-inside-avoid">
                            <EventCardSkeleton />
                        </div>
                    ))}
                </div>
            )}

            {!loading &&
                months.map(([monthKey, group]) => {
                    const monthLabel = capitalize(
                        group.date.toLocaleDateString("es-MX", { month: "long", year: "numeric" })
                    );
                    return (
                        <div key={monthKey} className="flex flex-col gap-3">
                            <h3 className="text-lg font-bold">{monthLabel}</h3>
                            <div className="columns-2 gap-4 md:columns-2 lg:columns-3">
                                {group.items.map(({ post, time }) => (
                                    <div key={post._id} className="mb-4 break-inside-avoid">
                                        <EventCard event={post} time={time} imageMode="natural" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}

            {hasMore && !loading && (
                <button
                    onClick={() => {
                        setFrozenPosts(posts);
                        setLoadingAll(true);
                    }}
                    disabled={loadingAll}
                    className="mt-4 self-center rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-70"
                    style={{ backgroundColor: "var(--accent-fill)", color: "var(--accent-foreground)" }}
                >
                    {loadingAll ? "Cargando todos los eventos..." : "Cargar más"}
                </button>
            )}
        </div>
    );
};
