import { useState } from "react";
import { SquareListUl, LayoutColumns3 } from "@gravity-ui/icons";
import { EventList } from "@/components/eventList";
import { MasonryEventFeed } from "@/components/masonryEventFeed";
import { Navbar } from "@/components/navbar";

type ViewMode = "list" | "masonry";

const ViewToggle = ({ view, onChange }: { view: ViewMode; onChange: (v: ViewMode) => void }) => {
    const options: { value: ViewMode; label: string; icon: typeof SquareListUl }[] = [
        { value: "masonry", label: "Cuadrícula", icon: LayoutColumns3 },
        { value: "list", label: "Lista", icon: SquareListUl },
    ];
    return (
        <div className="mb-4 flex w-fit items-center gap-1 rounded-full border border-surface-tertiary bg-surface-secondary/60 p-1">
            {options.map(({ value, label, icon: Icon }) => {
                const active = view === value;
                return (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(value)}
                        className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-default-100"
                        style={
                            active
                                ? {
                                      backgroundColor: "color-mix(in oklch, var(--accent) 15%, transparent)",
                                      color: "var(--accent)",
                                  }
                                : undefined
                        }
                    >
                        <Icon className="size-4" />
                        {label}
                    </button>
                );
            })}
        </div>
    );
};

export const Agenda = () => {
    const [view, setView] = useState<ViewMode>("masonry");

    return (
        <div className="mx-auto min-h-dvh w-full max-w-xl px-4 pb-28 md:max-w-5xl md:pt-24">
            <ViewToggle view={view} onChange={setView} />

            {view === "list" ? <EventList variant="full" /> : <MasonryEventFeed />}

            <Navbar />
        </div>
    );
};
