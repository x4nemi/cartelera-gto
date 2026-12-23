import {
    CalendarDotsIcon,
    CaretDownIcon,
    CaretLeftIcon,
    CaretRightIcon,
    ExportIcon,
    HeartIcon,
    InstagramLogoIcon,
    MapPinIcon,
} from "@phosphor-icons/react";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { useNavigate } from "react-router-dom";

import { closeEvent, openEvent, useOpenEvent } from "@/hooks/useEventSheet";
import { toggleLike, useIsLiked } from "@/hooks/useLikedEvents";
import type { PostData } from "@/types";
import {
    cleanAddress,
    dayTimeLabel,
    googleCalendarUrl,
    isFree,
    longDateLabel,
    mapsSearchUrl,
    nextSession,
    priceLabel,
    scheduleLabel,
    titleOf,
    venueName,
} from "@/utils/activity";
import { isOngoing } from "@/utils/recurrence";
import { addToast } from "@/utils/toast";

/** The one event sheet, driven by `openEvent()`. Mounted once in App. */
export const EventSheet = () => {
    const open = useOpenEvent();
    // Keep the last event while the sheet animates out.
    const [shown, setShown] = useState(open);
    useEffect(() => {
        if (open) setShown(open);
    }, [open]);

    return (
        <ModalOverlay
            isOpen={!!open}
            onOpenChange={(o) => !o && closeEvent()}
            isDismissable
            className="sheet-overlay fixed inset-0 z-[60] flex items-stretch justify-center bg-tinta/40 md:items-center md:p-6"
        >
            <Modal className="sheet-panel relative h-full w-full outline-none md:h-auto md:max-h-[calc(100dvh-3rem)] md:max-w-4xl">
                {shown && <SheetBody post={shown.post} iso={shown.iso} time={shown.time} />}
            </Modal>
        </ModalOverlay>
    );
};

