import { HeartIcon, InstagramLogoIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import type { ReactNode } from "react";

import { ActivityThumb } from "@/components/activityThumb";
import { openEvent } from "@/hooks/useEventSheet";
import { toggleLike, useIsLiked } from "@/hooks/useLikedEvents";
import type { PostData } from "@/types";
import { titleOf, venueName } from "@/utils/activity";

type Action = "instagram" | "like";

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

export const RoundAction = ({
    label,
    onClick,
    href,
    children,
    active,
}: {
    label: string;
    onClick?: () => void;
    href?: string;
    children: ReactNode;
    active?: boolean;
}) => {
    const cls = clsx(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-soft transition-colors hover:bg-soft-strong",
        active ? "text-bugambilia" : "text-ink"
    );
    return href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cls} onClick={stop}>
            {children}
        </a>
    ) : (
        <button
            type="button"
            aria-label={label}
            aria-pressed={active}
            className={cls}
            onClick={(e) => {
                stop(e);
                onClick?.();
            }}
        >
            {children}
        </button>
    );
};

const LikeAction = ({ post, plain }: { post: PostData; plain?: boolean }) => {
    const liked = useIsLiked(post);
    const icon = <HeartIcon className="size-5" weight={liked ? "fill" : "bold"} />;
    if (plain) {
        return (
            <button
                type="button"
                aria-label={liked ? "Quitar de guardados" : "Guardar"}
                aria-pressed={liked}
                onClick={(e) => {
                    stop(e);
                    toggleLike(post);
                }}
                className={clsx("flex size-10 shrink-0 items-center justify-center", liked ? "text-bugambilia" : "text-subtle")}
            >
                <HeartIcon className="size-6" weight={liked ? "fill" : "regular"} />
            </button>
        );
    }
    return (
        <RoundAction label={liked ? "Quitar de guardados" : "Guardar"} active={liked} onClick={() => toggleLike(post)}>
            {icon}
        </RoundAction>
    );
};

/**
 * One activity in a list card: thumbnail, an añil kicker (time or date),
 * title and a quiet second line, with round actions on the right.
 */
export const ActivityRow = ({
    post,
    recurring,
    kicker,
    subtitle,
    subtitleTone = "subtle",
    iso,
    time,
    actions = ["instagram", "like"],
    plainLike,
    leading,
}: {
    post: PostData;
    recurring: boolean;
    kicker?: string | null;
    subtitle?: string | null;
    subtitleTone?: "subtle" | "agave";
    iso?: string;
    time?: string | null;
    actions?: Action[];
    /** Bare heart (mobile home) instead of a round button. */
    plainLike?: boolean;
    /** Replaces the thumbnail (e.g. a date tile or a session count). */
    leading?: ReactNode;
}) => {
    const second = subtitle === undefined ? venueName(post) : subtitle;
    return (
        <li>
            <div
                role="button"
                tabIndex={0}
                onClick={() => openEvent(post, iso, time)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openEvent(post, iso, time);
                    }
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-1 py-3 text-left transition-colors hover:bg-soft/50 focus-visible:outline-2 focus-visible:outline-anil md:gap-4"
            >
                {leading ?? <ActivityThumb post={post} recurring={recurring} />}
                <div className="min-w-0 flex-1">
                    {kicker && <p className="font-num text-sm font-bold text-anil">{kicker}</p>}
                    <p className="line-clamp-2 font-semibold leading-snug text-ink">{titleOf(post)}</p>
                    {second && (
                        <p className={clsx("truncate text-sm", subtitleTone === "agave" ? "font-medium text-agave" : "text-subtle")}>
                            {second}
                        </p>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    {actions.includes("instagram") && post.url && (
                        <RoundAction label="Ver en Instagram" href={post.url}>
                            <InstagramLogoIcon className="size-5" weight="bold" />
                        </RoundAction>
                    )}
                    {actions.includes("like") && <LikeAction post={post} plain={plainLike} />}
                </div>
            </div>
        </li>
    );
};

/** White (night: indigo) rounded card that holds activity rows with hairlines between them. */
export const ListCard = ({ children, className }: { children: ReactNode; className?: string }) => (
    <ul
        className={clsx(
            "divide-y divide-line rounded-[1.75rem] bg-card px-3 py-1 shadow-[0_1px_0_var(--c-line)] md:px-4",
            className
        )}
    >
        {children}
    </ul>
);

/** Section heading with a quiet count on the right ("Hoy, martes 22 · 3 actividades"). */
export const SectionHeading = ({
    title,
    meta,
    as: Tag = "h2",
    className,
}: {
    title: ReactNode;
    meta?: ReactNode;
    as?: "h1" | "h2" | "h3";
    className?: string;
}) => (
    <div className={clsx("mb-3 flex items-baseline justify-between gap-3", className)}>
        <Tag className="text-section text-ink">{title}</Tag>
        {meta && <span className="shrink-0 text-sm text-subtle">{meta}</span>}
    </div>
);
