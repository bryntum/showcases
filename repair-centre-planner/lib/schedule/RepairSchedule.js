import { DateHelper } from '@bryntum/core-enterprise';
import { Scheduler } from '@bryntum/scheduler-enterprise';
// Registers the Group feature, which is part of Grid
import '@bryntum/grid-enterprise';
import { jobTip } from './JobTip.js';
import { readinessIcon } from '../util/Icons.js';

const
    // The week's row names the week and its days, the days' row each day
    // The dates are the week's working days, Monday to Friday, as the weekend is left out of the time axis
    weekTitle = start => {
        const monday = DateHelper.add(start, (8 - start.getDay()) % 7, 'day');

        return `Week ${DateHelper.format(monday, 'W')} · ${DateHelper.format(monday, 'D')} – ${
            DateHelper.format(DateHelper.add(monday, 4, 'day'), 'D MMM YYYY')}`;
    },
    preset    = {
        id      : 'rc-fortnight',
        base    : 'weekAndDay',
        headers : [
            { unit : 'week', align : 'start', renderer : weekTitle },
            { unit : 'day', align : 'start', dateFormat : 'ddd D' }
        ]
    };

/**
 * The repair plan: the centre's bays grouped by shop, the jobs on them over two working weeks. A Scheduler on the
 * Enterprise tier (formerly Scheduler Pro), which schedules with the engine: the steps of a work order are chained with
 * dependencies, so a step that moves takes the ones after it along.
 *
 * - A job's colour and icon say whether its parts are there when it starts (JobModel#readiness)
 * - A job can be dragged to another day or another bay of its shop
 * - A short job can be moved to the first date its parts are in, from its menu
 * - Weekends are left out of the time axis (`workingTime`), and are non-working in the project's calendar
 *
 * Learn more:
 * https://bryntum.com/docs/api/Scheduler/view/Scheduler
 * https://bryntum.com/docs/api/Scheduler/feature/Dependencies
 * https://bryntum.com/docs/api/Scheduler/feature/EventMenu
 * https://bryntum.com/docs/api/Scheduler/feature/EventDrag#config-validatorFn
 * https://bryntum.com/docs/api/Scheduler/feature/ResourceTimeRanges
 * https://bryntum.com/docs/api/Scheduler/view/TimelineBase#config-workingTime
 */
export default class RepairSchedule extends Scheduler {
    static $name = 'RepairSchedule';

    static type = 'repairschedule';

    static configurable = {
        // Formerly Scheduler Pro, schedules with the engine
        tier : 'enterprise',

        /**
         * `job => lines`, the part lines of a job with their readiness, for its tooltip
         * @config {Function}
         */
        partLines : null,

        /**
         * A phone: taller rows, and days wide enough to read
         * @prp {Boolean}
         */
        phone : false,

        /**
         * A tablet or a phone: a narrower bay column, so the days keep their width
         * @prp {Boolean}
         */
        compact : false,

        eventStyle                : 'tonal',
        rowHeight                 : 28,
        barMargin                 : 3,
        viewPreset                : preset,
        // The two weeks fill the width
        forceFit                  : true,
        // Monday to Friday
        workingTime               : { fromDay : 1, toDay : 6 },
        // A dragged job goes from day to day, as it will be placed
        snap                      : true,
        multiEventSelect          : false,
        zoomOnMouseWheel          : false,
        zoomOnTimeAxisDoubleClick : false,
        // Jobs come from the work orders, not drawn on the timeline
        autoCreate                : false,
        useInitialAnimation       : false,

        columns : [{
            text      : 'Bay',
            field     : 'name',
            width     : 230,
            sortable  : false,
            draggable : false,
            resizable : false
        }],

        features : {
            group          : { field : 'shop' },
            sort           : false,
            // The steps' order comes from the work orders: none is drawn by hand
            // The lines of the job under the pointer stand out from the others
            dependencies   : { allowCreate : false, highlightDependenciesOnEventHover : true },
            dependencyEdit : false,
            // A job stays in its shop: an engine is not assembled in the test cell
            eventDrag      : {
                validatorFn : ({ eventRecords : [job], newResource }) => ({
                    valid   : newResource.shop === job.resource.shop,
                    message : newResource.shop === job.resource.shop ? '' : `Not a bay of the ${job.resource.shop}`
                })
            },
            eventDragCreate    : false,
            eventResize        : false,
            scheduleMenu       : false,
            cellMenu           : false,
            cellEdit           : false,
            headerMenu         : false,
            timeAxisHeaderMenu : false,
            resourceTimeRanges : true,
            // The now line, with its tab in the header
            timeRanges         : { showHeaderElements : true, showCurrentTimeLine : false, enableResizing : false },
            eventMenu          : {
                items : {
                    deleteEvent   : false,
                    editEvent     : false,
                    copyEvent     : false,
                    cutEvent      : false,
                    unassignEvent : false,
                    splitEvent    : false,
                    toParts       : {
                        text   : 'Move to first date parts are in',
                        weight : 100,
                        onItem : 'up.onToPartsItem'
                    }
                },
                processItems({ eventRecord, items }) {
                    items.toParts.disabled = !(eventRecord.readiness === 'short' && eventRecord.availableFrom);
                }
            }
        }
    };

