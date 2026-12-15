import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const profile = '.documentalist/import.json';
const reference = 'docs/documentalist/reference';

test('Documentalist has a matching import profile and French reference page when present', (t) => {
    // Older branches do not include the documentation yet. A partial layout is invalid.
    if (!existsSync(profile) && !existsSync('docs/documentalist')) {
        return t.skip('No Documentalist content on this branch');
    }
    const config = JSON.parse(readFileSync(profile, 'utf8'));
    assert.equal(config.repository, 'azerothl/personal_manager');
    assert.equal(config.branch, 'master');
    assert.equal(config.locale, 'fr');
    assert.equal(config.format, 'auto');
    assert.equal(config.path, reference);
    const page = readFileSync(`${reference}/README.md`, 'utf8').replace(/\r\n/g, '\n');
    assert.match(page, /^---\ntitle: .+\ndescription: .+\n---\n/);
    assert.match(page, /^# Personal Manager$/m);
});