const SheetBody = ({ post, iso, time }: { post: PostData; iso?: string; time?: string | null }) => {
    const navigate = useNavigate();
    const liked = useIsLiked(post);
    const [showCaption, setShowCaption] = useState(false);
    const recurring = isOngoing(post.dates, post.endsOn);
    const session = iso ? { iso, time: time ?? null } : nextSession(post);
    const image = post.images?.[0];
    const venue = venueName(post);
    const address = cleanAddress(post.location, venue);
    const free = isFree(post);

    const dateMain = recurring ? scheduleLabel(post) : session ? longDateLabel(session.iso) : null;
    const dateSub = recurring
        ? session
            ? `Próxima: ${dayTimeLabel(session.iso, session.time)}`
            : null
        : session?.time ?? null;

    const goToSpace = () => {
        if (!post.owner?.username) return;
        closeEvent();
        navigate(`/eventos/${post.owner.username}`);
    };

    const share = async () => {
        const url = post.url || window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: titleOf(post), url });
            } else {
                await navigator.clipboard.writeText(url);
                addToast({ title: "Enlace copiado" });
            }
        } catch {
            /* the person closed the share sheet */
        }
    };

    return (
        <Dialog
            aria-label={titleOf(post)}
            className="relative flex h-full flex-col overflow-y-auto overscroll-contain bg-page outline-none md:max-h-[calc(100dvh-3rem)] md:rounded-[2rem] md:shadow-2xl"
        >
            {/* Blurred flyer behind everything. */}
            <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden md:absolute md:rounded-[2rem]">
                {image && <img src={image} alt="" className="h-full w-full scale-125 object-cover blur-3xl saturate-150" />}
                <div className="absolute inset-0 bg-white/35 dark:bg-tinta/55" />
            </div>

            <div className="sticky top-0 z-10 flex items-center justify-between p-4 md:p-5" style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}>
                <button
                    type="button"
                    onClick={closeEvent}
                    aria-label="Regresar"
                    className="glass flex size-12 items-center justify-center rounded-full text-ink"
                >
                    <CaretLeftIcon className="size-5" weight="bold" />
                </button>
                <div className="glass flex items-center gap-1 rounded-full p-1">
                    <button
                        type="button"
                        onClick={() => toggleLike(post)}
                        aria-label={liked ? "Quitar de guardados" : "Guardar"}
                        aria-pressed={liked}
                        className={clsx("flex size-10 items-center justify-center rounded-full", liked ? "text-bugambilia" : "text-ink")}
                    >
                        <HeartIcon className="size-6" weight={liked ? "fill" : "bold"} />
                    </button>
                    <button
                        type="button"
                        onClick={share}
                        aria-label="Compartir"
                        className="flex size-10 items-center justify-center rounded-full text-ink"
                    >
                        <ExportIcon className="size-6" weight="bold" />
                    </button>
                </div>
            </div>

            <div className="relative flex flex-1 flex-col gap-5 px-4 pb-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:items-start md:gap-6 md:px-6">
                {image && (
                    <div className="flex justify-center md:sticky md:top-20">
                        <img
                            src={image}
                            alt={titleOf(post)}
                            className="max-h-[46dvh] w-auto max-w-[80%] rounded-[1.75rem] object-contain shadow-[0_24px_50px_-20px_rgb(27_23_80/0.6)] md:max-h-[70dvh] md:max-w-full"
                        />
                    </div>
                )}

                <div className="glass mt-auto flex flex-col gap-4 rounded-[2rem] p-5 md:mt-0 md:p-6" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
                    <Heading slot="title" className="font-display text-[1.75rem] font-extrabold leading-[1.1] text-ink md:text-3xl">
                        {titleOf(post)}
                    </Heading>

                    {(dateMain || dateSub) && (
                        <div className="flex items-center gap-3">
                            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-card text-anil">
                                <CalendarDotsIcon className="size-7" weight="duotone" />
                            </span>
                            <div className="min-w-0 flex-1">
                                {dateMain && <p className="font-semibold leading-snug text-ink">{dateMain}</p>}
                                {dateSub && <p className="text-ink/80">{dateSub}</p>}
                            </div>
                            <span
                                className={clsx(
                                    "max-w-[40%] shrink-0 truncate rounded-full px-3.5 py-1.5 text-sm font-bold",
                                    free ? "bg-agave text-on-agave" : "bg-card text-ink"
                                )}
                                title={post.price}
                            >
                                {priceLabel(post)}
                            </span>
                        </div>
                    )}

                    {(venue || address) && (
                        <button
                            type="button"
                            onClick={post.owner?.username ? goToSpace : undefined}
                            disabled={!post.owner?.username}
                            className="flex items-center gap-3 text-left disabled:cursor-default"
                        >
                            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-card text-anil">
                                <MapPinIcon className="size-7" weight="duotone" />
                            </span>
                            <span className="min-w-0 flex-1">
                                {venue && <span className="block font-semibold leading-snug text-ink">{venue}</span>}
                                {address && <span className="block text-ink/80">{address}</span>}
                            </span>
                            {post.owner?.username && <CaretRightIcon className="size-5 shrink-0 text-ink" weight="bold" />}
                        </button>
                    )}

                    {session && (
                        <a
                            href={googleCalendarUrl(post, session.iso, session.time)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-14 items-center justify-center rounded-full bg-anil text-[1.05rem] font-semibold text-on-anil transition-transform active:scale-[0.98]"
                        >
                            Agregar a mi calendario
                        </a>
                    )}

                    <div className="grid grid-cols-[auto_1fr] gap-3">
                        <a
                            href={mapsSearchUrl(post.location || venue)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-14 items-center justify-center rounded-full bg-card px-6 font-semibold text-ink"
                        >
                            Cómo llegar
                        </a>
                        {post.url && (
                            <a
                                href={post.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-14 items-center justify-center gap-2 rounded-full bg-card px-5 font-semibold text-ink"
                            >
                                <InstagramLogoIcon className="size-6" weight="bold" />
                                Ver en Instagram
                            </a>
                        )}
                    </div>

                    {post.caption && (
                        <div>
                            <button
                                type="button"
                                onClick={() => setShowCaption((v) => !v)}
                                aria-expanded={showCaption}
                                className="flex items-center gap-1.5 text-sm font-semibold text-anil"
                            >
                                {showCaption ? "Ocultar descripción" : "Ver descripción"}
                                <CaretDownIcon className={clsx("size-4 transition-transform", showCaption && "rotate-180")} weight="bold" />
                            </button>
                            {showCaption && (
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/85">{post.caption}</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Dialog>
    );
};

/**
 * Back-compat wrapper for screens that still pass `isOpen`/`onOpenChange`
 * (e.g. Semanales): forwards to the shared sheet.
 */
export const EventModal = ({
    event,
    isOpen,
    onOpenChange,
}: {
    event: PostData;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) => {
    const open = useOpenEvent();
    const shownRef = useRef(false);

    useEffect(() => {
        if (isOpen) openEvent(event);
    }, [isOpen, event]);

    // Report the close only after the sheet has actually shown this event.
    useEffect(() => {
        if (open?.post === event) {
            shownRef.current = true;
        } else if (shownRef.current) {
            shownRef.current = false;
            if (isOpen) onOpenChange(false);
        }
    }, [open, event, isOpen, onOpenChange]);

    return null;
};
