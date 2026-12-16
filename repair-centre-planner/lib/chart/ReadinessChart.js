import HostedChart from './HostedChart.js';
import { dayDate } from '../util/Format.js';
import { readiness } from '../util/Icons.js';

const
    statuses = Object.keys(readiness),
    hidden   = { enabled : false };

/**
 * The jobs under way on each working day by their readiness, an AG Charts chart of stacked columns drawn under the
 * plan: a slim column for each day of the plan's time axis, standing in the middle of its day, with the day's count of
 * jobs under it. The plan's header names the days and the plan's key the colours; the tooltip has the figures.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/bar-series/
 * https://www.ag-grid.com/charts/javascript/axes-types/#category
 * https://www.ag-grid.com/charts/javascript/axes-labels/
 */
export default class ReadinessChart extends HostedChart {
    static palette = {
        // Quiet tints for the jobs that are in order, the sharp colour for the ones that are not
        ready    : '--rc-ready-mark',
        arriving : '--rc-arriving-mark',
        short    : '--rc-short',
        surface  : '--rc-surface-2',
        text     : '--rc-text-3',
        // The foot of the columns is one of the card's own lines
        axis     : '--rc-border'
    };

    /**
     * @param {Object} shown
     * @param {Object[]} shown.days `{ time, ready, arriving, short }` for each working day (parts/ReadinessByDay.js)
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ days }, c) {
        const
            data  = days.map(day => ({ ...day, day : dayDate(day.time) })),
            // Days too narrow for the words have the count alone
            narrow = this.element.clientWidth < 900,
            // Under each column, the jobs of its day, and how many of them start short of a part
            under = new Map(data.map(({ day, ready, arriving, short }) => {
                const jobs = ready + arriving + short;

                return [day, narrow ? `${jobs}` : `${jobs} ${jobs === 1 ? 'job' : 'jobs'}${short ? `, ${short} short` : ''}`];
            }));

        return {
            padding : { top : 6, right : 0, bottom : 2, left : 0 },
            legend  : hidden,
            data,
            series  : statuses.map(status => ({
                type         : 'bar',
                xKey         : 'day',
                xName        : 'Day',
                yKey         : status,
                yName        : readiness[status].label,
                stacked      : true,
                fill         : c[status],
                // A line of the strip's own colour between the parts of a column
                stroke       : c.surface,
                strokeWidth  : 1,
                cornerRadius : 2,
                // The tooltip is headed by the day, not by the count under the column
                tooltip      : { renderer : ({ datum }) => ({ heading : datum.day }) }
            })),
            axes : {
                // A slim column in the middle of a tenth of the width, its day in the plan above: the outer padding
                // is half the inner
                x : {
                    type     : 'category',
                    position : 'bottom',
                    label    : {
                        color           : c.text,
                        fontSize        : 11,
                        spacing         : 3,
                        // Every day has its count, on one level line
                        autoRotate      : false,
                        avoidCollisions : false,
                        formatter       : ({ value }) => under.get(value)
                    },
                    line         : { stroke : c.axis },
                    paddingInner : 0.8,
                    paddingOuter : 0.4
                },
                y : { type : 'number', position : 'left', label : hidden, line : hidden, gridLine : hidden }
            }
        };
    }
}
