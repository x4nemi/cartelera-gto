import { useEffect, useMemo, useState } from "react";

import { CosmosAPI } from "@/config/apiClient";
import type { PostData } from "@/types";
import { expandSessions, type Session } from "@/utils/activity";

const CACHE_TTL = 5 * 60 * 1000;
const PAGE_SIZE = 100;

let cache: { posts: PostData[]; at: number } | null = null;
let inflight: Promise<PostData[]> | null = null;

/** Every published post with a date today or later, across all pages. */
async function fetchAllUpcoming(): Promise<PostData[]> {
    if (cache && Date.now() - cache.at < CACHE_TTL) return cache.posts;
    if (inflight) return inflight;
    inflight = (async () => {
        const all: PostData[] = [];
        for (let page = 1; page <= 20; page++) {
            const res = await CosmosAPI.getEvents({ page, limit: PAGE_SIZE, upcoming: true });
            all.push(...res.data);
            if (!res.pagination?.hasNextPage) break;
        }
        cache = { posts: all, at: Date.now() };
        return all;
    })().finally(() => {
        inflight = null;
    });
    return inflight;
}

/**
 * All upcoming activities — one-off events and weekly classes alike — plus
 * each one expanded into dated sessions, so every view (week strip, calendar,
 * day lists) counts the same things.
 */
export function useActivities() {
    const [posts, setPosts] = useState<PostData[]>(cache?.posts ?? []);
    const [loading, setLoading] = useState(!cache);
    const [error, setError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetchAllUpcoming()
            .then((p) => {
                if (!cancelled) setPosts(p);
            })
            .catch((err) => {
                // eslint-disable-next-line no-console
                console.error("Failed to fetch activities:", err);
                if (!cancelled) setError(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const sessions = useMemo(() => expandSessions(posts), [posts]);

    /** Sessions grouped by ISO day, each day sorted by time. */
    const byDay = useMemo(() => {
        const map = new Map<string, Session[]>();
        for (const s of sessions) {
            const list = map.get(s.iso);
            if (list) list.push(s);
            else map.set(s.iso, [s]);
        }
        return map;
    }, [sessions]);

    return { posts, sessions, byDay, loading, error };
}
