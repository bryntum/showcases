import { expect, test } from '@playwright/test';
import { agChartsLicenseNotice, agGridLicenseNotice, collectErrors } from './errors.js';

const
    url    = './repair-centre-planner/',
    plan   = page => page.locator('.rc-plan .b-scheduler'),
    job    = (page, id) => plan(page).locator(`.b-sch-event-wrap[data-event-id="${id}"] .b-sch-event`),
    kpi    = (page, id) => page.locator(`[data-kpi="${id}"] .rc-kpi-value`),
    row    = (page, id) => page.locator(`.rc-parts-grid .ag-row[row-id="${id}"]`),
    button = (page, name) => page.getByRole('button', { name, exact : true }),
    // These carry a tooltip, which is part of their accessible name
    resolve  = page => page.locator('.rc-primary'),
    expedite = page => page.locator('.rc-expedite'),
    // The colour a token has where an element is, as the page resolves it now
    tokenColor = (locator, token) => locator.evaluate((element, token) => {
        const probe = element.parentElement.appendChild(document.createElement('span'));

        probe.style.color = `var(${token})`;

        const { color } = getComputedStyle(probe);

        probe.remove();

        return color;
    }, token),
    // How many pixels of a canvas are drawn in the colour of a token
    inked    = async(canvas, token) => canvas.evaluate((canvas, color) => {
        const
            probe = Object.assign(document.createElement('canvas'), { width : 1, height : 1 }).getContext('2d'),
            { data, width, height } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);

        probe.fillStyle = color;
        probe.fillRect(0, 0, 1, 1);

        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        let count = 0;

        for (let i = 0; i < width * height * 4; i += 4) {
            if (data[i + 3] > 250 && Math.abs(data[i] - r) < 3 && Math.abs(data[i + 1] - g) < 3 &&
                Math.abs(data[i + 2] - b) < 3) {
                count++;
            }
        }

        return count;
    }, await tokenColor(canvas, token));

// Waits until the engine has placed the plan and the charts are drawn
async function open(page, firstJob = '4812-3') {
    await page.goto(url);
    await expect(page.locator('html[data-ready="true"]')).toBeAttached({ timeout : 30000 });
    await expect(job(page, firstJob)).toBeVisible();
}

test.use({ viewport : { width : 1440, height : 900 } });

let errors;

// Every test fails on a console or page error. AG Grid and AG Charts run without a licence key in the tests and log
// their licence notices, nothing else is tolerated
test.beforeEach(({ page }) => {
    errors = collectErrors(page, { ignore : [...agGridLicenseNotice, ...agChartsLicenseNotice] });
});

test.afterEach(() => {
    expect(errors).toEqual([]);
});

test.describe('Repair Centre Planner', () => {
    test('renders the plan, the parts and the stock of the shortest part', async({ page }) => {
        await open(page);
        await page.waitForLoadState('load');

        // The rows in view: the plan draws the bays on screen
        expect(await plan(page).locator('.b-sch-event').count()).toBeGreaterThan(20);
        await expect(job(page, '4812-3')).toHaveClass(/rc-job/);
        await expect(job(page, '4812-3').locator('.rc-status-short')).toBeVisible();
        await expect(kpi(page, 'availability')).toHaveText('92.9%');
        await expect(kpi(page, 'blocked')).toHaveText('3');
        await expect(kpi(page, 'late')).toHaveText('0');
        await expect(kpi(page, 'rush')).toHaveText('€1,850');
        await expect(page.locator('.rc-parts-grid .ag-row').first()).toBeVisible();
        await expect(page.locator('.rc-stock-chart canvas').first()).toBeVisible();
        await expect(page.locator('.rc-stock .rc-card-note')).toContainText('PK-22574');
    });

    test('a job picked in the plan narrows the grid to its parts', async({ page }) => {
        await open(page);
        await job(page, '4826-1').click();

        await expect(page.locator('.rc-chip')).toContainText('WO-4826');
        await expect(page.locator('.rc-parts-grid .ag-row:not(.ag-row-group)')).toHaveCount(3);
        await expect(row(page, '4826-1:PG-64410')).toContainText('Short by 1');
        await expect(page.locator('.rc-stock .rc-card-note')).toContainText('PG-64410');

        await page.locator('.rc-chip').click();
        await expect(page.locator('.rc-chip')).toBeHidden();
    });

    test('dragging a short job to after its parts arrive makes it ready to start', async({ page }) => {
        await open(page);

        const
            from = await job(page, '4826-1').boundingBox(),
            day  = from.width / 2,
            y    = from.y + from.height / 2;

        const
            strip = page.locator('.rc-strip-chart canvas').first();
        let short = -1, was;

        // The chart animates in: it is measured when two readings in a row are the same
        await expect.poll(async() => {
            was = short;
            short = await inked(strip, '--rc-short');
            return short > 0 && short === was;
        }, { intervals : [300] }).toBe(true);

        // Three days later, Thursday 21: the planetary gear set is in that morning
        await page.mouse.move(from.x + 30, y);
        await page.mouse.down();
        await page.mouse.move(from.x + 30 + day, y, { steps : 5 });
        await page.mouse.move(from.x + 30 + day * 3, y, { steps : 5 });
        // Still held: the jobs-per-day chart already counts the job on the day it is over, where it is not short
        await expect.poll(() => inked(strip, '--rc-short')).toBeLessThan(short);
        await page.mouse.up();

        await expect(job(page, '4826-1').locator('.rc-status-arriving')).toBeVisible();
        await expect(kpi(page, 'blocked')).toHaveText('2');
        await expect(kpi(page, 'late')).toHaveText('2');

        // A drag is a step of the undo queue too
        await page.locator('[data-ref="undo"]').click();
        await expect(kpi(page, 'blocked')).toHaveText('3');
        await expect(kpi(page, 'late')).toHaveText('0');
    });

    test('Resolve shortages moves the blocked jobs, at the cost of late days', async({ page }) => {
        await open(page);
        await resolve(page).click();

        await expect(kpi(page, 'blocked')).toHaveText('0');
        await expect(kpi(page, 'availability')).toHaveText('100.0%');
        await expect(kpi(page, 'late')).toHaveText('5');
        await expect(resolve(page)).toBeDisabled();
        await expect(plan(page).locator('.rc-status-short')).toHaveCount(0);
    });
});

