# Tests

Playwright smoke tests, one spec per page. They run against the production build, served under `/showcases/` as on
GitHub Pages: the test run builds (`npm run build`) and serves it (`npm run preview`) on port 4173, see
[`playwright.config.js`](../playwright.config.js). A server already running on that port is reused locally, never on CI.

```shell
npx playwright install chromium   # once
npm test
```

| Spec | Checks |
|------|--------|
| `gallery.spec.js` | The gallery loads without errors, shows the EV Operations and Logistics Control Tower cards, their Live demo links open the showcases |
| `logistics-control-tower.spec.js` | The page loads without errors (AG Grid's licence notice aside, the tests run without its key), the grid and the dock schedule render, the clock ticks until paused, row and slot selection follow each other, the context menu unbooks, the utilization strip renders, door downtime renders and refuses slots, a slot pushed into downtime moves to after it, Simulate delay works, a row dragged onto a door books a slot while the clock holds, the grid follows light / dark, the views stack at 390px |
| `offshore-wind-dispatch.spec.js` | The page loads without errors, the six vessel rows render with their trips, weather no-go ranges, the window and the map, a trip's legs render as nested events and the dependency runs from the helicopter trip into the T-45 stop, a team dragged onto a trip shows the fit tooltip and a previewed leg and is booked on drop as a stop leg, the next forecast shows its notice, closes the window earlier and re-plans the legs, Undo puts the legs and the dependency back, a trip at sea cannot be dragged, at 390px the schedule and the map are tabs without horizontal scroll |
| `6g-programme-office.spec.js` | The page loads without errors (the AG licence notices aside), the plan renders its gates, bars and the charts in its time axis, the what-if moves the licence gate and shows the scenario's figures, the figures follow the gate while it is dragged, a gate's tooltip names what it holds up and what moving it costs, Undo restores the plan, a wave selected in the plan narrows the grid, Open site shows the site's plan and crew and another template changes it, the Sites view shows every column, the cards stack at 1024px and at 390px without horizontal scroll |
| `repair-centre-planner.spec.js` | The page loads, the plan, the parts and the stock chart render, a job picked narrows the grid to its parts, dragging a short job to after its parts arrive makes it ready, Resolve shortages and Expedite order change the figures, a job cannot be dragged to another shop, Undo and Reset take the changes back, the jobs-per-day strip follows the plan, dark mode recolours the canvases, and a phone shows one card at a time |
| `ev-operations.spec.js` | The page loads without errors, the Production line Scheduler renders bars, the view switch shows Service and Program (Gantt), Simulate moves the now pill, the light / dark choice survives a reload, no horizontal scroll at 390px |

Every page must at least load, render its main widget and log no console or page errors (`errors.js` collects them).
The only tolerated console errors are the lines of AG Grid's licence notice (`agGridLicenseNotice` in `errors.js`),
as the tests run AG Grid without a key, see `playwright.config.js`.
Use public, stable selectors (Bryntum `b-*` widget roots, AG Grid `ag-*` roots, `ev-*` / `lct-*` app classes, roles and aria-labels), web-first
assertions and `expect.poll`, no fixed waits and no pixel snapshots.

Run one spec with `npx playwright test tests/gallery.spec.js`, debug with `npx playwright test --ui`. CI runs the tests
on every pull request and uploads the report as the `playwright-report` artifact when they fail.
