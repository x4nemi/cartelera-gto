import { useSyncExternalStore } from "react";

import type { PostData } from "@/types";

export interface OpenEvent {
    post: PostData;
    /** The session that was tapped, so the sheet shows that date/time. */
    iso?: string;
    time?: string | null;
}

let current: OpenEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Open the event sheet (one instance lives in App). */
export function openEvent(post: PostData, iso?: string, time?: string | null) {
    current = { post, iso, time };
    emit();
}

export function closeEvent() {
    current = null;
    emit();
}

export function useOpenEvent() {
    return useSyncExternalStore(
        (l) => {
            listeners.add(l);
            return () => listeners.delete(l);
        },
        () => current,
        () => null
    );
}
