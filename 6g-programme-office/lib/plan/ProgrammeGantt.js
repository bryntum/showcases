import { Gantt } from '@bryntum/gantt-enterprise';
// The TimeRanges feature is the Scheduler's, importing the package registers it
import '@bryntum/scheduler-enterprise';
import OutcomeStrips from '../feature/OutcomeStrips.js';
import '../feature/Scenario.js';
import '../feature/LivePreview.js';
import { planColumns } from './PlanColumns.js';
import TaskTip from './TaskTip.js';
import { dayDate, monthYear, slip } from '../util/Format.js';

const
    // The time axis presets: years over quarters, then the two outcome strips
    year    = { unit : 'year', dateFormat : 'YYYY', align : 'start' },
    // By the size of the app (ProgrammeApp#size): the rows, the bars' margin, the locked columns' width and the columns
    // that give way. A touch screen gets taller rows; a phone keeps the task alone
    sizes   = {
        desktop : { rowHeight : 30, barMargin : 8, locked : 354, hidden : [] },
        tablet  : { rowHeight : 32, barMargin : 9, locked : 296, hidden : ['owner'] },
        phone   : { rowHeight : 34, barMargin : 10, locked : 166, hidden : ['owner', 'done'] }
    },
    presets = {
        quarters : [year, { unit : 'quarter', align : 'start', renderer : date => `Q${Math.floor(date.getMonth() / 3) + 1}` }],
        // On a phone: the years alone, the row under them left to the status date's tab
        phone    : [{ unit : 'year', dateFormat : '’YY', align : 'center' }, { unit : 'quarter', increment : 2, renderer : () => '' }]
    };

/**
 * The programme plan, a Gantt of three groups: the external gates (milestones the operator does not control), the
 * workstreams and the rollout waves. The scheduling engine places everything from durations, dependencies,
 * constraints and calendars; moving a gate moves what depends on it.
 *
 * - The time axis fits the plan's six years to the width (`forceFit`), in quarters
 * - The critical path, percent done and rounded dependency lines are the features' own
 *   drawing, coloured through CSS variables (resources/plan.css)
 * - Wave 4 is on the `north` calendar: TaskNonWorkingTime hatches the ground frost on its row
 * - The status date and the date the coverage reaches its target are lines of the TimeRanges feature
 * - The coverage and capex charts under the time axis are {@link OutcomeStrips}
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/view/Gantt
 * https://bryntum.com/docs/api/Gantt/feature/CriticalPaths
 * https://bryntum.com/docs/api/Gantt/feature/TaskNonWorkingTime
 * https://bryntum.com/docs/api/Scheduler/feature/TimeRanges
 */
export default class ProgrammeGantt extends Gantt {
    static $name = 'ProgrammeGantt';

    static type = 'programmegantt';

    static configurable = {
        /**
         * `desktop`, `tablet` or `phone`: the density of the rows and the columns shown
         * @prp {String}
         */
        size : 'desktop',

        /**
         * A what-if scenario is open: the bars that did not move are dimmed, the milestones name their slip
         * @prp {Boolean}
         */
        scenario : false,

        /**
         * The gate at risk that can be moved pulses, to say where the what-if starts. From the start for a few
         * seconds (resources/plan.css), or until the gate is pointed at or pressed
         * @prp {Boolean}
         */
        nudge : true,

        /**
         * The outcome of the plan and of the plan it is measured against, `{ plan, measured }` (Programme.js)
         * @prp {Object}
         */
        outcomes : null,

        cls                       : 'po-gantt',
        rowHeight                 : 30,
        // A 14px bar in a 30px row
        barMargin                 : 8,
        // A dragged gate moves a month at a time, as its date does
        snap                      : true,
        // The whole programme at a glance: the time axis fills the width, no horizontal scroll
        forceFit                  : true,
        // The time axis does not scroll, so a year's name stays at the start of its cell, over its quarters'
        stickyHeaders             : false,
        zoomOnMouseWheel          : false,
        zoomOnTimeAxisDoubleClick : false,
        useInitialAnimation       : false,
        readOnly                  : false,

        subGridConfigs : {
            locked : { width : 354 }
        },

        features : {
            criticalPaths      : { disabled : false },
            dependencies       : { radius : 6, allowCreate : false },
            // The status date and the date the coverage reaches its target are time ranges (updateOutcomes); the
            // project's start and end, which ProjectLines would draw too, are the edges of the time axis here
            projectLines       : false,
            timeRanges         : { showHeaderElements : true, showCurrentTimeLine : false },
            // Ground frost on the rows of the tasks whose calendar has it, at any zoom
            taskNonWorkingTime : { maxTimeAxisUnit : 'year' },
            outcomeStrips      : true,
            // Moving a gate opens a what-if scenario (feature/Scenario.js); a task's length is not what is asked
            scenario           : true,
            // The charts, the figures and the grid follow a gate while it is dragged
            livePreview        : true,
            taskResize         : false,
            // The plan changes by moving its dates, not its structure
            cellEdit           : false,
            rowReorder         : false,
            taskCopyPaste      : false,
            taskDragCreate     : false,
            taskMenu           : false,
            cellMenu           : false,
            headerMenu         : false,
            timeAxisHeaderMenu : false,
            scheduleMenu       : false,
            sort               : false,
            percentBar         : { allowResize : false }
        }
    };

