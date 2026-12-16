import { Panel } from '@bryntum/core-enterprise';
import ReadinessChart from '../chart/ReadinessChart.js';
import { readiness, readinessIcon } from '../util/Icons.js';
// Registers the widget type used below
import '../schedule/RepairSchedule.js';

/**
 * The repair plan's card: a Panel with the plan (schedule/RepairSchedule.js) in it, the key to the jobs' colours,
 * Undo, Reset and "Resolve shortages" in its header, and under the plan the jobs of each day by readiness
 * (chart/ReadinessChart.js).
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Panel#config-strips
 */
export default class PlanCard extends Panel {
    static $name = 'PlanCard';

    static type = 'plancard';

    static configurable = {
        /**
         * The plan's own config: its project, time span and `partLines`
         * @config {Object}
         */
        schedule : null,

        /**
         * The number of jobs that start before their parts are in and can be moved to when they are
         * @prp {Number}
         */
        resolvable : 0,

        /**
         * Whether there is a change to take back
         * @prp {Boolean}
         */
        canUndo : false,

        /**
         * The jobs under way on each working day by readiness (parts/ReadinessByDay.js), drawn under the plan
         * @prp {Object[]}
         */
        daily : null,

        /**
         * `desktop`, `tablet` or `phone`: a tablet has a narrower bay column and a plan as tall as its rows, a phone
         * a plan that scrolls sideways, without the chart under it
         * @prp {String}
         */
        size : 'desktop',

        title  : 'Repair plan',
        cls    : 'rc-card rc-plan',
        layout : 'vbox',

        strips : {
            tools : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'rc-card-tools',
                // The tools wrap where they do not fit, rather than going into a menu
                overflow : null,
                items    : {
                    legend : {
                        type : 'widget',
                        cls  : 'rc-legend',
                        html : Object.entries(readiness).map(([status, { label }]) =>
                            `<span class="rc-legend-key">${readinessIcon(status)}${label}</span>`).join('')
                    },
                    // The tools are at the far end of the header
                    fill : '->',
                    undo : {
                        type     : 'button',
                        cls      : 'rc-quiet',
                        icon     : 'b-icon-undo',
                        text     : 'Undo',
                        tooltip  : 'Take back the last change to the plan or to an order',
                        disabled : true,
                        onClick  : 'up.onUndoClick'
                    },
                    reset : {
                        type     : 'button',
                        cls      : 'rc-quiet',
                        text     : 'Reset',
                        tooltip  : 'Take back every change',
                        disabled : true,
                        onClick  : 'up.onResetClick'
                    },
                    resolve : {
                        type     : 'button',
                        cls      : 'rc-primary',
                        text     : 'Resolve shortages',
                        tooltip  : 'Move every job that starts before its parts are in to the first date they are',
                        disabled : true,
                        onClick  : 'up.onResolveClick'
                    }
                }
            }
        }
    };

    construct(config) {
        super.construct({
            ...config,
            items : {
                schedule : { type : 'repairschedule', flex : 1, ...config.schedule },
                // Under the plan, a bar for each of its days. The label is as wide as the bay column
                strip    : {
                    type   : 'container',
                    cls    : 'rc-strip',
                    layout : 'hbox',
                    items  : {
                        stripLabel : {
                            type : 'widget',
                            cls  : 'rc-strip-label',
                            html : '<b>Jobs per day</b><span>by parts readiness</span>'
                        },
                        // AG Charts' own DOM goes in this widget's element
                        stripChart : { type : 'widget', cls : 'rc-strip-chart', flex : 1 }
                    }
                }
            }
        });
    }

    updateDaily(days) {
        const me = this;

        if (days) {
            me.chart ??= new ReadinessChart(me.widgetMap.stripChart.element);
            /**
             * Resolves when the chart has drawn the days last given
             * @member {Promise} drawn
             */
            me.drawn = me.chart.show({ days });
        }
    }

    updateSize(size) {
        const { schedule, strip, stripLabel } = this.widgetMap;

        if (schedule) {
            schedule.phone = size === 'phone';
            schedule.compact = size !== 'desktop';
            schedule.autoHeight = size === 'tablet';
            strip.hidden = size === 'phone';
            // The bay column and the line that parts it from the days, which the label's own line continues
            stripLabel.width = schedule.bayWidth + 1;
        }
    }

    doDestroy() {
        this.chart?.destroy();
        super.doDestroy();
    }

    updateResolvable(resolvable) {
        this.widgetMap.resolve.disabled = !resolvable;
    }

    updateCanUndo(canUndo) {
        const { undo, reset } = this.widgetMap;

        undo.disabled = reset.disabled = !canUndo;
    }

    onUndoClick() {
        /**
         * The last change is to be taken back
         * @event undo
         */
        this.trigger('undo');
    }

    onResetClick() {
        /**
         * Every change is to be taken back
         * @event reset
         */
        this.trigger('reset');
    }

    onResolveClick() {
        /**
         * The jobs that start before their parts are in are to be moved
         * @event resolve
         */
        this.trigger('resolve');
    }
}

// Registers the widget type, used as `type : 'plancard'`
PlanCard.initClass();
