/**
 * 6G Programme Office: the rollout office of a Nordic mobile operator planning the 6G upgrade of its sites.
 * Loads the plan and starts the app.
 *
 * ## What this demonstrates
 *
 * - **A plan the scheduling engine places** — durations, dependencies with lags, constraints on the external gates
 *   and a calendar with a recurring non-working season; the app supplies those and reads the dates. See
 *   {@link ProgrammeTask} and data/programme.json.
 * - **Baselines, the critical path and TaskNonWorkingTime** — the features' own drawing, coloured through CSS
 *   variables. See {@link ProgrammeGantt}.
 * - **View preset header rows hosting AG Charts** — the coverage curve and the capex bars in the time axis header,
 *   on the plan's own time scale. See {@link OutcomeStrips}, {@link CoverageChart} and {@link CapexChart}.
 * - **A custom Gantt feature** — the strips are a GanttFeature subclass enabled in `features`. See
 *   {@link OutcomeStrips}.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/view/Gantt
 */
import { DomHelper } from '@bryntum/core-enterprise';
import { createShell } from '@showcases/shared';
// Svalbard renders light and dark from one file
import '@bryntum/gantt-enterprise/gantt.css';
import '@bryntum/gantt-enterprise/svalbard.css';
import './resources/app.css';
// `?url` gives the URL of the data file in the build, wherever the showcase is deployed
import programmeUrl from './data/programme.json?url';
import networkUrl from './data/network.json?url';
import topologyUrl from './data/nordic-regions.json?url';
import ProgrammeApp from './lib/ProgrammeApp.js';

const container = createShell({ title : '6G Programme Office', source : '6g-programme-office' });

try {
    const
        load = async url => {
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`${response.status} ${response.statusText}`);
            }

            return response.json();
        },
        [programme, network, topology] = await Promise.all([programmeUrl, networkUrl, topologyUrl].map(load)),
        app = new ProgrammeApp({ appendTo : container, data : { programme, network, topology } });

    await app.start();

    // For the screenshots and the tests: fonts loaded, charts drawn
    await document.fonts.ready;
    document.documentElement.dataset.ready = 'true';
}
catch(error) {
    console.error(error);
    DomHelper.createElement({
        parent    : container,
        className : 'po-load-error',
        role      : 'alert',
        text      : 'The showcase could not be loaded. Check your connection and reload the page.'
    });
}
