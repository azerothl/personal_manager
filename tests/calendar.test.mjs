import test from "node:test";
import assert from "node:assert/strict";
import { readMonth } from "../components/calendar/calendar.mjs";

const event = (id, fields) => ["BEGIN:VEVENT", "UID:" + id, ...fields, "END:VEVENT"];
const calendar = (...events) =>
    ["BEGIN:VCALENDAR", "VERSION:2.0", ...events.flat(), "END:VCALENDAR"].join("\r\n");
const february = (...events) => readMonth(calendar(...events), 2024, 1);

test("leap day and exclusive all-day ends use local calendar dates", () => {
    const rows = february(
        event("before", ["DTSTART;VALUE=DATE:20240130", "DTEND;VALUE=DATE:20240201"]),
        event("leap", ["DTSTART;VALUE=DATE:20240229"]),
        event("after", ["DTSTART;VALUE=DATE:20240301"])
    );
    assert.deepEqual(rows, [{
        title: "Sans titre", allDay: true,
        start: +new Date(2024, 1, 29), end: +new Date(2024, 2, 1)
    }]);
});

test("UTC and multi-day events are filtered by overlap, not by start month", () => {
    const rows = february(event("cross", [
        "DTSTART:20240131T100000Z", "DTEND:20240201T150000Z", "SUMMARY:Rencontre",
        "DESCRIPTION:Remote text", "ATTENDEE:mailto:test@example.invalid", "URL:https://example.invalid/"
    ]));
    assert.deepEqual(rows, [{
        title: "Rencontre", allDay: false,
        start: Date.UTC(2024, 0, 31, 10), end: Date.UTC(2024, 1, 1, 15)
    }]);
});

test("recurrence exclusions, cancellations and replacements stay scoped to the series", () => {
    const series = ["DTSTART:20240203T130000", "RRULE:FREQ=DAILY;COUNT=4", "EXDATE:20240204T130000"];
    const rows = february(
        event("a", [...series, "SUMMARY:A"]),
        event("b", [...series, "SUMMARY:B"]),
        event("a", ["RECURRENCE-ID:20240205T130000", "STATUS:CANCELLED"]),
        event("a", ["RECURRENCE-ID:20240206T130000", "DTSTART:20240207T140000", "SUMMARY:Report"]),
        event("c", ["DTSTART:20240215T180000", "STATUS:CANCELLED"])
    );
    assert.deepEqual(rows.map(row => [new Date(row.start).getDate(), row.title]),
        [[3, "A"], [3, "B"], [5, "B"], [6, "B"], [7, "Report"]]);
});

test("cancellation status is case-insensitive without changing titles or series IDs", () => {
    const daily = ["DTSTART:20240210T100000", "RRULE:FREQ=DAILY;COUNT=2"];
    const rows = february(
        event("single", ["DTSTART:20240205T110000", "STATUS:cancelled"]),
        event("team", [...daily, "STATUS:Cancelled"]),
        event("team", ["RECURRENCE-ID:20240211T100000", "DTSTART:20240212T140000"]),
        event("Team", [...daily, "STATUS:confirmed", "SUMMARY:Équipe b"]),
        event("Team", ["RECURRENCE-ID:20240211T100000", "STATUS:cAnCeLlEd"])
    );
    assert.deepEqual(rows.map(row => [row.start, row.title]), [[+new Date(2024, 1, 10, 10), "Équipe b"]]);
});

test("a replacement moved from a future month appears exactly once", () => {
    const rows = february(
        event("future", ["DTSTART:20240302T100000", "RRULE:FREQ=MONTHLY;COUNT=2"]),
        event("future", ["RECURRENCE-ID:20240302T100000", "DTSTART:20240220T090000", "SUMMARY:Avancé"])
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].title, "Avancé");
});

test("no silent fallback for unrecognized zones or ambiguous files", () => {
    assert.throws(() => february(event("z", ["DTSTART;TZID=Unknown/Area:20240205T160000"])));
    assert.throws(() => february(event("x", ["DTSTART:20240205T160000", "DTEND:20240205T100000"])));
    assert.throws(() => readMonth("not a calendar", 2024, 1));
    assert.throws(() => february(["METHOD:CANCEL"]));
    const repeated = event("dup", ["DTSTART:20240205T160000"]);
    assert.throws(() => february(repeated, repeated));
});

test("expansion across a visible month is bounded", () => {
    assert.throws(() => february(event("dense", [
        "DTSTART:20240201T000000", "RRULE:FREQ=MINUTELY;COUNT=2100"
    ])), /Too many occurrences/);
});
