import HostedChart, { bare, off, planAxis } from './HostedChart.js';
import { coverageTarget } from '../model/Programme.js';
import { monthYear } from '../util/Format.js';

const
    // The y axis: percent of the population, with room over the curve's end for the target's pill
    top    = 80,
    series = { type : 'line', xKey : 'time', marker : off, showInLegend : false, highlight : off },
    tip    = ({ datum, yKey }) => ({
        heading : monthYear(datum.time),
        data    : [{ label : 'Population covered', value : `${datum[yKey].toFixed(1)}%` }]
    });

/**
 * The population coverage over the plan's time axis, an AG Charts line chart: the plan, the plan it is measured
 * against as a dashed line, and what is on air today in ink up to the status date. The target is a cross line of the
 * y axis; where the plan reaches it is a marker with a label of its own.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/line-series/
 * https://www.ag-grid.com/charts/javascript/axes-cross-lines/
 * https://www.ag-grid.com/charts/javascript/series-labels/
 */
export default class CoverageChart extends HostedChart {
    static palette = {
        plan    : '--po-brand',
        accent  : '--po-accent-solid',
        onPlan  : '--po-on-accent',
        ink     : '--po-text',
        muted   : '--po-text-3',
        measure : '--po-baseline',
        line    : '--po-border-strong',
        surface : '--po-surface'
    };

    /**
     * @param {Object} shown
     * @param {Object} shown.span `{ from, to }`, the plan's time axis in ms
     * @param {Object} shown.plan The outcome of the plan (Programme.js)
     * @param {Object} shown.measured The outcome of the plan it is measured against
     * @param {Number} shown.statusDate ms
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ span, plan, measured, statusDate }, c) {
        const
            actual = plan.coverage.filter(point => point.time <= statusDate),
            // The curve crosses the target here: a ring on the line, named in a pill above it
            target = plan.fifty && [{ time : plan.fifty, coverage : coverageTarget }];

        return {
            padding    : 0,
            seriesArea : { padding : 0 },
            legend     : off,
            tooltip    : { mode : 'single' },
            series     : [
                {
                    ...series,
                    data        : measured.coverage,
                    yKey        : 'coverage',
                    yName       : 'Baseline',
                    stroke      : c.measure,
                    strokeWidth : 1.5,
                    lineDash    : [4, 3],
                    tooltip     : off
                },
                {
                    ...series,
                    data        : plan.coverage,
                    yKey        : 'coverage',
                    yName       : 'Plan',
                    stroke      : c.plan,
                    strokeWidth : 2,
                    tooltip     : { renderer : tip }
                },
                {
                    ...series,
                    data        : actual,
                    yKey        : 'coverage',
                    yName       : 'Actual',
                    stroke      : c.ink,
                    strokeWidth : 2.5,
                    tooltip     : off
                },
                target && {
                    ...series,
                    data        : target,
                    yKey        : 'coverage',
                    strokeWidth : 0,
                    marker      : { size : 7, fill : c.surface, stroke : c.plan, strokeWidth : 2 },
                    label       : {
                        placement    : 'top',
                        spacing      : 6,
                        color        : c.onPlan,
                        fill         : c.accent,
                        fontSize     : 10,
                        fontWeight   : 600,
                        cornerRadius : 8,
                        padding      : { top : 2, bottom : 2, left : 7, right : 7 },
                        formatter    : () => `${coverageTarget}% · ${monthYear(plan.fifty)}`
                    },
                    tooltip : off
                }
            ].filter(Boolean),
            axes : {
                x : planAxis(this.element, span),
                y : {
                    ...bare,
                    position   : 'left',
                    min        : 0,
                    max        : top,
                    gridLine   : off,
                    crossLines : [25, 50, 75].map(value => ({
                        type          : 'line',
                        value,
                        stroke        : c.line,
                        strokeWidth   : 1,
                        // The target is the dashed line, the quarters either side are only named
                        strokeOpacity : value === coverageTarget ? 1 : 0,
                        lineDash      : [3, 3],
                        label         : {
                            text      : `${value}%`,
                            placement : 'top-left',
                            color     : c.muted,
                            fontSize  : 10,
                            padding   : 2
                        }
                    }))
                }
            }
        };
    }
}
