import { DomHelper } from '@bryntum/core-enterprise';
import { GanttFeature } from '@bryntum/gantt-enterprise';
import CoverageChart from '../chart/CoverageChart.js';
import CapexChart from '../chart/CapexChart.js';
import { costOf } from '../model/Programme.js';
import { money } from '../util/Format.js';

/**
 * The two outcome strips of the plan: the population coverage and the capex per quarter, each an AG Charts chart in
 * a row of the Gantt's time axis header, under the years and quarters and over the task rows. A strip is a header
 * row of empty cells with its chart laid over it, and the chart has the axis' time span, so a date in a chart sits
 * over the same date of the task bars, through zoom, scroll and a moved splitter. Each chart lives in an element of
 * its own, moved into its row whenever the time axis is drawn, never recreated. The strips' titles and legends are
 * the task column's header (`labelHtml`).
 *
 * Learn more:
 * https://bryntum.com/docs/api/Scheduler/preset/ViewPreset#field-headers
 * https://bryntum.com/docs/api/Grid/column/Column#config-headerRenderer
 */
export default class OutcomeStrips extends GanttFeature {
    static $name = 'OutcomeStrips';

    static type = 'outcomeStrips';

    /**
     * The strips' header rows, for a view preset: the Gantt is configured with its preset before its features exist,
     * so the renderers ask for the feature when they run
     * @param {Function} feature Returns this feature
     * @param {Object} tick `{ unit, increment }` of the preset's ticks: the lowest row of a preset sets them, so
     * the strips have one empty cell a tick and the chart lies over the row
     * @returns {Object[]}
     */
    static headers(feature, tick) {
        return ['coverage', 'capex'].map(strip => ({
            ...tick,
            renderer : (startDate, endDate, config) => {
                config.headerCellCls = `po-strip-cell po-strip-${strip}`;
                // Workaround for Bryntum 8.0: a header renderer returns markup only, the chart goes in afterwards.
                // The cell is in the page once the header is drawn
                queueMicrotask(() => feature()?.mount());

                return '';
            }
        }));
    }

    construct(config) {
        super.construct(config);

        const
            me   = this,
            host = strip => {
                const element = DomHelper.createElement({ class : `po-strip-chart po-strip-chart-${strip}` });

                // Workaround for Bryntum 8.0: no API hosts an element in a header cell, `retainElement` is
                // DomSync-internal. Not the header's own content: DomSync leaves it where it is mounted
                element.retainElement = true;

                return element;
            };

        me.charts = {
            coverage : new CoverageChart(host('coverage')),
            capex    : new CapexChart(host('capex'))
        };

        me.client.on({ paint : 'mount', thisObj : me });
    }

    doDestroy() {
        Object.values(this.charts).forEach(chart => chart.destroy());
        super.doDestroy();
    }

    /**
     * Puts each chart in its header row, and again into the new row whenever the Gantt draws its time axis anew
     * (another view preset or time span). The header's own redraws (scroll, resize) keep the row and the chart in it
     */
    mount() {
        const { client, charts } = this;

        Object.entries(charts).forEach(([strip, chart]) => {
            // The header row of the strip's cells
            const row = client.element?.querySelector(`.po-strip-${strip}`)?.parentElement;

            if (row && chart.element.parentElement !== row) {
                row.append(chart.element);
                chart.redraw();
            }
        });
    }

    /**
     * Shows the outcome of the plan in both charts and the task column's header
     * @param {Object} outcomes `{ plan, measured }` (Programme.js)
     * @returns {Promise} Resolves once the charts are drawn
     */
    show(outcomes) {
        const
            me         = this,
            { client } = me,
            shown      = {
                ...outcomes,
                scenario   : client.scenario,
                // A gate is being dragged and the charts follow it (LivePreview)
                live       : Boolean(client.features.livePreview?.isLive),
                span       : { from : client.startDate.getTime(), to : client.endDate.getTime() },
                statusDate : client.project.statusDate.getTime()
            };

        me.outcomes = outcomes;

        // The task column's header, the costliest part of a redraw, is drawn again when what it says changed, and
        // not while a drag is followed: its figures are in the scenario bar, and it catches up at the drop
        if (!shown.live && me.labelHtml !== me.labelShown) {
            me.labelShown = me.labelHtml;
            client.columns.get('name').refreshHeader();
        }

        // Also when all are drawn at once: a turn still waiting has nothing older left to draw
        me.latest = shown;

        if (shown.live) {
            return me.showInTurn();
        }

        return Promise.all(Object.values(me.charts).map(chart => chart.show(shown)));
    }

    // While a drag is followed the charts are drawn a frame apart, each with the latest outcome when its turn comes:
    // both in one frame take longer than a frame has
    showInTurn() {
        const
            me     = this,
            charts = Object.values(me.charts);

        me.drawing ??= (async() => {
            for (let turn = 0; !me.isDestroyed && charts.some(chart => chart.shown !== me.latest); turn++) {
                const chart = charts[turn % charts.length];

                if (chart.shown !== me.latest) {
                    chart.show(me.latest);
                    await new Promise(requestAnimationFrame);
                }
            }

            me.drawing = null;
        })();

        return me.drawing;
    }

    /**
     * The task column's header: its title over the years and quarters, then the title and legend of each strip
     * @returns {String} HTML
     */
    get labelHtml() {
        const
            { plan, measured } = this.outcomes ?? {},
            { scenario }       = this.client,
            // A phone has room for the names alone (the keys are hidden in strips.css)
            phone              = this.client.size === 'phone',
            cost               = scenario && plan && costOf(plan, measured),
            key                = (cls, text) => `<span class="po-key ${cls}">${text}</span>`,
            // In a scenario the legends name the scenario and the plan of record it is compared with
            coverageKeys       = scenario ?
                key('po-key-plan', 'Scenario') + key('po-key-record', 'Plan of record') + key('po-key-lost', 'Coverage lost') :
                key('po-key-plan', 'Plan') + key('po-key-baseline', 'Baseline') + key('po-key-actual', 'Actual'),
            capexKeys          = scenario ?
                key('po-key-scenario', 'Scenario') + key('po-key-planned', 'Planned') :
                key('po-key-spent', 'Actual') + key('po-key-forecast', 'Forecast'),
            // In a scenario: what it moves into later years
            note               = plan && scenario ? `${money(cost.later)} moves into ${cost.laterFrom}–${cost.laterTo % 100}` : '';

        return `
        <div class="po-axis-label">
            <span class="po-axis-row po-axis-row-head">Task</span>
            <span class="po-axis-row po-axis-row-coverage">
                <b>${phone ? 'Coverage' : 'Population coverage'}</b>
                <span class="po-keys">${coverageKeys}</span>
            </span>
            <span class="po-axis-row po-axis-row-capex">
                <b>${phone ? 'Capex' : 'Capex per quarter'}${cost ? ` <em>+${money(cost.extra)}</em>` : ''}</b>
                <span class="po-keys">${capexKeys}</span>
                ${note && `<small>${note}</small>`}
            </span>
        </div>`;
    }
}

// Registers the feature, enabled by `features : { outcomeStrips : true }`
OutcomeStrips.initClass();
