import { expect, test } from '@playwright/test';
import { agChartsLicenseNotice, agGridLicenseNotice, collectErrors } from './errors.js';

const
    url       = './6g-programme-office/',
    // The site the page opens on, and another in the same group
    firstSite = 'SE-STO-0142',
    otherSite = 'SE-STO-0144',
    gantt     = page => page.locator('.b-programme-gantt'),
    portfolio = page => page.locator('.po-programme .po-portfolio'),
    kpi       = (page, id) => page.locator(`.po-top [data-kpi="${id}"] .po-kpi-value`),
    button    = (page, name) => page.getByRole('button', { name, exact : true });

// Waits until the engine has placed the plan and the charts are drawn
async function open(page) {
    await page.goto(url);
    await expect(page.locator('html[data-ready="true"]')).toBeAttached({ timeout : 30000 });
    await expect(gantt(page).locator('.b-gantt-task').first()).toBeVisible();
}

async function openWhatIf(page) {
    await page.getByRole('button', { name : /What if the licence award slips/ }).click();
    await expect(page.locator('.po-scenario-bar')).toBeVisible();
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

test.describe('6G Programme Office', () => {
    test('loads without console or page errors', async({ page }) => {
        await open(page);
        await page.waitForLoadState('load');
    });

    test('renders the plan, the charts in its time axis and the side column', async({ page }) => {
        await open(page);

        await expect(gantt(page)).toHaveClass(/\bb-gantt\b/);
        await expect(gantt(page).locator('.b-milestone')).toHaveCount(6);
        await expect(gantt(page).locator('.po-strip-chart-coverage canvas')).toBeVisible();
        await expect(gantt(page).locator('.po-strip-chart-capex canvas')).toBeVisible();
        await expect(kpi(page, 'fifty')).toHaveText('Sep 2031');
        await expect(page.locator('.po-readiness-card canvas').first()).toBeVisible();
        await expect(portfolio(page).locator('.po-card-count')).toHaveText('4,012 sites');
        await expect(portfolio(page).locator(`.ag-row[row-id="${firstSite}"]`).first()).toHaveClass(/ag-row-selected/);
    });

    test('the what-if moves the licence gate, Undo restores the plan', async({ page }) => {
        await open(page);
        await openWhatIf(page);

        const bar = page.locator('.po-scenario-bar');

        await expect(bar).toContainText('Scenario, not the plan of record');
        await expect(bar).toContainText('Dec 2030');
        await expect(gantt(page)).toHaveClass(/\bpo-scenario\b/);
        await expect(gantt(page).locator('.po-moved').first()).toBeAttached();

        await button(page, 'Undo').click();
        await expect(bar).toBeHidden();
        await expect(kpi(page, 'fifty')).toHaveText('Sep 2031');
        await expect(gantt(page).locator('.po-moved')).toHaveCount(0);
    });

    test('the scenario\'s figures follow the licence gate while it is dragged', async({ page }) => {
        await open(page);

        const
            bar  = page.locator('.po-scenario-bar'),
            box  = await gantt(page).locator('.b-gantt-task-wrap[data-task-id="g2"] .b-gantt-task').boundingBox(),
            x    = box.x + box.width / 2,
            y    = box.y + box.height / 2;

        await page.mouse.move(x, y);
        await page.mouse.down();
        for (let moved = 4; moved <= 80; moved += 4) {
            await page.mouse.move(x + moved, y);
        }

        // Not dropped yet: the bar is open with the scenario's cost, the grid shows the slips
        await expect(bar).toContainText('Upper 6 GHz licence award moved');
        await expect(bar.locator('[data-kpi="launch"] .po-kpi-delta')).toHaveText(/^\+\d+ d$/);
        await expect(portfolio(page).locator('.po-late-chip').first()).toHaveText(/^\+\d+ d$/);

        // Given up: the plan of record is back
        await page.keyboard.press('Escape');
        await expect(bar).toBeHidden();
        await expect(kpi(page, 'fifty')).toHaveText('Sep 2031');
        await expect(portfolio(page).locator('.po-card-count')).toHaveText('4,012 sites');
        await expect(gantt(page).locator('.po-moved')).toHaveCount(0);

        // A second drag, given up at once and started again, is followed as the first was, and dropped
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 20, y);
        await page.keyboard.press('Escape');
        await page.mouse.up();
        // The Gantt takes no new drag until the gate is back in its place
        await expect(bar).toBeHidden();
        await expect(gantt(page).locator('.b-dragging')).toHaveCount(0);
        await page.mouse.move(x, y);
        await page.mouse.down();
        for (let moved = 4; moved <= 80; moved += 4) {
            await page.mouse.move(x + moved, y);
        }
        await expect(bar.locator('[data-kpi="launch"] .po-kpi-delta')).toHaveText(/^\+\d+ d$/);
        await expect(portfolio(page).locator('.po-late-chip').first()).toHaveText(/^\+\d+ d$/);

        // How much of the plan moves is said before the drop as it is after it
        const
            note   = page.locator('.po-plan .po-late-note'),
            before = await note.textContent();

        expect(before).toMatch(/^\d+ of \d+ tasks move/);
        await page.mouse.up();
        // The 50% milestone is in its new place: the plan has settled
        await expect(gantt(page).locator('.b-gantt-task-wrap[data-task-id="g6"].po-moved')).toBeAttached();
        await expect(note).toHaveText(before);

        // Dropped: the scenario stays, the grid shows the sites of the waves that slip
        await expect(bar).toContainText('Upper 6 GHz licence award moved');
        await expect(gantt(page).locator('.po-moved').first()).toBeAttached();
        await expect(portfolio(page).locator('.po-card-count')).toBeHidden();
    });

    test('a gate\'s tooltip says what it holds up, and in a scenario what moving it costs', async({ page }) => {
        const
            gate = gantt(page).locator('.b-gantt-task-wrap[data-task-id="g2"] .b-gantt-task'),
            tip  = page.locator('.po-task-tip');

        await open(page);
        await gate.hover();
        await expect(tip.locator('.po-tip-chain')).toHaveText('ClearanceTrialsWave 1Launch');
        await expect(tip).toContainText('On the critical path with no slack');
        await expect(tip).toContainText('Drag to test a slip');

        await page.mouse.move(0, 0);
        await openWhatIf(page);
        await gate.hover();
        await expect(tip.locator('.po-tip-slip')).toContainText('days');
        await expect(tip.locator('.po-tip-effects')).toContainText('Programme capex');
    });

    test('a wave selected in the plan narrows the grid', async({ page }) => {
        await open(page);
        await gantt(page).locator('.b-grid-row', { hasText : 'Wave 4 · North' }).first().click();

        await expect(portfolio(page).locator('.po-card-count')).toHaveText(/^542 of 4,012$/);
    });

    test('Open site shows the site, its plan and its crew', async({ page }) => {
        await open(page);
        await portfolio(page).locator(`.ag-row[row-id="${otherSite}"]`).first().click();
        await button(page, 'Open site').click();

        const site = page.locator('.po-site-view');

        await expect(site.locator('.po-site-card .po-site-id')).toHaveText(otherSite);
        await expect(site.locator('.b-site-gantt .b-gantt-task').first()).toBeVisible();
        await expect(site.locator('.b-site-gantt .b-grid-row', { hasText : 'Licence award gate' }).first()).toBeVisible();
        await expect(site.locator('.po-crew-card .b-list-item').first()).toBeVisible();

        // Another template makes another plan
        await page.getByRole('button', { name : 'Change template' }).click();
        await page.getByRole('menuitem', { name : 'New radio' }).click();
        await expect(site.locator('.b-site-gantt .b-grid-row', { hasText : 'Structural analysis' }).first()).toBeVisible();

        await button(page, 'Next site').click();
        await expect(site.locator('.po-site-card .po-site-id')).not.toHaveText(otherSite);
    });

    test('the Sites view shows every column', async({ page }) => {
        await open(page);
        await button(page, 'Sites').click();

        const grid = page.locator('.po-sites .ag-root');

        await expect(grid.locator('.ag-header-cell', { hasText : 'Upgrade path' })).toBeVisible();
        await expect(grid.locator('.ag-header-cell', { hasText : 'Crew' })).toBeVisible();
        await expect(grid.locator('.ag-row').first()).toBeVisible();
    });

    for (const [name, width, height] of [['tablet', 1024, 1366], ['phone', 390, 844]]) {
        test(`the cards stack on a ${name} without horizontal scroll`, async({ page }) => {
            await page.setViewportSize({ width, height });
            await open(page);

            await expect(page.locator('.po-app')).toHaveClass(new RegExp(`\\bpo-${name}\\b`));
            await expect(gantt(page).locator('.b-grid-row', { hasText : 'Wave 4' }).first()).toBeAttached();
            await expect.poll(() => page.evaluate(() =>
                document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

            const [plan, grid] = await Promise.all([
                page.locator('.po-plan').boundingBox(), portfolio(page).boundingBox()
            ]);

            // The grid is under the plan, not beside it
            expect(grid.y).toBeGreaterThan(plan.y + plan.height - 1);
        });
    }
});
