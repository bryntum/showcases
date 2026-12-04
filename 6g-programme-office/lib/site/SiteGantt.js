import { DateHelper, StringHelper } from '@bryntum/core-enterprise';
import { Gantt } from '@bryntum/gantt-enterprise';
// The TimeRanges feature is the Scheduler's, importing the package registers it
import '@bryntum/scheduler-enterprise';
import SiteTask from '../model/SiteTask.js';
import { statusIcon } from '../util/Icons.js';
import { dayDate } from '../util/Format.js';

const
    sameYear = (a, b) => a.getFullYear() === b.getFullYear(),
    // "Oct 27 – Jan 28", "7 – 14 Feb 30", "15 Jun 28"
    span     = task => {
        const
            { startDate } = task,
            // The last day worked, not the midnight after it
            last          = DateHelper.add(task.endDate, -1, 'day');

        if (task.milestone) {
            return DateHelper.format(startDate, 'D MMM YY');
        }

        if (last - startDate < 45 * 864e5) {
            return `${DateHelper.format(startDate, startDate.getMonth() === last.getMonth() ? 'D' : 'D MMM')} – ${DateHelper.format(last, 'D MMM YY')}`;
        }

        return `${DateHelper.format(startDate, sameYear(startDate, last) ? 'MMM' : 'MMM YY')} – ${DateHelper.format(last, 'MMM YY')}`;
    };

/**
 * A site's plan, a small read-only Gantt made from the template of the site's upgrade path (model/SitePlan.js). The
 * programme's licence award is in it as an external gate the radio install depends on, so the plan shows what the
 * site is waiting for. Each bar has its note beside it (Labels feature), the status date is a line of the
 * TimeRanges feature.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/view/Gantt
 * https://bryntum.com/docs/api/Gantt/feature/Labels
 * https://bryntum.com/docs/api/Gantt/model/ProjectModel#function-loadInlineData
 */
export default class SiteGantt extends Gantt {
    static $name = 'SiteGantt';

    static type = 'sitegantt';

    static configurable = {
        /**
         * The plan shown, `{ tasks, dependencies, statusDate }` (model/SitePlan.js)
         * @prp {Object}
         */
        plan : null,

        /**
         * `desktop`, `tablet` or `phone`: a phone keeps the task column alone
         * @prp {String}
         */
        size : 'desktop',

        cls                       : 'po-gantt po-site-gantt',
        rowHeight                 : 44,
        barMargin                 : 13,
        forceFit                  : true,
        // The time axis does not scroll, so a year's name stays at the start of its cell, over its quarters'
        stickyHeaders             : false,
        readOnly                  : true,
        zoomOnMouseWheel          : false,
        zoomOnTimeAxisDoubleClick : false,
        useInitialAnimation       : false,

        project : { taskModelClass : SiteTask, dependenciesCalendar : 'Project' },

        subGridConfigs : {
            locked : { width : 352 }
        },

        viewPreset : {
            id                : 'po-site',
            tickWidth         : 20,
            displayDateFormat : 'D MMM YYYY',
            shiftUnit         : 'year',
            timeResolution    : { unit : 'day', increment : 1 },
            headers           : [
                { unit : 'year', dateFormat : 'YYYY', align : 'start' },
                { unit : 'quarter', align : 'center', renderer : date => `Q${Math.floor(date.getMonth() / 3) + 1}` }
            ]
        },

        columns : [
            {
                type        : 'name',
                id          : 'name',
                text        : 'Task',
                flex        : 1,
                leafIconCls : null,
                sortable    : false,
                renderer    : ({ record }) => statusIcon(record.health) +
                    StringHelper.xss`<span class="po-task-name">${record.name}</span>`
            },
            { id : 'dates', text : 'Dates', width : 134, sortable : false, renderer : ({ record }) => (record.startDate && record.endDate ? span(record) : '') },
            {
                type     : 'percentdone',
                id       : 'done',
                text     : 'Done',
                width    : 52,
                align    : 'end',
                sortable : false,
                renderer : ({ record, value }) => (record.milestone ? '' : `${Math.round(value)}%`)
            }
        ],

        features : {
            baselines    : true,
            dependencies : { radius : 6 },
            projectLines : false,
            timeRanges   : { showHeaderElements : true, showCurrentTimeLine : false },
            // A step's note after its bar; a gate's before its diamond, clear of the line to what waits for it
            labels       : {
                after  : { renderer : ({ taskRecord }) => (taskRecord.milestone ? '' : taskRecord.note) },
                before : { renderer : ({ taskRecord }) => (taskRecord.milestone ? taskRecord.note : '') }
            },
            percentBar  : { allowResize : false },
            // The frame of the programme plan's tooltips (resources/tips.css): the step and when it is
            taskTooltip : {
                cls         : 'po-task-tip',
                textContent : false,
                template    : ({ taskRecord }) => StringHelper.xss`<div class="po-tip"><div class="po-tip-name">${taskRecord.name}</div>
                    <div class="po-tip-when"><strong>${taskRecord.milestone ? dayDate(taskRecord.startDate) :
                    `${dayDate(taskRecord.startDate)} – ${dayDate(taskRecord.endDate)}`}</strong></div></div>`
            },
            cellMenu           : false,
            headerMenu         : false,
            taskMenu           : false,
            timeAxisHeaderMenu : false,
            scheduleMenu       : false,
            sort               : false
        },

        // A gate is the programme's colour for gates, a step the rollout's
        taskRenderer({ taskRecord, renderData }) {
            renderData.wrapperCls.add(taskRecord.milestone ? 'po-ws-gate' : 'po-ws-rollout');
            renderData.wrapperCls.toggle('po-external', Boolean(taskRecord.external));
        }
    };

    updateSize(size, was) {
        const
            me    = this,
            phone = size === 'phone';

        if (!me.isPainted) {
            size !== 'desktop' && me.ion({ paint : () => me.updateSize(me.size, 'desktop'), once : true });
        }
        else if (was || size !== 'desktop') {
            // Stacked with the other cards the plan is as tall as its steps, and as wide as its card
            me.autoHeight = size !== 'desktop';
            me.width = size === 'desktop' ? null : '100%';
            me.subGrids.locked.width = phone ? 172 : 352;
            ['dates', 'done'].forEach(id => me.columns.getById(id).hidden = phone);
        }
    }

    async updatePlan(plan) {
        if (!plan) {
            return;
        }

        const
            me          = this,
            { project } = me;

        await project.loadInlineData({ tasks : plan.tasks, dependencies : plan.dependencies });
        // The plan as made is its baseline, the line under each bar
        project.taskStore.setBaseline(1);

        // The time axis: from the quarter of the first step, with room for the status date's tab, through the quarter
        // of the last
        me.setTimeSpan(
            DateHelper.startOf(new Date(Math.min(project.startDate, new Date(plan.statusDate) - 60 * 864e5)), 'quarter'),
            DateHelper.add(DateHelper.startOf(project.endDate, 'quarter'), 1, 'quarter')
        );
        me.features.timeRanges.store.data = [{
            id        : 'status',
            cls       : 'po-line-status',
            startDate : new Date(plan.statusDate),
            name      : `Status ${dayDate(plan.statusDate)}`
        }];
        /**
         * The plan was placed by the engine
         * @event planReady
         */
        me.trigger('planReady');
    }
}

// Registers the widget type, used as `type : 'sitegantt'`
SiteGantt.initClass();
