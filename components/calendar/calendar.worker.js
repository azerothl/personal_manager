import { readMonth } from "./calendar.mjs";

self.onmessage = async ({ data: { file, year, month } }) => {
    try {
        if (!file.size || file.size > 2 * 1024 * 1024) throw new Error("File size");
        const events = readMonth(await file.text(), year, month);
        self.postMessage({ events });
    } catch {
        // Do not surface or log a parser exception containing personal data.
        self.postMessage({ error: true });
    }
};
