import HostedChart, { bare, off, planAxis } from './HostedChart.js';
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
        muted    : '--po-text-3'
    };

    /**
     * @param {Object} shown
     * @param {Object} shown.span `{ from, to }`, the plan's time axis in ms
     * @param {Object} shown.plan The outcome of the plan (Programme.js)
     * @param {Number} shown.statusDate ms
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ span, plan, statusDate }, c) {
        const
            data = plan.capex.map(({ time, end, capex }) => {
                // The share of the quarter before the status date is spent
                const spent = Math.min(1, Math.max(0, (statusDate - time) / (end - time)));

                return { time, mid : (time + end) / 2, actual : capex * spent, forecast : capex * (1 - spent) };
            }),
            peak = Math.max(...plan.capex.map(point => point.capex));

        return {
            padding    : 0,
            seriesArea : { padding : 0 },
            legend     : off,
            data,
            series     : [
                { ...series, yKey : 'actual', yName : 'Actual', fill : c.actual, cornerRadius : 2, tooltip : { renderer : tip } },
                { ...series, yKey : 'forecast', yName : 'Forecast', fill : c.forecast, cornerRadius : 2, tooltip : { renderer : tip } }
            ],
            axes : {
                x : planAxis(this.element, span),
                // A third of headroom, for the note the header draws over the bars
                y : { ...bare, position : 'left', min : 0, max : peak * 1.45, gridLine : off }
            }
        };
    }
}
