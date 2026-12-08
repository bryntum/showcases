# 6G Programme Office

The rollout office of Nordvik, a fictional Nordic mobile operator, planning the 6G upgrade of its 4,012 sites in
Sweden, Norway, Finland and Denmark. The plan has three parts: gates the operator does not control (the 3GPP
Release 21 freeze, the upper 6 GHz licence award, the first commercial devices), the workstreams that lead up to the
rollout, and four rollout waves from the capitals to the north. Wave 4 may only build while the ground is not frozen.
The question the screen answers is when half the population is covered, and what moves that date. The plan is
Bryntum Gantt, whose scheduling engine places every task; the coverage curve and the capex per quarter are AG Charts
in the Gantt's own time axis; the regions are an AG Charts map and the sites an AG Grid.

Everything is invented demo data. The Release 21 dates follow 3GPP's published timeline, every other date is assumed.

To run it locally, see the [getting started guide](../CONTRIBUTING.md).

## Try it in 60 seconds

1. **Read the answer.** The top strip says 50% coverage in September 2031. The curve under the dates crosses its 50%
   line there, and a line runs from the crossing down through the plan
2. **Drag the licence gate**, the red diamond of *Upper 6 GHz licence award*, to the right. Or press **What if the
   licence award slips?** to move it six months. While you drag, the figures, the charts, the map and the grid
   follow the gate month by month. The engine re-schedules what depends on it; the top strip turns into
   the scenario's figures: the launch and the 50% date with their slip, the programme's capex and how much of it
   moves into later years. What moved names its slip, the curve shades the coverage lost
3. **See why the north slips a season.** Wave 4 lands in the ground frost, hatched on its row, and waits for May. The
   map hatches its regions, the grid shows each site's slip
4. **Undo** takes every task back in one step
5. **Select a wave** in the plan: the map outlines its regions, the grid narrows to its sites. A country in the map's
   key narrows the grid too
6. **Open a site.** Select a row and press **Open site**: its plan is a second Gantt made from the template of its
   upgrade path, with the licence award as a gate it waits for, and its crew. **Change template** makes another plan

## What it demonstrates

* **A plan the engine places.** Durations, dependencies with lags, constraints on the external gates and a calendar
  with a recurring non-working season. The app supplies those and reads the dates
* **A what-if as one transaction.** Moving a gate opens a transaction of the Gantt's undo manager and takes a
  baseline; Undo rolls it back. A custom feature, `lib/feature/Scenario.js`
* **A live preview while dragging.** A copy of the project is scheduled for every month the gate passes, and what it
  costs is drawn before the drop. Each part is updated in place and in its own frame, so the drag stays smooth. A
  custom feature, `lib/feature/LivePreview.js`
* **Charts in the time axis.** Two extra header rows of the view preset host AG Charts on the plan's own time scale,
  so a date is the same x everywhere. A custom feature, `lib/feature/OutcomeStrips.js`
* **The critical path and non-working time** as the features draw them, styled through CSS variables
* **Tooltips that say why a task matters.** The task tooltip reads the engine: the slack as a
  line to the date it runs out, what a critical gate holds up, the months a seasonal calendar works in, and on a
  moved gate what the scenario costs. `lib/plan/TaskTip.js`
* **Bryntum and AG side by side.** A Bryntum Panel hosts AG Grid; a selection in one narrows the other
* **A second Gantt from a template**, read-only, for one site
* **Light and dark, desktop, tablet and phone.** Below 1160px the cards stack and the rows grow; below 700px the plan
  keeps its task column and a year axis

## Files

| What | Where |
|------|-------|
| The app: the views, the top strip, the responsive sizes | `lib/ProgrammeApp.js` |
| The plan's data: tasks, dependencies, calendars | `data/programme.json`, `lib/model/ProgrammeTask.js` |
| The Gantt, its columns | `lib/plan/ProgrammeGantt.js`, `lib/plan/PlanColumns.js` |
| The plan's tooltips | `lib/plan/TaskTip.js`, `resources/tips.css` |
| The what-if scenario | `lib/feature/Scenario.js`, `lib/ScenarioBar.js` |
| The preview while a gate is dragged | `lib/feature/LivePreview.js` |
| The charts in the time axis | `lib/feature/OutcomeStrips.js`, `lib/chart/CoverageChart.js`, `lib/chart/CapexChart.js` |
| Coverage and capex worked out from the plan's dates | `lib/model/Programme.js`, `lib/model/Outcomes.js` |
| The sites, generated from the regions | `data/network.json`, `lib/model/Sites.js` |
| The map, the stages and the energy chart | `lib/panel/ReadinessPanel.js`, `lib/chart/` |
| The site grid | `lib/panel/SitePortfolio.js`, `lib/grid/` |
| One site: its card, plan and crew | `lib/site/`, `lib/model/SitePlan.js` |
| Colours, light and dark | `resources/tokens.css` |
| Tablet and phone | `resources/responsive.css` |

## Licence keys

AG Grid Enterprise and AG Charts Enterprise are separately licensed third-party libraries, not part of Bryntum. If you
use them in your own app, review [their licensing terms](https://www.ag-grid.com/license-pricing/). The showcase reads
the key at build time from the `VITE_AG_LICENSE_KEY` environment variable, see the
[getting started guide](../CONTRIBUTING.md#licence-keys). Without a key they run unlicensed, with a watermark and a
notice in the console.

## Credits

The region boundaries in `data/nordic-regions.json` are made with [Natural Earth](https://www.naturalearthdata.com),
free vector map data in the public domain. The icons are [Phosphor Icons](https://phosphoricons.com) (MIT), from
`@phosphor-icons/core`. Site ids are set in [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL OFL 1.1), from
`@fontsource-variable/jetbrains-mono`. The crews' photos are the ones of Bryntum's own examples, from
[randomuser.me](https://randomuser.me/photos).
