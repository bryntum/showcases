import HostedChart, { bare, fiftyLines, off, planAxis } from './HostedChart.js';
import { money } from '../util/Format.js';

const
    series  = { type : 'bar', xKey : 'mid', stacked : true, highlight : off, showInLegend : false },
    quarter = time => `Q${Math.floor(new Date(time).getMonth() / 3) + 1} ${new Date(time).getFullYear()}`,
    tip     = ({ datum }) => ({
        heading : quarter(datum.time),
        data    : [
            datum.actual > 0 && { label : 'Actual', value : money(datum.actual) },
            datum.forecast > 0 && { label : 'Forecast', value : money(datum.forecast) }
        ].filter(Boolean)
    });

/**
 * The capex per quarter over the plan's time axis, an AG Charts bar chart on a continuous axis: one bar a quarter,
 * stacked from what is spent (up to the status date) and what is forecast, so the quarter the status date is in
 * shows both.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/bar-series/
 */
export default class CapexChart extends HostedChart {
    static palette = {
        actual   : '--po-ws-core',
        forecast : '--po-capex-forecast',
        scenario : '--po-brand',
        plan     : '--po-brand',
        late     : '--po-late',
        planned  : '--po-text-2',
        muted    : '--po-text-3'
    };

    /**
     * @param {Object} shown
     * @param {Object} shown.span `{ from, to }`, the plan's time axis in ms
     * @param {Object} shown.plan The outcome of the plan (Programme.js)
     * @param {Object} shown.measured The outcome of the plan it is measured against
     * @param {Number} shown.statusDate ms
     * @param {Boolean} [shown.scenario] A what-if scenario is open: the bars are the scenario, solid, and the plan of
     * record is a dashed outline over them
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ span, plan, measured, statusDate, scenario }, c) {
        const
            data = plan.capex.map(({ time, end, capex }) => {
                // The share of the quarter before the status date is spent
                const spent = Math.min(1, Math.max(0, (statusDate - time) / (end - time)));

                return { time, mid : (time + end) / 2, actual : capex * spent, forecast : capex * (1 - spent) };
            }),
            // The plan of record's quarters, stepped from one to the next
            planned = scenario && measured.capex.map(({ time, end, capex }) => ({ mid : (time + end) / 2, capex })),
            peak    = Math.max(...[...plan.capex, ...(scenario ? measured.capex : [])].map(point => point.capex));

        return {
            padding    : 0,
            seriesArea : { padding : 0 },
            legend     : off,
            data,
            series     : [
                { ...series, yKey : 'actual', yName : 'Actual', fill : c.actual, cornerRadius : 2, tooltip : { renderer : tip } },
                {
                    ...series,
                    yKey         : 'forecast',
                    yName        : 'Forecast',
                    fill         : scenario ? c.scenario : c.forecast,
                    cornerRadius : 2,
                    tooltip      : { renderer : tip }
                },
                // Always there, empty without a scenario, so an update is new data in the same series
                {
                    type          : 'line',
                    data          : planned || [],
                    xKey          : 'mid',
                    yKey          : 'capex',
                    yName         : 'Planned',
                    stroke        : c.planned,
                    strokeWidth   : 1,
                    lineDash      : [3, 2],
                    interpolation : { type : 'step', position : 'middle' },
                    marker        : off,
                    showInLegend  : false,
                    highlight     : off,
                    tooltip       : off
                }
            ],
            axes : {
                x : planAxis(this.element, span, fiftyLines({ plan, measured, scenario }, c)),
                // A third of headroom, for the note the header draws over the bars
                y : { ...bare, position : 'left', min : 0, max : peak * 1.45, gridLine : off }
            }
        };
    }
}
