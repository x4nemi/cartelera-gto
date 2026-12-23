import clsx from "clsx";
import type { ReactNode } from "react";

/**
 * Sky backdrop for page heroes: day gradient with a sun, night gradient with
 * stars and a moon. Soft color blobs sit near the bottom so whatever glass
 * floats over the hero has color to blur, the way the city illustration will.
 */
export const SkyHero = ({
    children,
    className,
    sunClassName = "left-1/2 top-16 size-[72px] md:left-[46%] md:size-20",
    blobs = true,
}: {
    children: ReactNode;
    className?: string;
    sunClassName?: string;
    blobs?: boolean;
}) => (
    <div className={clsx("sky", className)}>
        <div aria-hidden className={clsx("sky-sun absolute -z-10 rounded-full", sunClassName)} />
        {blobs && (
            <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40">
                <span className="sky-blob bottom-4 left-[4%] h-24 w-44 bg-[#d81e62]" />
                <span className="sky-blob bottom-10 left-[24%] h-20 w-40 bg-[#ffb224]" />
                <span className="sky-blob bottom-2 left-[44%] h-24 w-48 bg-[#0b7a62]" />
                <span className="sky-blob bottom-12 left-[64%] h-20 w-40 bg-[#8b7cf6]" />
                <span className="sky-blob bottom-0 left-[82%] h-24 w-44 bg-[#7fd0ee]" />
            </div>
        )}
        {children}
    </div>
);
