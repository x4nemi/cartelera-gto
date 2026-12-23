const CONTACT_URL = "https://www.instagram.com/cartelera.gto";

/** Mango invitation for organizers to get their events listed. */
export const OrganizerCta = () => (
    <section className="flex flex-col items-start gap-5 rounded-[1.75rem] bg-mango p-6 text-tinta md:flex-row md:items-center md:justify-between md:p-8">
        <div>
            <h2 className="font-display text-2xl font-extrabold leading-tight md:text-[1.75rem]">
                ¿Organizas eventos en Guanajuato?
            </h2>
            <p className="mt-1 max-w-md text-[0.95rem]">
                Contáctanos en Instagram y te ayudamos a publicar tus eventos en la cartelera. Es gratis.
            </p>
        </div>
        <a
            href={CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-tinta px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.03]"
        >
            Contactar
        </a>
    </section>
);
