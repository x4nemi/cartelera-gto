import type { ReactNode } from "react";

import { SkyHero } from "@/components/ui/skyHero";
import { ThemeToggle } from "@/components/ui/themeToggle";

/** Short sky header for list pages: big title, optional line under it, theme switch on mobile. */
export const PageHero = ({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) => (
    <SkyHero className="pb-10 md:pb-14 md:pt-24" sunClassName="right-[12%] top-10 size-20 md:right-[18%] md:top-24" blobs={false}>
        <div className="mx-auto max-w-6xl px-4 md:px-6" style={{ paddingTop: "max(1.5rem, env(safe-area-inset-top))" }}>
            <div className="flex items-start justify-between gap-4 md:pt-8">
                <div>
                    <h1 className="text-hero text-ink">{title}</h1>
                    {subtitle && <p className="mt-2 font-medium text-ink">{subtitle}</p>}
                </div>
                <ThemeToggle className="md:hidden" />
            </div>
            {children}
        </div>
    </SkyHero>
);
