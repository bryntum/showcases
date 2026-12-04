import HostedChart, { bare, off, planAxis } from './HostedChart.js';
import { money } from '../util/Format.js';

const
    // A bar takes three fifths of its quarter, centred in it: air between the bars, each under its tick of the axis
    series  = {
        type : 'bar', xKey : 'mid', stacked : true, widthRatio : 0.6, cornerRadius : 4, highlight : off, showInLegend : false
    },
    quarter = time => `Q${Math.floor(new Date(time).getMonth() / 3) + 1} ${new Date(time).getFullYear()}`,
    // The part of the bar under the pointer: what is spent, or what is forecast
    tip     = ({ datum, yKey, yName }) => ({
        heading : quarter(datum.time),
        data    : [{ label : yName, value : money(datum[yKey]) }]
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
        planned  : '--po-text-2'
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
            // One tooltip, of the series under the pointer: not a row from each stacked series
            tooltip    : { mode : 'single' },
            data,
            series     : [
                { ...series, yKey : 'actual', yName : 'Actual', fill : c.actual, tooltip : { renderer : tip } },
                {
                    ...series,
                    yKey    : 'forecast',
                    yName   : 'Forecast',
                    fill    : scenario ? c.scenario : c.forecast,
                    tooltip : { renderer : tip }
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
                x : planAxis(this.element, span),
                // A third of headroom, for the note the header draws over the bars
                y : { ...bare, position : 'left', min : 0, max : peak * 1.45, gridLine : off }
            }
        };
    }
}
