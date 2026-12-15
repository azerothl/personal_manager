import ICAL from "ical.js";

const stamp = date => date.toJSDate().getTime();

// A local snapshot, not an invitation processor: no links, alarms, participants
// or attachment contents ever leave the parser.
export function readMonth(source, year, month) {
    const start = new Date(year, month, 1).getTime();
    const end = new Date(year, month + 1, 1).getTime();
    const calendar = new ICAL.Component(ICAL.parse(source.replace(/^\uFEFF/, "").trim()));
    if (calendar.name !== "vcalendar" || calendar.getFirstPropertyValue("version") !== "2.0") {
        throw new Error("Unrecognized calendar");
    }
    const method = calendar.getFirstPropertyValue("method");
    if (method && String(method).toUpperCase() !== "PUBLISH") throw new Error("Not a calendar snapshot");
    const items = calendar.getAllSubcomponents("vevent");
    if (items.length > 3000) throw new Error("Too many events");
    const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const series = new Map();
    for (const component of items) {
        const event = new ICAL.Event(component, { exceptions: [] });
        if (!event.uid || event.modifiesFuture()) throw new Error("Missing UID or unsupported range");
        // ical.js treats unresolved TZIDs as floating. Never silently shift appointments.
        for (const prop of component.getAllProperties()) {
            const zone = prop.getParameter("tzid");
            if (zone && zone !== localZone && !calendar.getTimeZoneByID(zone)) {
                throw new Error("Missing timezone definition");
            }
        }
        if (!series.has(event.uid)) series.set(event.uid, new Map());
        const records = series.get(event.uid);
        const key = event.recurrenceId ? stamp(event.recurrenceId) : "master";
        if (records.has(key)) throw new Error("Ambiguous duplicate event");
        records.set(key, event);
    }

    const events = [];
    let remaining = 50000;
    function append(event, from, until) {
        const first = stamp(from);
        const last = stamp(until);
        if (!Number.isFinite(first) || !Number.isFinite(last) || last < first) {
            throw new Error("Invalid event dates");
        }
        const exclusive = Math.max(first + 1, last);
        if (first < end && exclusive > start) {
            if (events.length >= 2000) throw new Error("Too many occurrences");
            events.push({
                title: event.summary?.trim().slice(0, 256) || "Sans titre",
                start: first,
                end: exclusive,
                allDay: from.isDate,
            });
        }
    }

    // RFC 5545 §3.1: status values are case-insensitive, unlike UIDs and titles.
    const cancelled = event => event?.component.getFirstPropertyValue("status")?.toUpperCase() === "CANCELLED";
    for (const records of series.values()) {
        if (cancelled(records.get("master"))) continue;
        for (const [key, event] of records) {
            if (cancelled(event)) continue;
            // Expand masters only. Read overrides independently so even moves
            // from outside the visible month land on their new dates.
            if (key !== "master" || !event.isRecurring()) {
                append(event, event.startDate, event.endDate);
                continue;
            }
            const iterator = event.iterator();
            let date;
            while ((date = iterator.next())) {
                if (--remaining < 0) throw new Error("Recurrence limit");
                if (stamp(date) >= end) break;
                if (records.has(stamp(date))) continue;
                const occurrence = event.getOccurrenceDetails(date);
                append(event, occurrence.startDate, occurrence.endDate);
            }
        }
    }
    return events.sort((a, b) => a.start - b.start);
}
