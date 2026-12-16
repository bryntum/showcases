/**
 * Repair Centre Planner: the remanufacturing centre of a heavy equipment maker planning its repair jobs against the
 * parts they need. Loads the centre's data and starts the app.
 *
 * ## What this demonstrates
 *
 * - **A plan the scheduling engine places** — the steps of a work order are chained with dependencies and start no
 *   earlier than planned; the project's calendar keeps them off the weekend. See {@link RepairCentreApp} and
 *   data/centre.json.
 * - **Bars coloured from the data** — a job's readiness is a field of its record, worked out from the plan; the
 *   event renderer reads it. See {@link JobModel} and {@link RepairSchedule}.
 * - **Grouped resources, resource time ranges and a time range with a header tab** — the bays by shop, a bay's
 *   service day and the now line. See {@link RepairSchedule}.
 * - **AG Grid in a Bryntum Panel** — the part lines grouped by job or by part, narrowed by the job picked in the
 *   plan and updated by transaction. See {@link PartsCard}.
 * - **Editing in AG Grid, written to Bryntum stores** — a count typed in the grid goes to the part's or the job's
 *   record, so the plan, the charts and the figures follow and Undo takes it back. See {@link PartsColumns} and
 *   {@link RepairCentreApp#function-onLineEdit}.
 * - **AG Charts in a Bryntum Panel** — the projected stock of a part, a column for each day that goes under zero
 *   where the jobs are short, with a cross line for the safety stock. See {@link StockCard} and {@link StockChart}.
 * - **A chart aligned to the plan's time axis** — the jobs of each day by readiness, a category axis padded so
 *   each bar stands under its day. See {@link ReadinessChart} and {@link PlanCard}.
 * - **Undo across the plan and a store of its own** — the orders on the way are a store added to the project's
 *   undo queue, so a moved job, a resolved plan and an order brought forward are taken back alike. See
 *   {@link RepairCentreApp#function-start} and {@link OrderModel}.
 * - **Plain logic beside the widgets** — the stock of every part over the plan is worked out by a class that knows
 *   none of them. See {@link PartsLedger}.
 * - **Responsive states** — the app's size from its width, applied to the widgets' configs. See
 *   {@link RepairCentreApp#config-size}.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Scheduler/view/Scheduler
 * https://www.ag-grid.com/javascript-data-grid/
 * https://www.ag-grid.com/charts/javascript/
 */
import { DomHelper } from '@bryntum/core-enterprise';
import { createShell } from '@showcases/shared';
// Svalbard renders light and dark from one file
import '@bryntum/scheduler-enterprise/scheduler.css';
import '@bryntum/scheduler-enterprise/svalbard.css';
import './resources/app.css';
// `?url` gives the URL of the data file in the build, wherever the showcase is deployed
import centreUrl from './data/centre.json?url';
import RepairCentreApp from './lib/RepairCentreApp.js';

const container = createShell({ title : 'Repair Centre Planner', source : 'repair-centre-planner' });

try {
    const response = await fetch(centreUrl);

    if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
    }

    const app = new RepairCentreApp({ appendTo : container, data : await response.json() });

    await app.start();

    // For the screenshots and the tests: the charts drawn (start()), the fonts loaded
    await document.fonts.ready;
    document.documentElement.dataset.ready = 'true';
}
catch(error) {
    console.error(error);
    DomHelper.createElement({
        parent    : container,
        className : 'rc-load-error',
        role      : 'alert',
        text      : 'The showcase could not be loaded. Check your connection and reload the page.'
    });
}
