// Optional browser regression. With Playwright and its Chromium available in
// the test environment, run npm run build, start the app on 127.0.0.1:3000,
// then run node tests/cv-preview.cjs. No files are saved or uploaded.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        const page=await browser.newPage({viewport:{width:1250,height:940}});
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        await page.route('**/*', route => {
           const url=new URL(route.request().url());
           if (url.origin!=='http://127.0.0.1:3000') return route.abort();
           if (url.pathname==='/_next/image') return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle fill="#345" cx="50" cy="50" r="44"/></svg>'});
           return route.continue();
        });
        page.setDefaultTimeout(6000);
        const res=await page.goto('http://127.0.0.1:3000/createCV',{timeout:60000,waitUntil:'networkidle'});
        assert.equal(res.status(),200,(await page.locator('body').innerText()).slice(0,1000));
        await page.getByText('Entete').locator('button').click();
        assert.equal(await page.getByRole('button',{name:'Générer le CV'}).isDisabled(), true);
        const fields=page.locator('input:not([type])');
        await fields.nth(0).fill('Miro');
        await fields.nth(1).fill('Élise');
        await fields.nth(2).fill('Architecte logiciel');
        await page.getByRole('button',{name:'Ajouter',exact:true}).click();
        for (const [heading, value] of [['Langues','Français'], ['Compétences','TypeScript']]) {
            await page.getByRole('heading',{name:new RegExp(heading)}).locator('button').click();
            await page.locator('input:not([type])').fill(value);
            await page.locator('input[type=range]').press('End');
            await page.getByRole('button',{name:'Ajouter',exact:true}).click();
        }
        await page.getByRole('button',{name:'Générer le CV'}).click();
        const select=page.getByRole('combobox',{name:'Modèle'});
        const preview=page.locator('.cv');
        const text=await preview.innerText();
        for (const field of ['Élise Miro','Architecte logiciel','Français','TypeScript']) assert.ok(text.includes(field),text);
        assert.equal(await select.inputValue(),'classic');
        assert.equal(await preview.evaluate(e=>getComputedStyle(e).display),'grid');
        await select.focus(); await select.press('ArrowDown'); await select.press('Enter');
        assert.equal(await select.inputValue(),'linear');
        assert.equal(await preview.evaluate(e=>getComputedStyle(e).display),'block');
        assert.equal(await preview.innerText(),text);
        await page.getByRole('button',{name:'Modifier le CV'}).click();
        await page.getByRole('button',{name:'Générer le CV'}).click();
        assert.equal(await select.inputValue(),'linear');
        assert.equal(await preview.innerText(),text);
        await page.setViewportSize({width:375,height:790});
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
        assert.ok(overflow<=0, 'Mobile overflow '+overflow);
        await page.emulateMedia({media:'print'});
        assert.equal(await page.locator('select').isVisible(),false);
        assert.equal(await page.locator('button').count(),2);
        for (const button of await page.locator('button').all()) assert.equal(await button.isVisible(),false);
        for(const [template,expected] of [['linear','block'],['classic','grid']]){
          await page.emulateMedia({media:'screen'});
          await select.selectOption(template);
          await page.emulateMedia({media:'print'});
          assert.equal(await preview.evaluate(e=>getComputedStyle(e).display),expected);
          const pdf = await page.pdf({format:'A4',printBackground:true});
          assert.ok(pdf.length > 1000);
        }
        assert.deepEqual(errors,[]);
        console.log('PASS: generate; data; two templates; keyboard; edit and regenerate; mobile; print both templates; no JS exceptions');
    } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
