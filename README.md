# Bryntum showcases

Real-world apps built with [Bryntum](https://bryntum.com) scheduling components: planning boards, live operations
dashboards and project plans, the kind of screens teams run their day on. Each showcase is a complete, polished app
you can open in the browser, read the source of, and copy as a starting point.

**[Open the live gallery →](https://bryntum.com/showcase/)**

* **Real use cases, not feature demos.** A distribution centre's dock doors, an EV factory's production line, a
  vehicle program plan: realistic data, a live simulation, and the interactions a planner actually needs
* **Plain JavaScript on the public npm packages.** No framework, no backend, no build magic: Vite, ES modules and
  the same `@bryntum` packages you install. Every app runs from static JSON in the browser
* **Built to be read.** One class per file, comments on the why, and a README per showcase that walks through how it
  works
* **Works everywhere.** Light and dark mode, desktop, tablet and phone

## The showcases

### Repair Centre Planner

<a href="https://bryntum.com/showcase/repair-centre-planner/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="gallery/repair-centre-planner-dark-1200.png">
    <img src="gallery/repair-centre-planner-light-1200.png" alt="Repair Centre Planner: repair jobs on the bays of a remanufacturing centre in Bryntum Scheduler, coloured by whether their parts are in, over the parts in AG Grid and a part's projected stock in AG Charts">
  </picture>
</a>

The remanufacturing centre of a heavy-equipment maker: engines, transmissions and hydraulics come in from customers'
machines and go back rebuilt. The plan is **Bryntum Scheduler**: twelve bays in three shops, the steps of each work
order chained by the scheduling engine. Every part a job needs is a row in **AG Grid**, and a part's stock over the
fortnight is an **AG Charts** chart.

* A job's colour says whether its parts are there when it starts. Move the job, and the grid, the charts and the
  figures at the top follow
* Two ways out of a shortage: move the job to when its parts are in, at the cost of late days, or bring the order
  forward, at the cost of rush freight
* Undo takes back one change at a time, across the plan and the orders

**Built with** Scheduler (Enterprise tier), AG Grid Enterprise and AG Charts Enterprise ·
**[Live demo](https://bryntum.com/showcase/repair-centre-planner/)** ·
**[Source and walkthrough](repair-centre-planner/)**

### 6G Programme Office

<a href="https://bryntum.com/showcase/6g-programme-office/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="gallery/6g-programme-office-dark-1200.png">
    <img src="gallery/6g-programme-office-light-1200.png" alt="6G Programme Office: a rollout plan in Bryntum Gantt with coverage and capex charts in its time axis, next to a map of regional readiness and the site portfolio in AG Grid">
  </picture>
</a>

The programme office of a Nordic mobile operator planning the 6G upgrade of 4,012 sites in four countries. The plan
is **Bryntum Gantt**: external gates, workstreams and rollout waves placed by the scheduling engine. The population
coverage and the capex per quarter are **AG Charts** in the Gantt's own time axis, and every site is a row in
**AG Grid**.

* Drag the spectrum licence gate: the plan re-schedules and the screen says what the delay costs in launch date,
  coverage and capex. Undo takes every task back in one step
* The northern wave may only build while the ground is not frozen; a late licence costs it a whole season
* Open a site for its own plan, a second Gantt made from a template, with its crew

**Built with** Gantt (Enterprise tier), AG Grid Enterprise and AG Charts Enterprise ·
**[Live demo](https://bryntum.com/showcase/6g-programme-office/)** ·
**[Source and walkthrough](6g-programme-office/)**

### Logistics Control Tower

<a href="https://bryntum.com/showcase/logistics-control-tower/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="gallery/logistics-control-tower-dark-1200.png">
    <img src="gallery/logistics-control-tower-light-1200.png" alt="Logistics Control Tower: inbound shipments in AG Grid next to a dock door schedule in Bryntum Scheduler">
  </picture>
</a>

The inbound control tower of a distribution centre. 2,000 shipments stream live into **AG Grid**, next to the 12
dock doors of the site in **Bryntum Scheduler**, whose scheduling engine books the unloading slots. When a truck runs
late, its slot moves and every slot after it at that door is pushed along; a slot that ends past its due time turns
into a conflict.

* Drag a shipment from the grid onto a door to book it, drag slots between doors, right-click to expedite
* Live KPIs, ETA drift sparklines, cold-chain temperatures, door downtime and an hourly utilization strip
* Shows how to run Bryntum and AG Grid side by side, kept in sync from one source of truth

**Built with** Scheduler (Enterprise tier), AG Grid Enterprise and AG Charts ·
**[Live demo](https://bryntum.com/showcase/logistics-control-tower/)** ·
**[Source and walkthrough](logistics-control-tower/)**

### EV Operations

<a href="https://bryntum.com/showcase/ev-operations/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="gallery/ev-operations-dark-1200.png">
    <img src="gallery/ev-operations-light-1200.png" alt="EV Operations: a production line schedule with batches on work centers">
  </picture>
</a>

One app, three views of an electric-vehicle operation: the **production line** with its work centers and batches, a
**service center** with service bays and DC fast chargers, and the **vehicle program** as a Gantt chart with phases,
dependencies, baselines and a milestone.

* Press Simulate and watch the day unfold: bars, status counts and the detail panel follow a moving "now"
* Click a bar for its details, double-click to edit it in a drawer, nudge it with Shift + arrow keys
* Shows how far Scheduler and Gantt can be styled and composed into one product-grade app

**Built with** Scheduler (Enterprise tier) and Gantt ·
**[Live demo](https://bryntum.com/showcase/ev-operations/)** ·
**[Source and walkthrough](ev-operations/)**

## Run it yourself

You need Node.js 22.22.2+, 24.15+ or 26+ (`nvm use` picks the pinned one).

```shell
git clone https://github.com/bryntum/showcases.git
cd showcases
npm install
npm run dev
```

Open the URL Vite prints to get the gallery, then pick a showcase. Without a licence key the Bryntum components run
in trial mode with a watermark, which is all you need to explore and learn.

Want to change things, run the tests or add a showcase of your own? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Learn more about Bryntum

* The products: [Scheduler](https://bryntum.com/products/scheduler/), [Gantt](https://bryntum.com/products/gantt/),
  [Calendar](https://bryntum.com/products/calendar/) and [Task Board](https://bryntum.com/products/taskboard/)
* [Examples](https://bryntum.com/examples/): hundreds of focused, feature-level demos
* [Documentation](https://bryntum.com/docs/)
* [Free trial](https://bryntum.com/download/)
* [Community, Business and Enterprise editions](https://bryntum.com/store/)

## Learn more about AG Grid

* The products: [AG Grid](https://www.ag-grid.com/), [AG Charts](https://www.ag-grid.com/charts/) and
  [AG Studio](https://www.ag-grid.com/studio/)
* [Demo](https://www.ag-grid.com/example/): AG Grid's feature showcase
* [Documentation](https://www.ag-grid.com/javascript-data-grid/)
* [Community and Enterprise editions](https://www.ag-grid.com/license-pricing/)

## License

**The showcase code** in this repository is MIT licensed, see [LICENSE](LICENSE).

The showcases are built on the Enterprise tier of Bryntum and, in the Logistics Control Tower, AG Grid Enterprise.
Both are commercially licensed and run in trial mode, with a watermark, until a licence key is added. Both products
also have a free, MIT licensed Community edition. See the [Bryntum license](https://bryntum.com/products/license/)
and the [AG Grid licence](https://www.ag-grid.com/license-pricing/).
