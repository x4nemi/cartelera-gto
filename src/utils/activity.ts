import type { Icon } from "@phosphor-icons/react";
import {
    BabyIcon,
    BarbellIcon,
    BooksIcon,
    CameraIcon,
    ChatsCircleIcon,
    CoffeeIcon,
    FilmSlateIcon,
    GuitarIcon,
    MaskHappyIcon,
    MicrophoneStageIcon,
    MountainsIcon,
    MusicNotesIcon,
    PaletteIcon,
    PersonSimpleTaiChiIcon,
    SparkleIcon,
    TranslateIcon,
} from "@phosphor-icons/react";

import type { PostData } from "@/types";
import { capitalize, toIso } from "@/utils/postDisplay";
import { isOngoing, parseLocalDate } from "@/utils/recurrence";

export { capitalize, toIso };

/** A timed event stays listed until this long after it starts. */
const GRACE_MS = 3 * 60 * 60 * 1000;

export interface Session {
    key: string;
    post: PostData;
    /** "YYYY-MM-DD" */
    iso: string;
    /** "HH:mm" or null for date-only entries. */
    time: string | null;
    /** Weekly class / long-running activity rather than a one-off event. */
    recurring: boolean;
}

const timeOf = (d: string) => (d.length >= 16 && d[10] === "T" ? d.slice(11, 16) : null);

/** Whether a date entry is still worth showing (future, or today within the grace window). */
export const isUpcomingEntry = (d: string, now = new Date()) => {
    const todayIso = toIso(now);
    const day = d.slice(0, 10);
    if (day > todayIso) return true;
    if (day < todayIso) return false;
    if (!timeOf(d)) return true;
    return now.getTime() < parseLocalDate(d).getTime() + GRACE_MS;
};

/** Expand posts into one session per upcoming date, sorted by day then time. */
export function expandSessions(posts: PostData[]): Session[] {
    const now = new Date();
    const out: Session[] = [];
    for (const post of posts) {
        const recurring = isOngoing(post.dates, post.endsOn);
        const seen = new Set<string>();
        for (const d of post.dates ?? []) {
            if (!isUpcomingEntry(d, now)) continue;
            const iso = d.slice(0, 10);
            const time = timeOf(d);
            const key = `${post._id ?? post.shortCode}|${iso}|${time ?? ""}`;
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ key, post, iso, time, recurring });
        }
    }
    return out.sort((a, b) =>
        a.iso === b.iso ? (a.time ?? "99:99").localeCompare(b.time ?? "99:99") : a.iso.localeCompare(b.iso)
    );
}

/** Next upcoming session of a post, if any. */
export function nextSession(post: PostData): { iso: string; time: string | null } | null {
    const now = new Date();
    const next = [...(post.dates ?? [])].sort().find((d) => isUpcomingEntry(d, now));
    return next ? { iso: next.slice(0, 10), time: timeOf(next) } : null;
}

// ── Price ────────────────────────────────────────────────────────────────

const FREE_RE = /gratis|gratuit|entrada libre|acceso libre|sin costo|free/i;

/** No stated price counts as free, as the app has always shown it. */
export const isFree = (post: PostData) => !post.price?.trim() || FREE_RE.test(post.price);

/** "Gratis" or the first line of the stated price. */
export const priceLabel = (post: PostData) =>
    isFree(post) ? "Gratis" : (post.price ?? "").split("\n")[0].trim();

// ── Names ────────────────────────────────────────────────────────────────

export const venueName = (post: PostData) =>
    post.owner?.fullName || post.owner?.username || post.location || "";

/**
 * Address without the venue's own name in front or a trailing city/state
 * ("Casa Cuévano, Campanero #6, Centro, Guanajuato" → "Campanero #6, Centro").
 */
export const cleanAddress = (location: string | undefined, venue: string) => {
    if (!location) return null;
    let out = location.trim();
    if (venue && out.toLowerCase().startsWith(venue.toLowerCase())) out = out.slice(venue.length).replace(/^[\s,.-]+/, "");
    out = out.replace(/(,\s*(Guanajuato|Gto\.?|México|Mexico))+\.?\s*$/i, "").trim();
    return out && out.toLowerCase() !== venue.toLowerCase() ? out : null;
};

