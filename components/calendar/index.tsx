import { useEffect, useRef, useState } from "react";
import styles from "./calendar.module.scss";

type Entry = { title: string; start: number; end: number; allDay: boolean };
type LocalHandle = { getFile(): Promise<File> };
type Picker = { showOpenFilePicker?(options: object): Promise<LocalHandle[]> };

const formatDay = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full" });
const formatTime = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });
const pad = (n: number) => String(n).padStart(2, "0");
const monthId = (date: Date) => date.getFullYear() + "-" + pad(date.getMonth() + 1);

function useMonth(source: File | LocalHandle | null, year: number, month: number) {
    const [result, setResult] = useState<{
        source: File | LocalHandle; year: number; month: number; events: Entry[]; status: string;
    } | null>(null);
    useEffect(() => {
        setResult(null);
        if (!source) return;
        const following = "getFile" in source;
        let active = true;
        let cancelRead: (() => void) | undefined;
        async function refresh() {
            if (!active || cancelRead || (following && document.hidden)) return;
            let worker: Worker | undefined;
            // getFile cannot be aborted. Only this read may finish or release its slot.
            function stop() {
                window.clearTimeout(timeout);
                worker?.terminate();
                cancelRead = undefined;
            }
            function fail() {
                if (cancelRead !== stop) return;
                stop();
                setResult({
                    source, year, month, events: [],
                    status: "Lecture impossible. Vérifiez le fichier, les fuseaux, les répétitions ou l’autorisation de lecture."
                });
            }
            cancelRead = stop;
            const timeout = window.setTimeout(fail, 5000);
            try {
                const file = following ? await source.getFile() : source;
                if (cancelRead !== stop) return;
                worker = new Worker(new URL("./calendar.worker.js", import.meta.url));
                worker.onmessage = ({ data }) => {
                    if (cancelRead !== stop) return;
                    if (data.error) return fail();
                    stop();
                    setResult({
                        source, year, month, events: data.events,
                        status: "Événements ce mois-ci : " + data.events.length
                    });
                };
                worker.onerror = fail;
                worker.postMessage({ file, year, month });
            } catch {
                fail();
            }
        }
        refresh();
        const timer = following ? window.setInterval(refresh, 60000) : undefined;
        if (following) document.addEventListener("visibilitychange", refresh);
        return () => {
            active = false;
            cancelRead?.();
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, [source, year, month]);
    // Never paint a previous file’s titles, even before effect cleanup.
    if (result && result.source === source && result.year === year && result.month === month) return result;
    return { events: [] as Entry[], status: source ? "Lecture locale…" : "" };
}

export default function Calendar() {
    const [date, setDate] = useState<Date | null>(null);
    const [source, setSource] = useState<File | LocalHandle | null>(null);
    const [notice, setNotice] = useState("");
    const [canFollow, setCanFollow] = useState(false);
    const selection = useRef(0);
    useEffect(() => {
        setDate(new Date());
        setCanFollow(typeof (window as Picker).showOpenFilePicker === "function");
    }, []);
    const year = date?.getFullYear() ?? 2000;
    const month = date?.getMonth() ?? 0;
    const { events, status } = useMonth(source, year, month);
    if (!date) return <p>Préparation du calendrier…</p>;

    const first = new Date(year, month, 1);
    const length = new Date(year, month + 1, 0).getDate();
    const shift = (step: number) => setDate(new Date(year, month + step, 1));
    const days = Array.from({ length }, (_, i) => {
        const day = new Date(year, month, i + 1);
        const next = new Date(year, month, i + 2);
        return { day, entries: events.filter(e => e.start < +next && e.end > +day) };
    });
    const selected = days[date.getDate() - 1];
    const following = source && "getFile" in source;

    function choose(file: File | LocalHandle | null) {
        selection.current++;
        setNotice("");
        setSource(file);
    }
    async function follow() {
        const request = ++selection.current;
        try {
            const [file] = await (window as Picker).showOpenFilePicker({
                multiple: false, types: [{ description: "iCalendar", accept: { "text/calendar": [".ics"] } }]
            });
            if (file && request === selection.current) choose(file);
        } catch (error) {
            if (request === selection.current && error.name !== "AbortError") {
                setNotice("Suivi indisponible. Vous pouvez importer une copie du fichier.");
            }
        }
    }

    return <section className={styles.main} aria-label="Calendrier">
        <h1>Mon calendrier</h1>
        <div className={styles.source}>
            <label>Importer une copie (.ics)
                <input type="file" accept=".ics,text/calendar" onChange={event => {
                    const file = event.target.files?.[0];
                    if (file) choose(file);
                    event.target.value = "";
                }} />
            </label>
            {canFollow && <button type="button" onClick={follow}>Suivre un fichier .ics</button>}
            {source && <button type="button" onClick={() => choose(null)}>Arrêter et effacer</button>}
        </div>
        <p>Lecture locale uniquement, 2 Mo maximum. Aucun envoi ni sauvegarde.</p>
        {following && <p>Suivi actif : relecture chaque minute lorsque cet onglet est visible.</p>}
        <p role="status">{notice || status}</p>
        <div className={styles.controls}>
            <button type="button" aria-label="Mois précédent" disabled={year === 1000 && month === 0} onClick={() => shift(-1)}>‹</button>
            <input aria-label="Mois et année" type="month" min="1000-01" max="9999-12" value={monthId(date)} onChange={event => {
                const value = event.target.value;
                if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)) {
                    setDate(new Date(Number(value.slice(0, 4)), Number(value.slice(5)) - 1, 1));
                }
            }} />
            <button type="button" aria-label="Mois suivant" disabled={year === 9999 && month === 11} onClick={() => shift(1)}>›</button>
            <button type="button" onClick={() => setDate(new Date())}>Aujourd’hui</button>
        </div>
        <div className={styles.grid}>
            {["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"].map(label => <span key={label}>{label}</span>)}
            {days.map(({ day, entries }, i) => <button key={i} type="button"
                style={i === 0 ? { gridColumnStart: (first.getDay() + 6) % 7 + 1 } : undefined}
                aria-label={formatDay.format(day) + ", événements : " + entries.length}
                aria-pressed={day.getDate() === date.getDate()}
                onClick={() => setDate(day)}>
                <time dateTime={monthId(day) + "-" + pad(day.getDate())}>{i + 1}</time>
                {entries.length > 0 && <strong>{entries.length}</strong>}
            </button>)}
        </div>
        <h2>{formatDay.format(selected.day)}</h2>
        {!selected.entries.length && <p>Aucun événement affiché.</p>}
        {selected.entries.length > 0 && <ul>
            {selected.entries.map((entry, i) => <li key={i}>
                <strong>{entry.allDay ? "Journée entière" : entry.start < +selected.day ? "En cours" : formatTime.format(entry.start)}</strong>
                {" · "}{entry.title}
            </li>)}
        </ul>}
    </section>;
}
