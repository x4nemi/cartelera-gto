import { Avatar, Description, Label, ListBox } from "@heroui/react";
import type { Selection } from "@heroui/react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CosmosAPI } from "@/config/apiClient";
import { useProfiles } from "@/hooks/useProfiles";
import { initials } from "@/utils/organizer";
import type { PostData } from "@/types";

export const OrganizersBubbles = () => {
    const { users, loading } = useProfiles();
    const navigate = useNavigate();
    const [counts, setCounts] = useState<Record<string, number>>({});

    // Count upcoming events per organizer → shown as each item's description.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const map: Record<string, number> = {};
            let page = 1;
            for (let guard = 0; guard < 20; guard++) {
                const res = await CosmosAPI.getEvents({ page, limit: 100, upcoming: true });
                res.data.forEach((p: PostData) => {
                    const k = p.ownerUsername || p.owner?.username;
                    if (k) map[k] = (map[k] || 0) + 1;
                });
                if (!res.pagination?.hasNextPage) break;
                page++;
            }
            if (!cancelled) setCounts(map);
        })().catch(() => {
            /* leave unsorted if counting fails */
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const sorted = useMemo(
        () => [...users].sort((a, b) => (counts[b.username] || 0) - (counts[a.username] || 0)),
        [users, counts]
    );

    const handleSelectionChange = (keys: Selection) => {
        if (keys === "all") return;
        const [key] = Array.from(keys);
        if (typeof key === "string") navigate(`/eventos/${key}`);
    };

    if (loading || sorted.length === 0) return null;

    return (
        <section className="w-full">
            <div
                className="relative overflow-hidden rounded-3xl px-4 py-6 text-center"
                style={{ backgroundColor: "var(--surface-secondary)" }}
            >
                <div className="organizers-grid pointer-events-none absolute inset-0" aria-hidden="true" />

                <div className="relative z-10">
                    <h2 className="text-h3">Ellos ya están en la cartelera</h2>
                    <p className="mt-1 text-sm text-muted">
                        {users.length} espacios y colectivos · toca uno para ver su perfil
                    </p>

                    <ListBox
                        aria-label="Organizadores"
                        className="mx-auto mt-6 max-h-[420px] w-full max-w-md overflow-y-auto rounded-2xl border border-default-200 bg-surface p-2 text-left"
                        selectionMode="single"
                        onSelectionChange={handleSelectionChange}
                    >
                        {sorted.map((u) => {
                            const count = counts[u.username] || 0;
                            return (
                                <ListBox.Item key={u.username} id={u.username} textValue={u.fullName || u.username}>
                                    <Avatar size="sm">
                                        <Avatar.Image
                                            alt={u.fullName || u.username}
                                            src={u.profilePicUrl}
                                            loading="lazy"
                                        />
                                        <Avatar.Fallback>{initials(u)}</Avatar.Fallback>
                                    </Avatar>
                                    <div className="flex flex-col">
                                        <Label>{u.fullName || u.username}</Label>
                                        <Description>
                                            {count > 0
                                                ? `${count} evento${count === 1 ? "" : "s"} próximo${count === 1 ? "" : "s"}`
                                                : `@${u.username}`}
                                        </Description>
                                    </div>
                                    <ListBox.ItemIndicator />
                                </ListBox.Item>
                            );
                        })}
                    </ListBox>

                    <p className="mt-4 text-xs text-muted">Toca un organizador para ver su perfil y sus eventos</p>
                </div>
            </div>
        </section>
    );
};