    construct(config) {
        const me = this;

        super.construct({
            ...config,
            taskRenderer : data => me.renderBar(data),
            features     : {
                ...config.features,
                // A gate names its month after it, or before it where the time axis ends
                labels : {
                    after  : { renderer : ({ taskRecord }) => me.milestoneLabel(taskRecord, false) },
                    before : { renderer : ({ taskRecord }) => me.milestoneLabel(taskRecord, true) }
                },
                // What the tooltips say is TaskTip's; `textContent : false` gives it the rich tooltip's frame
                taskTooltip : { cls : 'po-task-tip', textContent : false, template : ({ taskRecord }) => me.tip.html(taskRecord) },
                // No tooltip on a drag: the scenario bar says how far the gate has moved, and nothing covers the charts
                taskDrag    : { showTooltip : false }
            },
            columns    : planColumns(() => me.features?.outcomeStrips),
            viewPreset : me.constructor.preset('quarters', () => me.features?.outcomeStrips)
        });

        me.tip = new TaskTip(me);
        // The pulse has run its course, or its gate has been found
        me.element.addEventListener('animationend', ({ animationName }) => animationName === 'po-nudge' && me.endNudge());
        me.on({
            taskMouseOver : ({ taskRecord }) => me.endNudge(taskRecord),
            taskClick     : ({ taskRecord }) => me.endNudge(taskRecord),
            scenarioOpen  : () => me.endNudge()
        });
    }

    // Ends the pulse, for a task only if it is the one that pulses. Returns nothing: `false` would veto the event
    endNudge(task) {
        if (!task || this.isNudged(task)) {
            this.nudge = false;
        }
    }

    updateNudge(nudge) {
        this.element.classList.toggle('po-nudging', nudge);
    }

    // The gate the what-if is about: one that can be moved and is at risk
    isNudged(task) {
        return task.status === 'risk' && this.features.scenario.canMove(task);
    }

    doDestroy() {
        this.tip.destroy();
        super.doDestroy();
    }

    // A view preset: its two date rows (`quarters`, or `phone`), then the strips
    static preset(name, feature) {
        return {
            id                : `po-${name}`,
            tickWidth         : 20,
            displayDateFormat : 'D MMM YYYY',
            shiftUnit         : 'year',
            timeResolution    : { unit : 'month', increment : 1 },
            headers           : [...presets[name], ...OutcomeStrips.headers(feature, {
                unit      : presets[name][1].unit,
                increment : presets[name][1].increment ?? 1
            })]
        };
    }

    // Years over quarters; on a phone the years alone
    applyPreset() {
        const me = this;

        me.viewPreset = me.constructor.preset(me.size === 'phone' ? 'phone' : 'quarters', () => me.features.outcomeStrips);
    }