export const titleOf = (post: PostData) => post.title || venueName(post) || "Evento";

// ── Dates ────────────────────────────────────────────────────────────────

const weekdayLong = (d: Date) => capitalize(d.toLocaleDateString("es-MX", { weekday: "long" }));
const monthLong = (d: Date) => d.toLocaleDateString("es-MX", { month: "long" });

/** "Hoy" or "Miércoles 23". */
export const dayHeading = (iso: string) =>
    iso === toIso(new Date()) ? "Hoy" : `${weekdayLong(parseLocalDate(iso))} ${parseLocalDate(iso).getDate()}`;

/** "Hoy, martes 22" or "Miércoles 23" (desktop list heading). */
export const dayHeadingLong = (iso: string) => {
    const d = parseLocalDate(iso);
    const base = `${d.toLocaleDateString("es-MX", { weekday: "long" })} ${d.getDate()}`;
    return iso === toIso(new Date()) ? `Hoy, ${base}` : capitalize(base);
};

/** "Sábado 26, 18:00" */
export const dayTimeLabel = (iso: string, time: string | null) => {
    const d = parseLocalDate(iso);
    return `${weekdayLong(d)} ${d.getDate()}${time ? `, ${time}` : ""}`;
};

/** "Sábado 26 de diciembre" */
export const longDateLabel = (iso: string) => {
    const d = parseLocalDate(iso);
    return `${weekdayLong(d)} ${d.getDate()} de ${monthLong(d)}`;
};

/** "Martes 22 de diciembre" for today (mobile home title). */
export const todayTitle = () => longDateLabel(toIso(new Date()));

export const pluralize = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const DAY_ABBR = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const DAY_FULL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const joinEs = (items: string[]) =>
    items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;

/**
 * Weekly schedule from the upcoming dates:
 *   "Martes y jueves, 10:30"            (one time for every day)
 *   "Lun y mié 18:00, mar y jue 9:00"   (times differ by day)
 */
export function scheduleLabel(post: PostData): string | null {
    const now = new Date();
    const timesByDay = new Map<number, Set<string>>();
    for (const d of post.dates ?? []) {
        if (!isUpcomingEntry(d, now)) continue;
        const day = parseLocalDate(d).getDay();
        const t = timeOf(d) ?? "";
        if (!timesByDay.has(day)) timesByDay.set(day, new Set());
        timesByDay.get(day)!.add(t);
    }
    if (timesByDay.size === 0) return null;

    const order = (day: number) => (day + 6) % 7; // Monday first
    const days = [...timesByDay.keys()].sort((a, b) => order(a) - order(b));
    const fmt = (t: string) => t.replace(/^0(\d):/, "$1:");

    const allTimes = new Set(days.flatMap((d) => [...timesByDay.get(d)!]));
    if (allTimes.size === 1) {
        const [t] = [...allTimes];
        const names = days.map((d) => DAY_FULL[d]);
        const label = capitalize(joinEs(names));
        return t ? `${label}, ${fmt(t)}` : label;
    }

    // Group days that share the same time set.
    const groups = new Map<string, number[]>();
    for (const d of days) {
        const k = [...timesByDay.get(d)!].sort().join(" y ");
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(d);
    }
    const parts = [...groups.entries()].map(
        ([times, ds]) => `${joinEs(ds.map((d) => DAY_ABBR[d]))} ${times.split(" y ").map(fmt).join(" y ")}`
    );
    return capitalize(parts.join(", "));
}

// ── Look ─────────────────────────────────────────────────────────────────

/** Space colors for initials, in the order the design uses them. */
const SPACE_COLORS = [
    { bg: "var(--c-bugambilia)", fg: "var(--c-on-bugambilia)" },
    { bg: "var(--c-mango)", fg: "#1b1750" },
    { bg: "var(--c-anil)", fg: "var(--c-on-anil)" },
    { bg: "var(--c-agave)", fg: "var(--c-on-agave)" },
    { bg: "var(--c-violeta)", fg: "#1b1750" },
];

