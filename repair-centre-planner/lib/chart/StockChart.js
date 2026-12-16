import HostedChart from './HostedChart.js';
import { DateHelper } from '@bryntum/core-enterprise';
import { dayDate } from '../util/Format.js';

// Whole units only on the stock's axis
const unit = ({ value }) => (Number.isInteger(value) ? String(value) : '');

/**
 * The projected stock of one part over the plan's working days, an AG Charts chart: a column for each day, as tall
 * as the stock at the end of it. A day the jobs need more than there is goes under zero, in the colour of a shortage.
 * A delivery is named over its day's column, and the safety stock is a cross line of the axis. What came in and what
 * the jobs took on a day is in its tooltip.
 *
 * Learn more:
 * https://www.ag-grid.com/charts/javascript/bar-series/
 * https://www.ag-grid.com/charts/javascript/axes-cross-lines/
 * https://www.ag-grid.com/charts/javascript/tooltips/
 */
export default class StockChart extends HostedChart {
    static palette = {
        stock  : '--rc-stock-mark',
        short  : '--rc-short',
        safety : '--rc-text-3',
        // The quietest text of the card: dimmer than the headers
        text   : '--rc-text-3',
        strong : '--rc-text-2',
        line   : '--rc-line',
        axis   : '--rc-border-strong'
    };

    /**
     * @param {Object} shown
     * @param {Object[]} shown.days The part's working days, `{ time, received, taken, stock }` (PartsLedger)
     * @param {Number} shown.safetyStock
     * @param {Object} c The resolved palette
     * @returns {Object} AG Charts options
     */
    options({ days, safetyStock }, c) {
        const
            // Where the days have no room for their names they are their dates, over the month
            narrow = this.element.clientWidth < 460,
            data   = days.map(({ time, received, taken, stock }) => ({
                day     : DateHelper.format(new Date(time), narrow ? 'D' : 'ddd D'),
                date    : dayDate(time),
                received,
                taken,
                // One of the two is the day's column
                inStock : Math.max(stock, 0),
                short   : Math.min(stock, 0)
            })),
            label  = { color : c.text, fontSize : 11 },
            // Room over the tallest column for the name of a delivery
            top    = Math.max(safetyStock, ...data.map(point => point.inStock)),
            column = (yKey, yName, fill) => this.column(yKey, yName, fill, c);

        return {
            padding : { top : 8, right : 12, bottom : 4, left : 4 },
            legend  : { position : 'top', item : { label, marker : { size : 9 } }, spacing : 8 },
            // A day has one column: its tooltip, not one for each series
            tooltip : { mode : 'single' },
            data,
            // The same series in the same order for every part, so a new part is new data and the chart moves to it
            series  : [
                column('inStock', 'In stock at end of day', c.stock),
                column('short', 'Short of what the jobs need', c.short)
            ],
            axes : {
                x : this.dayAxis(days, narrow, label, c),
                y : {
                    type       : 'number',
                    position   : 'left',
                    max        : Math.ceil(top * 1.25) || 1,
                    label      : { ...label, formatter : unit },
                    gridLine   : { style : [{ stroke : c.line }] },
                    crossLines : [
                        { type : 'line', value : 0, stroke : c.axis, strokeWidth : 1 },
                        {
                            type        : 'line',
                            value       : safetyStock,
                            stroke      : c.safety,
                            strokeWidth : 1,
                            lineDash    : [4, 3],
                            // With no safety stock the line is the axis, and is not named
                            label       : {
                                enabled   : safetyStock > 0,
                                text      : 'Safety stock',
                                placement : 'top-left',
                                color     : c.text,
                                fontSize  : 10
                            }
                        }
                    ]
                }
            }
        };
    }

    // A day's column, over zero or under it. A delivery is named over the column of its day
    column(yKey, yName, fill, c) {
        return {
            type         : 'bar',
            xKey         : 'day',
            yKey,
            yName,
            fill,
            stacked      : true,
            cornerRadius : 2,
            label        : {
                color     : c.strong,
                fontSize  : 10,
                placement : 'outside-end',
                // On the one of the day's two columns that is drawn
                formatter : ({ datum }) => (datum.received && yKey === (datum.short ? 'short' : 'inStock') ?
                    `+${datum.received} in` : '')
            },
            tooltip : { renderer : ({ datum }) => this.dayTip(datum) }
        };
    }

    // A day's tooltip: what came in, what the jobs took and what is left, or how many they are short
    dayTip({ date, received, taken, inStock, short }) {
        return {
            heading : date,
            data    : [
                { label : 'Received', value : String(received) },
                { label : 'Taken by jobs', value : String(taken) },
                short ? { label : 'Short', value : String(-short) } : { label : 'In stock', value : String(inStock) }
            ]
        };
    }

    // The days' axis: every day named on one line, or its date alone over the month where there is less room
    dayAxis(days, narrow, label, c) {
        return {
            type     : 'category',
            position : 'bottom',
            title    : {
                enabled  : narrow,
                text     : DateHelper.format(new Date(days[0].time), 'MMMM YYYY'),
                color    : c.text,
                fontSize : 11
            },
            label        : { ...label, autoRotate : false, avoidCollisions : false, wrapping : 'never' },
            line         : { stroke : c.axis },
            // Air between the days' columns
            paddingInner : 0.45,
            paddingOuter : 0.25
        };
    }
}