    updateSize(size, was) {
        const
            me                                       = this,
            { rowHeight, barMargin, locked, hidden } = sizes[size];

        // Desktop from the start is how the Gantt is configured
        if (!was && size === 'desktop') {
            return;
        }

        // The columns, the sub grid and the time axis are there once the Gantt is painted
        if (!me.isPainted) {
            me.ion({ paint : () => me.updateSize(me.size, 'desktop'), once : true });

            return;
        }

        me.element.classList.toggle('po-gantt-phone', size === 'phone');
        me.rowHeight = rowHeight;
        me.barMargin = barMargin;
        // Stacked with the other cards the plan is as tall as its rows, the page scrolls
        me.autoHeight = size !== 'desktop';
        // As tall as its rows, a Gantt is as wide as its columns unless told
        me.width = size === 'desktop' ? null : '100%';
        me.subGrids.locked.width = locked;
        ['owner', 'done'].forEach(id => me.columns.getById(id).hidden = hidden.includes(id));

        if (size === 'phone' || was === 'phone') {
            me.applyPreset();
            // The status date's tab says "Now" on a phone, the gates lose their labels
            me.outcomes && me.updateOutcomes(me.outcomes);
            me.refreshRows();
        }
    }

    updateScenario(scenario) {
        const me = this;

        me.element.classList.toggle('po-scenario', scenario);
        // The bars read the scenario when they are drawn
        me.isPainted && me.refreshRows();
    }

    updateOutcomes(outcomes) {
        if (!outcomes) {
            return;
        }

        const
            me             = this,
            { statusDate } = me.project,
            { fifty }      = outcomes.plan;

        const
            { scenario } = me,
            was          = outcomes.measured.fifty,
            line         = (id, cls, time, name = '') => time && { id, cls, startDate : new Date(time), name };

        const live = me.features.livePreview?.isLive;

        me.features.outcomeStrips.show(outcomes);
        // Workaround: a change to the time ranges is drawn with a transition, and the Gantt then waits for the
        // animations in all of its element and redraws every dependency when they end. While a drag is followed
        // that is 10 ms a step. TimeRanges draws without the transition when refreshes are suspended, and nothing
        // else is held back in between, so there is nothing to refresh when they resume
        live && me.suspendRefresh();
        // Lines through the strips and the rows. The store takes the new set and redraws what changed
        me.features.timeRanges.store.data = [
            line('status', 'po-line-status', statusDate, me.size === 'phone' ? 'Now' : `Status ${dayDate(statusDate)}`),
            // In a scenario the plan's date stays as a dashed line, and the distance between the two is named
            scenario && line('fifty-plan', 'po-line-fifty-plan', was),
            line('fifty', scenario ? 'po-line-fifty po-line-late' : 'po-line-fifty', fifty),
            scenario && was && fifty && fifty !== was && {
                ...line('fifty-slip', 'po-dimension', Math.min(was, fifty)),
                endDate : new Date(Math.max(was, fifty))
            }
        ].filter(Boolean);
        live && me.resumeRefresh(false);
    }

    /**
     * The bars: coloured by workstream, and while a scenario is open the ones that did not move step back
     * @param {Object} data
     * @param {ProgrammeTask} data.taskRecord
     * @param {Object} data.renderData
     */
    renderBar({ taskRecord, renderData }) {
        if (taskRecord.workstream) {
            renderData.wrapperCls.add(`po-ws-${taskRecord.workstream}`);
        }

        renderData.wrapperCls.toggle('po-external', Boolean(taskRecord.external));
        renderData.wrapperCls.toggle('po-nudge', this.isNudged(taskRecord));
        // In a scenario what moved stands out, the rest steps back
        renderData.wrapperCls.toggle('po-unmoved', this.scenario && !taskRecord.slipDays);
        renderData.wrapperCls.toggle('po-moved', this.scenario && Boolean(taskRecord.slipDays));
    }

    // A milestone names its month, and in a scenario how far it moved
    milestoneLabel(task, before) {
        const
            { startDate, endDate } = this,
            // Before the gate in the last eighth of the time axis, where a label after it would be cut, and where a
            // dependency line leaves the gate from its side, which the label would be in the way of
            atEnd                  = (task.startDate - startDate) / (endDate - startDate) > 0.875 ||
                task.successors.some(dependency => !dependency.fromSide);

        // On a phone the diamonds stand alone: their dates are in the tooltip
        if (!task.milestone || !task.startDate || before !== atEnd || this.size === 'phone') {
            return '';
        }

        return monthYear(task.startDate) + (this.scenario && task.slipDays ? ` · ${slip(task.slipDays)}` : '');
    }
}

// Registers the widget type, used as `type : 'programmegantt'`
ProgrammeGantt.initClass();