const hash = (s: string) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
};

export const spaceColor = (key: string) => SPACE_COLORS[hash(key) % SPACE_COLORS.length];

export const initialOf = (name: string) => (name.trim()[0] ?? "?").toUpperCase();

interface ActivityLook {
    icon: Icon;
    bg: string;
    fg: string;
}

const TILE = {
    mango: { bg: "#ffb224", fg: "#1b1750" },
    anil: { bg: "#3f4bf5", fg: "#ffffff" },
    bugambilia: { bg: "#d81e62", fg: "#ffffff" },
    agave: { bg: "#0b7a62", fg: "#ffffff" },
    rosa: { bg: "#fbd3e3", fg: "#1b1750" },
    tinta: { bg: "#1b1750", fg: "#ffb224" },
    cielo: { bg: "#7fd0ee", fg: "#1b1750" },
};

const LOOKS: { re: RegExp; icon: Icon; tile: keyof typeof TILE }[] = [
    { re: /cine|pel[ií]cula|proyecci[oó]n|film/, icon: FilmSlateIcon, tile: "tinta" },
    { re: /guitarra|bater[ií]a|piano|ukulele|viol[ií]n/, icon: GuitarIcon, tile: "anil" },
    { re: /canto|coral|coro|karaoke/, icon: MicrophoneStageIcon, tile: "bugambilia" },
    { re: /m[uú]sica|concierto|banda|dj|jazz/, icon: MusicNotesIcon, tile: "anil" },
    { re: /teatro|esc[eé]nic|clown|impro/, icon: MaskHappyIcon, tile: "bugambilia" },
    { re: /foto/, icon: CameraIcon, tile: "tinta" },
    { re: /acuarela|pintura|pl[aá]stic|grabado|dibujo|cer[aá]mica|arte|ilustra/, icon: PaletteIcon, tile: "cielo" },
    { re: /ingl[eé]s|franc[eé]s|idioma|biling/, icon: TranslateIcon, tile: "agave" },
    { re: /conversatorio|charla|plática|conferencia/, icon: ChatsCircleIcon, tile: "agave" },
    { re: /libro|lectura|literatura|poes[ií]a|escritura/, icon: BooksIcon, tile: "mango" },
    { re: /senderismo|caminata|excursi[oó]n|campamento/, icon: MountainsIcon, tile: "agave" },
    { re: /capoeira|danza|baile|a[eé]re|barre|ballet|yoga/, icon: PersonSimpleTaiChiIcon, tile: "rosa" },
    { re: /ejercicio|funcional|entrenamiento|deporte/, icon: BarbellIcon, tile: "mango" },
    { re: /beb[eé]|estimulaci[oó]n/, icon: BabyIcon, tile: "cielo" },
    { re: /caf[eé]|cata|comida|cocina/, icon: CoffeeIcon, tile: "mango" },
];

/** Flat icon tile for an activity, picked from its title and tags. */
export function activityLook(post: PostData): ActivityLook {
    const text = `${post.title ?? ""} ${(post.tags ?? []).join(" ")}`.toLowerCase();
    const match = LOOKS.find((l) => l.re.test(text));
    const tile = TILE[match?.tile ?? "anil"];
    return { icon: match?.icon ?? SparkleIcon, ...tile };
}

/** Google Calendar "add event" link for a session (2 h long when timed). */
export function googleCalendarUrl(post: PostData, iso: string, time: string | null) {
    const pad = (n: number) => String(n).padStart(2, "0");
    const start = parseLocalDate(time ? `${iso}T${time}` : iso);
    const day = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const stamp = (d: Date) => `${day(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const dates = time
        ? `${stamp(start)}/${stamp(new Date(start.getTime() + 2 * 3600_000))}`
        : `${day(start)}/${day(new Date(start.getTime() + 86400_000))}`;
    const params = new URLSearchParams({
        action: "TEMPLATE",
        text: titleOf(post),
        dates,
        details: post.caption || "",
        location: post.location || "",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export const mapsSearchUrl = (query: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query}, Guanajuato`)}`;
