// Optional: start a production build on 127.0.0.1:3000 and run with Playwright.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        const page = await browser.newPage({ viewport: { width: 375, height: 812 }, timezoneId: "Europe/Paris" });
        page.setDefaultTimeout(7500);
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        await page.route("**/*", route => {
            const req = route.request();
            if (new URL(req.url()).origin !== "http://127.0.0.1:3000" || req.method() !== "GET") {
                errors.push("unexpected request");
                return route.abort();
            }
            return route.continue();
        });
        await page.clock.install();
        await page.addInitScript(() => {
            window.readCount = 0;
            window.showOpenFilePicker = async () => [{
                async getFile() {
                    window.readCount++;
                    const file = new File([window.snapshot], "local.ics", { type: "text/calendar" });
                    if (window.holdRead) {
                        window.holdRead = false;
                        await new Promise(resolve => { window.releaseRead = resolve; });
                    }
                    return file;
                }
            }];
        });
        await page.goto("http://127.0.0.1:3000/calendar");
        const month = page.getByLabel("Mois et année");
        await month.fill("2024-02");
        const day = value => page.locator('time[datetime="' + value + '"]');
        assert.equal(await page.locator("time").count(), 29);
        assert.equal(await day("2024-02-01").evaluate(el => el.parentElement.style.gridColumnStart), "4");
        const ics = title => [
            "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "UID:1",
            "DTSTART:20240228T233000Z", "SUMMARY:" + title, "END:VEVENT", "END:VCALENDAR"
        ].join("\r\n");
        const upload = contents => page.locator('input[type="file"]').setInputFiles({
            name: "test.ics", mimeType: "text/calendar", buffer: Buffer.from(contents)
        });
        const clear = page.getByRole("button", { name: "Arrêter et effacer" });
        await upload(ics("<b>Visite</b>"));
        await day("2024-02-29").click();
        await page.getByText("00:30 · <b>Visite</b>").waitFor();
        assert.equal(await page.locator("li b").count(), 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.getByRole("button", { name: "Mois suivant" }).click();
        assert.equal(await month.inputValue(), "2024-03");
        await page.getByText("Événements ce mois-ci : 0").waitFor();
        await month.fill("2023-02");
        assert.equal(await page.locator("time").count(), 28);
        await month.fill("2024-12");
        await page.getByRole("button", { name: "Mois suivant" }).click();
        assert.equal(await month.inputValue(), "2025-01");
        await upload("not a calendar");
        await page.getByText(/Lecture impossible/).waitFor();
        await clear.click();
        await month.fill("2024-02");
        await day("2024-02-29").click();
        await page.evaluate(value => window.snapshot = value, ics("Version 1"));
        const follow = page.getByRole("button", { name: "Suivre un fichier .ics" });
        await follow.click();
        await page.getByText(/Version 1/).waitFor();
        await page.evaluate(value => {
            window.snapshot = value;
            document.dispatchEvent(new Event("visibilitychange"));
        }, ics("Version 2"));
        await page.getByText(/Version 2/).waitFor();
        assert.equal(await page.getByText(/Version 1/).count(), 0);
        await page.evaluate(value => {
            window.snapshot = value;
            document.dispatchEvent(new Event("visibilitychange"));
        }, ics("Version 2").replace("END:VEVENT", "STATUS:Cancelled\r\nEND:VEVENT"));
        await page.getByText("Événements ce mois-ci : 0").waitFor();
        assert.equal(await page.locator("li").count(), 0);
        await clear.click();
        await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
        await page.locator("li").waitFor({ state: "detached" });
        assert.equal(await page.evaluate(() => window.readCount), 3);
        assert.equal(await page.locator("li").count(), 0);
        // A stalled handle must not block later reads or start a stale worker.
        await page.evaluate(value => {
            window.workersStarted = 0;
            window.Worker = class extends window.Worker {
                constructor(...args) { super(...args); window.workersStarted++; }
            };
            window.snapshot = value;
            window.holdRead = true;
        }, ics("Version expirée"));
        await follow.click();
        await page.waitForFunction(() => !!window.releaseRead);
        await page.clock.fastForward(5001);
        await page.getByText(/Lecture impossible/).waitFor();
        await page.evaluate(value => {
            window.snapshot = value;
            document.dispatchEvent(new Event("visibilitychange"));
        }, ics("Version à jour"));
        await page.getByText(/Version à jour/).waitFor();
        await page.evaluate(() => window.releaseRead());
        assert.equal(await page.evaluate(() => window.workersStarted), 1);
        assert.equal(await page.getByText(/Version à jour/).count(), 1);

        // A client-side navigation unmounts the calendar without destroying the page.
        await page.evaluate(() => {
            window.releaseRead = null;
            window.holdRead = true;
            document.dispatchEvent(new Event("visibilitychange"));
        });
        await page.waitForFunction(() => !!window.releaseRead);
        await page.evaluate(() => window.next.router.push("/"));
        await page.getByRole("heading", { name: "Mon calendrier" }).waitFor({ state: "detached" });
        await page.evaluate(() => window.releaseRead());
        await page.clock.fastForward(60001);
        assert.equal(await page.evaluate(() => window.workersStarted), 1);
        assert.equal(await page.evaluate(() => window.readCount), 6);
        assert.deepEqual(errors, []);
        console.log("Calendar navigation, UTC, import, simulated file refresh, timeout recovery, unmount, clear and mobile layout passed.");
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
