import { useEvents } from "@/hooks/useEvents";
import { getDisplay, capitalize } from "@/utils/postDisplay";
import { PostData } from "@/types";
import { EventCard } from "./eventCard";
import { EventCardSkeleton } from "./eventCardSkeleton";

/** Pinterest-style masonry feed: events ordered by date, grouped by month. */
export const MasonryEventFeed = () => {
    const { posts, loading, loadingMore, hasMore, loadMore } = useEvents();

    const items = posts
        .map((post) => ({ post, display: getDisplay(post) }))
        .filter((entry): entry is { post: PostData; display: NonNullable<ReturnType<typeof getDisplay>> } => entry.display !== null)
        .sort((a, b) => {
            const aKey = `${a.display.iso}T${a.display.time ?? "99:99"}`;
            const bKey = `${b.display.iso}T${b.display.time ?? "99:99"}`;
            return aKey < bKey ? -1 : 1;
        });

    // A single Instagram post split into several events (parentShortCode) can leave
    // siblings pointing at the exact same poster image. This grid shows only the
    // picture, so a repeated image reads as a broken duplicate — keep just the
    // soonest occurrence. Other views (list, search, day agenda) still show every
    // event, since those render each one's own title/time.
    const seenImages = new Set<string>();
    const dedupedItems = items.filter(({ post }) => {
        const image = post.images[0];
        if (image && seenImages.has(image)) return false;
        if (image) seenImages.add(image);
        return true;
    });

    const monthGroups = new Map<
        string,
        { date: Date; items: { post: PostData; time: string | null }[] }
    >();
    dedupedItems.forEach(({ post, display }) => {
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
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="mt-4 self-center rounded-full px-5 py-2.5 text-sm font-semibold"
                    style={{ backgroundColor: "var(--accent-fill)", color: "var(--accent-foreground)" }}
                >
                    {loadingMore ? "Cargando..." : "Cargar más"}
                </button>
            )}
        </div>
    );
};
