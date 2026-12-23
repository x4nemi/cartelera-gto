import { Skeleton } from "@heroui/react";
import { Link } from "react-router-dom";

import { useProfiles } from "@/hooks/useProfiles";
import { initialOf, spaceColor } from "@/utils/activity";

/** "Ellos ya están en la cartelera": one pill per approved space, initial in a colored circle. */
export const SpacesChips = ({ heading = true }: { heading?: boolean }) => {
    const { users, loading } = useProfiles();
    const spaces = [...users].sort((a, b) =>
        (a.fullName || a.username).localeCompare(b.fullName || b.username, "es")
    );

    return (
        <section>
            {heading && (
                <>
                    <h2 className="text-section text-ink">Ellos ya están en la cartelera</h2>
                    <p className="mt-1 text-sm text-subtle">
                        {loading ? "Cargando espacios…" : `${spaces.length} espacios y colectivos. Elige uno para ver sus eventos.`}
                    </p>
                </>
            )}
            <ul className="mt-4 flex flex-wrap gap-2.5">
                {loading &&
                    Array.from({ length: 12 }).map((_, i) => (
                        <li key={i}>
                            <Skeleton className="h-11 rounded-full" style={{ width: 110 + ((i * 37) % 80) }} />
                        </li>
                    ))}
                {spaces.map((u) => {
                    const name = u.fullName || u.username;
                    const color = spaceColor(u.username);
                    return (
                        <li key={u.username}>
                            <Link
                                to={`/eventos/${u.username}`}
                                className="flex items-center gap-2.5 rounded-full bg-card py-1.5 pl-1.5 pr-4 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-anil"
                            >
                                <span
                                    aria-hidden
                                    className="font-num flex size-8 items-center justify-center rounded-full text-sm font-extrabold"
                                    style={{ backgroundColor: color.bg, color: color.fg }}
                                >
                                    {initialOf(name)}
                                </span>
                                {name}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};