test.describe('Repair Centre Planner, rules', () => {
    test('the jobs of each day are drawn under the plan, and follow it', async({ page }) => {
        await open(page);

        const
            chart = page.locator('.rc-strip-chart canvas').first(),
            short = () => inked(chart, '--rc-short');

        await expect(page.locator('.rc-strip-label')).toContainText('Jobs per day');
        // Jobs start short of a part on some days, and on none once the shortages are resolved
        expect(await inked(chart, '--rc-ready-mark')).toBeGreaterThan(100);
        expect(await short()).toBeGreaterThan(20);

        await resolve(page).click();
        await expect(kpi(page, 'blocked')).toHaveText('0');
        await expect.poll(short).toBe(0);
    });

    test('Expedite order brings the parts in, at the cost of rush freight', async({ page }) => {
        await open(page);
        await job(page, '4826-1').click();
        await expedite(page).click();

        await expect(kpi(page, 'rush')).toHaveText('€3,450');
        await expect(kpi(page, 'blocked')).toHaveText('2');
        await expect(row(page, '4826-1:PG-64410')).toContainText('Arriving in time');
        await expect(expedite(page)).toBeHidden();
    });

    test('a short job moves to the first date its parts are in from its menu', async({ page }) => {
        await open(page);
        await job(page, '4826-1').click({ button : 'right' });

        const item = page.getByRole('menuitem', { name : 'Move to first date parts are in' });

        await item.click();
        await expect(job(page, '4826-1').locator('.rc-status-arriving')).toBeVisible();
        await expect(kpi(page, 'blocked')).toHaveText('2');

        // A job with its parts has nothing to move to
        await job(page, '4809-1').click({ button : 'right' });
        await expect(item).toBeDisabled();
    });

    test('a part picked in the grid shows its stock and outlines the jobs that need it', async({ page }) => {
        await open(page);
        await row(page, '4812-3:TC-31190').click();

        await expect(page.locator('.rc-stock .rc-card-note')).toContainText('TC-31190');
        await expect(job(page, '4812-3')).toHaveClass(/rc-job-uses-part/);
        await expect(job(page, '4809-1')).not.toHaveClass(/rc-job-uses-part/);

        // A job picked after it takes the pick over: the row can be picked again
        await job(page, '4826-1').click();
        await expect(page.locator('.rc-stock .rc-card-note')).toContainText('PG-64410');
        await expect(page.locator('.rc-parts-grid .ag-row-selected')).toHaveCount(0);
    });

    test('a count typed in the grid is followed by the plan, the figures and Undo', async({ page }) => {
        const
            cell   = (id, column) => row(page, id).locator(`.ag-cell[col-id="${column}"]`),
            type   = async(target, text) => {
                await target.click();
                await page.keyboard.press('ControlOrMeta+a');
                await page.keyboard.type(text);
                await page.keyboard.press('Enter');
            },
            onHand = cell('4826-1:PG-64410', 'onHand');

        await open(page);
        await job(page, '4826-1').click();
        // The planetary gear set the final drive is short of is counted again: one more on the shelf
        await type(onHand, '1');

        await expect(onHand).toHaveText('1');
        await expect(row(page, '4826-1:PG-64410')).toContainText('Parts ready');
        await expect(job(page, '4826-1').locator('.rc-status-short')).toHaveCount(0);
        await expect(kpi(page, 'blocked')).toHaveText('2');

        // A job cannot need none of a part: the count stays
        await type(cell('4826-1:PG-64410', 'needed'), '0');
        await expect(cell('4826-1:PG-64410', 'needed')).toHaveText('1');

        await page.locator('[data-ref="undo"]').click();
        await expect(onHand).toHaveText('0');
        await expect(kpi(page, 'blocked')).toHaveText('3');
    });

    test('a dragged job stays in its bay', async({ page }) => {
        await open(page);

        const
            from = await job(page, '4826-1').boundingBox(),
            to   = await job(page, '4821-3').boundingBox();

        // Pulled down towards engine bay 2, and three days to the right
        await page.mouse.move(from.x + 30, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(from.x + 30 + from.width / 2, to.y + to.height / 2, { steps : 8 });
        await page.mouse.move(from.x + 30 + from.width * 1.5, to.y + to.height / 2, { steps : 8 });
        await page.mouse.up();

        // It moved in time, to Thursday 21 where its gear set is in, and not to the other bay
        await expect(kpi(page, 'blocked')).toHaveText('2');
        await expect(page.locator('.b-sch-event-wrap[data-event-id="4826-1"][data-resource-id="tb"]')).toBeVisible();
    });

});

test.describe('Repair Centre Planner, undo and layouts', () => {
    test('Undo takes back one change at a time, Reset all of them', async({ page }) => {
        const
            undo  = page.locator('[data-ref="undo"]'),
            reset = page.locator('[data-ref="reset"]');

        await open(page);
        await expect(undo).toBeDisabled();

        // An order brought forward, then the remaining shortage resolved: two steps
        await job(page, '4826-1').click();
        await expedite(page).click();
        await expect(kpi(page, 'rush')).toHaveText('€3,450');
        await resolve(page).click();
        await expect(kpi(page, 'blocked')).toHaveText('0');

        await undo.click();
        await expect(kpi(page, 'blocked')).toHaveText('2');
        await expect(kpi(page, 'rush')).toHaveText('€3,450');

        await undo.click();
        await expect(kpi(page, 'rush')).toHaveText('€1,850');
        await expect(kpi(page, 'blocked')).toHaveText('3');
        await expect(undo).toBeDisabled();

        await resolve(page).click();
        await expect(kpi(page, 'blocked')).toHaveText('0');
        await expedite(page).click();
        await expect(kpi(page, 'rush')).toHaveText('€3,450');

        await reset.click();
        await expect(kpi(page, 'availability')).toHaveText('92.9%');
        await expect(kpi(page, 'late')).toHaveText('0');
        await expect(kpi(page, 'rush')).toHaveText('€1,850');
        await expect(reset).toBeDisabled();
    });

    test('the sparklines and the chart follow the switch to dark mode', async({ page }) => {
        await open(page);

        const
            sparkline = page.locator('.rc-parts-grid .ag-row[row-id="4812-3:PK-22574"] .ag-cell[col-id="trend"] canvas'),
            chart     = page.locator('.rc-stock-chart canvas').first();

        // Each is drawn in the colour its token has in the mode shown: the same token, another colour
        expect(await inked(sparkline, '--rc-short')).toBeGreaterThan(10);
        expect(await inked(chart, '--rc-stock-mark')).toBeGreaterThan(100);

        const light = await tokenColor(chart, '--rc-stock-mark');

        await page.locator('.sc-scheme-toggle').click();
        await expect.poll(() => tokenColor(chart, '--rc-stock-mark')).not.toBe(light);
        await expect.poll(() => inked(sparkline, '--rc-short')).toBeGreaterThan(10);
        await expect.poll(() => inked(chart, '--rc-stock-mark')).toBeGreaterThan(100);
    });

    test('the parts group by part as well as by job', async({ page }) => {
        await open(page);
        // The grid opens on a job that is short of a part
        await expect(page.locator('.rc-parts-grid .ag-row-group').first()).toContainText('WO-4812');
        await button(page, 'Part').click();

        await expect(page.locator('.rc-parts-grid .ag-row-group').first()).toContainText('PK-22574 · Piston and liner kit');
    });

    test('a phone shows one card at a time', async({ page }) => {
        await page.setViewportSize({ width : 390, height : 844 });
        // The plan scrolls sideways on a phone: a job of its first days
        await open(page, '4809-1');

        await expect(page.locator('.rc-plan')).toBeVisible();
        await expect(page.locator('.rc-parts')).toBeHidden();

        await button(page, 'Parts').click();
        await expect(page.locator('.rc-parts-grid .ag-row').first()).toBeVisible();
        await expect(page.locator('.rc-plan')).toBeHidden();

        await button(page, 'Stock').click();
        await expect(page.locator('.rc-stock-chart canvas').first()).toBeVisible();
    });
});
