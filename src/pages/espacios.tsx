import { Navbar } from "@/components/navbar";
import { OrganizerCta } from "@/components/organizerCta";
import { SpacesChips } from "@/components/spacesChips";
import { PageHero } from "@/components/ui/pageHero";

/** All the spaces and collectives on the cartelera. */
export const Espacios = () => (
    <div className="min-h-dvh pb-36 md:pb-20">
        <PageHero title="Espacios" subtitle="Centros culturales, cafés y colectivos de Guanajuato capital. Elige uno para ver sus eventos." />
        <main className="mx-auto flex max-w-6xl flex-col gap-14 px-4 pt-2 md:px-6 md:pt-4">
            <SpacesChips heading={false} />
            <OrganizerCta />
        </main>
        <Navbar />
    </div>
);
