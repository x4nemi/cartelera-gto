import clsx from "clsx";
import { useState } from "react";

import type { PostData } from "@/types";
import { activityLook } from "@/utils/activity";

/**
 * Square thumbnail for list rows: the event's own flyer for one-off events,
 * a flat icon tile for weekly classes (they usually share one flyer, which
 * reads as a repeated picture in a list). Falls back to the tile when the
 * flyer fails to load.
 */
export const ActivityThumb = ({
    post,
    recurring,
    className = "size-14 rounded-xl",
}: {
    post: PostData;
    recurring: boolean;
    className?: string;
}) => {
    const [broken, setBroken] = useState(false);
    const src = post.images?.[0];

    if (!recurring && src && !broken) {
        return (
            <img
                src={src}
                alt=""
                loading="lazy"
                onError={() => setBroken(true)}
                className={clsx("shrink-0 select-none object-cover", className)}
            />
        );
    }

    const { icon: Icon, bg, fg } = activityLook(post);
    return (
        <span
            aria-hidden
            className={clsx("flex shrink-0 items-center justify-center", className)}
            style={{ backgroundColor: bg, color: fg }}
        >
            <Icon className="size-1/2" weight="duotone" />
        </span>
    );
};
