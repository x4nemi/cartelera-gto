import { CosmosAPI, PaginatedResponse, PostData } from "@/config/apiClient";
import { isOngoing } from "@/utils/recurrence";
import { useCallback, useEffect, useRef, useState } from "react";

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
/** Safety cap on empty months skipped in a row while looking for the next one with events. */
const MAX_EMPTY_MONTHS = 12;

interface CacheEntry {
    response: PaginatedResponse<PostData>;
    timestamp: number;
}

const monthCache = new Map<string, CacheEntry>();

function getCachedMonth(month: string): PaginatedResponse<PostData> | null {
    const entry = monthCache.get(month);
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
        return entry.response;
    }
    if (entry) monthCache.delete(month);
    return null;
}

function setCachedMonth(month: string, response: PaginatedResponse<PostData>) {
    monthCache.set(month, { response, timestamp: Date.now() });
}

export function invalidateEventsCache() {
    monthCache.clear();
}

const currentMonth = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** "YYYY-MM" of the month right after the given one. */
const nextMonth = (month: string): string => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m, 1); // `m` is 1-indexed, so this lands on next month
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function useEvents() {
    const [posts, setPosts] = useState<PostData[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const monthRef = useRef(currentMonth());
    const fetchedRef = useRef(false);

    // Events are queried a full calendar month at a time (matching how every view
    // groups them) rather than by raw skip/limit offsets. Offset paging combined
    // with a live collection can hand back a page that overlaps or precedes one
    // already shown — e.g. a new post inserted between two fetches shifts every
    // later page — which reshuffled/backfilled the feed once it was on screen.
    // A month, once fetched, is complete and never revisited.
    const fetchMonth = useCallback(async (month: string) => {
        const cached = getCachedMonth(month);
        const response = cached ?? (await CosmosAPI.getEvents({ month, upcoming: true }));
        if (!cached) setCachedMonth(month, response);

        // Recurring and long-running events are shown in their own section,
        // so keep them out of the date-ordered timeline.
        const newPosts = response.data.filter((post) => !isOngoing(post.dates, post.endsOn));
        monthRef.current = month;
        return { newPosts, hasNext: response.pagination.hasNextPage };
    }, []);

    // Initial load
    useEffect(() => {
        if (fetchedRef.current) return;
        fetchedRef.current = true;

        (async () => {
            setLoading(true);
            try {
                const { newPosts, hasNext } = await fetchMonth(monthRef.current);
                setPosts(newPosts);
                setHasMore(hasNext);
            } catch (err) {
                // eslint-disable-next-line no-console
                console.error("Failed to fetch events:", err);
            } finally {
                setLoading(false);
            }
        })();
    }, [fetchMonth]);

    const loadMore = useCallback(async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);
        try {
            let month = nextMonth(monthRef.current);
            // Skip months with no (non-recurring) events so a click always yields new cards.
            for (let guard = 0; guard < MAX_EMPTY_MONTHS; guard++) {
                const { newPosts, hasNext } = await fetchMonth(month);
                if (newPosts.length > 0) {
                    setPosts((prev) => [...prev, ...newPosts]);
                    setHasMore(hasNext);
                    break;
                }
                setHasMore(hasNext);
                if (!hasNext) break;
                month = nextMonth(month);
            }
        } catch (err) {
            // eslint-disable-next-line no-console
            console.error("Failed to fetch events:", err);
        } finally {
            setLoadingMore(false);
        }
    }, [loadingMore, hasMore, fetchMonth]);

    return { posts, loading, loadingMore, hasMore, loadMore };
}
