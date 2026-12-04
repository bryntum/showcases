import HostedChart, { bare, off, planAxis } from './HostedChart.js';
import { coverageTarget } from '../model/Programme.js';
import { dayMs } from '../model/Outcomes.js';
import { monthYear, slip } from '../util/Format.js';

const
    // The y axis: percent of the population, with room over the curve's end for the target's pill
    top    = 92,
    series = { type : 'line', xKey : 'time', marker : off, showInLegend : false, highlight : off },
    tip    = ({ datum, yKey }) => ({
        heading : monthYear(datum.time),
        data    : [{ label : 'Population covered', value : `${datum[yKey].toFixed(1)}%` }]
    });

/**
 * The population coverage over the plan's time axis, an AG Charts line chart: the plan, the plan it is measured
 * against as a dashed line, and what is on air today in ink up to the status date. The target is a dashed
 * line under the curves; where the plan reaches it is a marker with a pill of its own.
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
        actual  : '--po-actual',
        muted   : '--po-text-3',
        measure : '--po-baseline',
        late    : '--po-late',
        onLate  : '--po-surface',
        line    : '--po-border-strong',
        surface : '--po-surface'
    };

    /**
     * @param {Object} shown
     * @param {Object} shown.span `{ from, to }`, the plan's time axis in ms
     * @param {Object} shown.plan The outcome of the plan (Programme.js)
     * @param {Object} shown.measured The outcome of the plan it is measured against
     * @param {Number} shown.statusDate ms
     * @param {Boolean} [shown.scenario] A what-if scenario is open: `plan` is the scenario, `measured` the plan of
     * record, and the coverage lost between them is a band
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ span, plan, measured, statusDate, scenario }, c) {
        const
            actual = plan.coverage.filter(point => point.time <= statusDate),
            // The curve crosses the target here: a ring on the line, named in a pill above it
            target = plan.fifty && [{ time : plan.fifty, coverage : coverageTarget }],
            // In a scenario, where the plan of record crossed it: a ring and a quiet pill beside it
            was    = scenario && measured.fifty && [{ time : measured.fifty, coverage : coverageTarget }],
            days   = was && target ? Math.round((plan.fifty - measured.fifty) / dayMs) : 0,
            // Both curves have a point a month, the band lies between them
            lost   = scenario && plan.coverage.map(({ time, coverage }, index) => ({
                time, low : coverage, high : Math.max(coverage, measured.coverage[index].coverage)
            })),
            accent = scenario ? c.late : c.plan;

        return {
            padding    : 0,
            seriesArea : { padding : 0 },
            legend     : off,
            tooltip    : { mode : 'single' },
            series     : [
                // The same series in the same order with or without a scenario, those a scenario adds empty until
                // then: an update is new data in the series there are, which the chart moves to
                {
                    type         : 'range-area',
                    data         : lost || [],
                    xKey         : 'time',
                    yLowKey      : 'low',
                    yHighKey     : 'high',
                    fill         : c.late,
                    fillOpacity  : 0.14,
                    strokeWidth  : 0,
                    showInLegend : false,
                    highlight    : off,
                    tooltip      : off
                },
                // The target's dashed line is a series under the others: a cross line is drawn over their labels
                {
                    ...series,
                    data        : [span.from, span.to].map(time => ({ time, coverage : coverageTarget })),
                    yKey        : 'coverage',
                    stroke      : c.line,
                    strokeWidth : 1,
                    lineDash    : [3, 3],
                    tooltip     : off
                },
                {
                    ...series,
                    data        : measured.coverage,
                    yKey        : 'coverage',
                    yName       : 'Baseline',
                    stroke      : scenario ? c.muted : c.measure,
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
                    stroke      : c.actual,
                    strokeWidth : 2.5,
                    tooltip     : off
                },
                // The 50% lines of the task rows, carried up to their markers: from under the name, not through it
                {
                    ...series,
                    data        : was || [],
                    yKey        : 'coverage',
                    strokeWidth : 0,
                    marker      : { size : 7, fill : c.surface, stroke : c.muted, strokeWidth : 2 },
                    label       : {
                        placement    : 'left',
                        spacing      : 6,
                        // A pill in the ring's colour, over the dashed line it sits on
                        color        : c.surface,
                        fill         : c.muted,
                        fontSize     : 10,
                        fontWeight   : 600,
                        cornerRadius : 8,
                        padding      : { top : 2, bottom : 2, left : 7, right : 7 },
                        formatter    : () => `Plan · ${monthYear(measured.fifty)}`
                    },
                    tooltip : off
                },
                {
                    ...series,
                    data        : target || [],
                    yKey        : 'coverage',
                    strokeWidth : 0,
                    marker      : { size : 7, fill : c.surface, stroke : accent, strokeWidth : 2 },
                    label       : {
                        placement    : 'top',
                        spacing      : 6,
                        color        : scenario ? c.onLate : c.onPlan,
                        fill         : scenario ? c.late : c.accent,
                        fontSize     : 10,
                        fontWeight   : 600,
                        cornerRadius : 8,
                        padding      : { top : 2, bottom : 2, left : 7, right : 7 },
                        formatter    : () => `${coverageTarget}% · ${monthYear(plan.fifty)}${days ? ` · ${slip(days)}` : ''}`
                    },
                    tooltip : off
                }
            ],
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
                        // Only named: the target's line is a series, the quarters either side have none
                        strokeOpacity : 0,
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