    construct(config) {
        const me = this;

        super.construct({
            ...config,
            features : {
                ...config.features,
                // Jobs are moved by dragging and from the menu, there is no editor.
                // Workaround for Bryntum 8.0: the Enterprise tier turns `taskEdit` on over a subclass's static
                // `features`, so it is turned off in the instance's config
                taskEdit     : false,
                eventTooltip : {
                    // Room for a part's name and when it is in, on one line
                    maxWidth : '30rem',
                    template : ({ eventRecord }) => jobTip(eventRecord, me.partLines?.(eventRecord) ?? [])
                }
            }
        });
    }

    // The bar: the readiness as an icon in its colour, the work order, the component and the step. What does not fit
    // is hidden by the bar's width in CSS (resources/plan.css)
    eventRenderer({ eventRecord : job, renderData }) {
        const { readiness } = job;

        renderData.eventColor = `var(--rc-${readiness})`;
        Object.assign(renderData.cls, { 'rc-job' : 1, 'rc-job-uses-part' : job.usesPickedPart });

        return [
            { tag : 'span', class : 'rc-job-icon', html : readinessIcon(readiness, true) },
            {
                tag      : 'span',
                class    : 'rc-job-text',
                children : [
                    { tag : 'span', class : 'rc-job-order', text : `${job.workOrder} · ` },
                    { tag : 'span', class : 'rc-job-component', text : `${job.component}, ` },
                    { tag : 'span', class : 'rc-job-step', text : job.step }
                ]
            }
        ];
    }

    // A finger needs taller rows, and days wide enough to read: the plan scrolls sideways
    updatePhone(phone) {
        const me = this;

        me.rowHeight = phone ? 48 : 28;
        me.forceFit = !phone;
        me.tickSize = phone ? 120 : 60;
        // The wider days start from the plan's first
        phone && me.isPainted && me.scrollToDate(me.startDate, { block : 'start' });
        me.features.timeRanges.showHeaderElements = !me.compact || phone;
    }

    updateCompact(compact) {
        this.columns.first.width = this.bayWidth;
        // On a tablet the days are too narrow for the now line's tab beside their names: the line alone marks the
        // time. A phone's days are wide again
        this.features.timeRanges.showHeaderElements = !compact || this.phone;
    }

    /**
     * The width of the bay column
     * @member {Number}
     */
    get bayWidth() {
        return this.compact ? 170 : 230;
    }

    onToPartsItem({ eventRecord }) {
        /**
         * A job is to be moved to the first date its parts are in
         * @event toParts
         * @param {JobModel} job
         */
        this.trigger('toParts', { job : eventRecord });
    }
}

// Registers the widget type, used as `type : 'repairschedule'`
RepairSchedule.initClass();
