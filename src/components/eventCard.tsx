import { HeartIcon, InstagramLogoIcon } from "@phosphor-icons/react";
import clsx from "clsx";

import { ActivityThumb } from "@/components/activityThumb";
import { openEvent } from "@/hooks/useEventSheet";
import { toggleLike, useIsLiked } from "@/hooks/useLikedEvents";
import type { PostData } from "@/types";
import { highlightMatch } from "@/utils/highlight";
import { dayTimeLabel, isFree, nextSession, priceLabel, titleOf, venueName } from "@/utils/activity";
import { isOngoing } from "@/utils/recurrence";

/**
 * Poster card for "Próximos eventos": the flyer with a glass heart, then the
 * date in añil, the price (Gratis in agave), title, venue and an Instagram link.
 */
export const EventCard = ({
    event,
    iso,
    time,
    highlight,
    className,
}: {
    event: PostData;
    iso?: string;
    time?: string | null;
    highlight?: string;
    className?: string;
}) => {
    const liked = useIsLiked(event);
    const next = iso ? { iso, time: time ?? null } : nextSession(event);
    const place = event.location || venueName(event);
    const free = isFree(event);

    return (
        <article className={clsx("flex min-w-0 flex-col", className)}>
            <div className="relative">
                <button
                    type="button"
                    onClick={() => openEvent(event, next?.iso, next?.time)}
                    className="block w-full overflow-hidden rounded-[1.75rem] bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-anil"
                    aria-label={`Ver ${titleOf(event)}`}
                >
                    <ActivityThumb
                        post={event}
                        recurring={isOngoing(event.dates, event.endsOn) && !event.images?.[0]}
                        className="aspect-[4/5] w-full transition-transform duration-500 hover:scale-[1.02]"
                    />
                </button>
                <button
                    type="button"
                    onClick={() => toggleLike(event)}
                    aria-label={liked ? "Quitar de guardados" : "Guardar"}
                    aria-pressed={liked}
                    className={clsx(
                        "glass absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full",
                        liked ? "text-bugambilia" : "text-ink"
                    )}
                >
                    <HeartIcon className="size-5" weight={liked ? "fill" : "bold"} />
                </button>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2 px-1">
                {next && <span className="font-num text-sm font-bold text-anil">{dayTimeLabel(next.iso, next.time)}</span>}
                <span className={clsx("shrink-0 truncate text-sm font-bold", free ? "text-agave" : "text-ink")}>
                    {priceLabel(event)}
                </span>
            </div>
            <h3 className="mt-0.5 px-1 font-display text-lg font-bold leading-snug text-ink md:text-xl">
                {highlightMatch(titleOf(event), highlight)}
            </h3>
            {place && <p className="truncate px-1 text-sm text-subtle">{highlightMatch(place, highlight)}</p>}
            {event.url && (
                <a
                    href={event.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 flex w-fit items-center gap-1.5 px-1 text-sm font-semibold text-anil hover:underline"
                >
                    <InstagramLogoIcon className="size-4" weight="bold" />
                    Ver en Instagram
                </a>
            )}
        </article>
    );
};
