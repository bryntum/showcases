import { Gantt } from '@bryntum/gantt-enterprise';
// The TimeRanges feature is the Scheduler's, importing the package registers it
import '@bryntum/scheduler-enterprise';
import OutcomeStrips from '../feature/OutcomeStrips.js';
import { planColumns } from './PlanColumns.js';
import { dayDate, monthYear, slip } from '../util/Format.js';

const
    // The time axis presets: years over quarters, or years over half-years, then the two outcome strips
    year    = { unit : 'year', dateFormat : 'YYYY', align : 'start' },
    presets = {
        quarters : [year, { unit : 'quarter', align : 'center', renderer : date => `Q${Math.floor(date.getMonth() / 3) + 1}` }],
        years    : [year, {
            unit      : 'quarter',
            increment : 2,
            align     : 'center',
            renderer  : date => `H${date.getMonth() < 6 ? 1 : 2}`
        }]
    };

/**
 * The programme plan, a Gantt of three groups: the external gates (milestones the operator does not control), the
 * workstreams and the rollout waves. The scheduling engine places everything from durations, dependencies,
 * constraints and calendars; moving a gate moves what depends on it.
 *
 * - The time axis fits the plan's six years to the width (`forceFit`), in quarters or half-years
 * - Baselines under the bars, the critical path, percent done and rounded dependency lines are the features' own
 *   drawing, coloured through CSS variables (resources/plan.css)
 * - Wave 4 is on the `north` calendar: TaskNonWorkingTime hatches the ground frost on its row
 * - The status date and the date the coverage reaches its target are lines of the TimeRanges feature
 * - The coverage and capex charts under the time axis are {@link OutcomeStrips}
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/view/Gantt
 * https://bryntum.com/docs/api/Gantt/feature/Baselines
 * https://bryntum.com/docs/api/Gantt/feature/CriticalPaths
 * https://bryntum.com/docs/api/Gantt/feature/TaskNonWorkingTime
 * https://bryntum.com/docs/api/Scheduler/feature/TimeRanges
 */
export default class ProgrammeGantt extends Gantt {
    static $name = 'ProgrammeGantt';

    static type = 'programmegantt';

    static configurable = {
        /**
         * `quarters` or `years`: the time axis' lower row
         * @prp {String}
         */
        zoom : 'quarters',

        /**
         * A what-if scenario is open: the bars that did not move are dimmed, the milestones name their slip
         * @prp {Boolean}
         */
        scenario : false,

        /**
         * The outcome of the plan and of the plan it is measured against, `{ plan, measured }` (Programme.js)
         * @prp {Object}
         */
        outcomes : null,

        cls                       : 'po-gantt',
        rowHeight                 : 26,
        // A 14px bar, the baseline under it in the margin
        barMargin                 : 6,
        // The whole programme at a glance: the time axis fills the width, no horizontal scroll
        forceFit                  : true,
        zoomOnMouseWheel          : false,
        zoomOnTimeAxisDoubleClick : false,
        useInitialAnimation       : false,
        readOnly                  : false,

        subGridConfigs : {
            locked : { width : 336 }
        },

        features : {
            baselines          : true,
            criticalPaths      : { disabled : false },
            dependencies       : { radius : 6, allowCreate : false },
            // The status date and the date the coverage reaches its target are time ranges (updateOutcomes); the
            // project's start and end, which ProjectLines would draw too, are the edges of the time axis here
            projectLines       : false,
            timeRanges         : { showHeaderElements : true, showCurrentTimeLine : false },
            // Ground frost on the rows of the tasks whose calendar has it, at any zoom
            taskNonWorkingTime : { maxTimeAxisUnit : 'year' },
            outcomeStrips      : true,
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
                labels : { after : { renderer : ({ taskRecord }) => me.milestoneLabel(taskRecord) } }
            },
            columns    : planColumns(() => me.features?.outcomeStrips),
            viewPreset : me.constructor.preset(config.zoom ?? 'quarters', () => me.features?.outcomeStrips)
        });
    }

    // The view preset of a zoom: its two date rows, then the strips
    static preset(zoom, feature) {
        return {
            id                : `po-${zoom}`,
            tickWidth         : 20,
            displayDateFormat : 'D MMM YYYY',
            shiftUnit         : 'year',
            timeResolution    : { unit : 'day', increment : 1 },
            headers           : [...presets[zoom], ...OutcomeStrips.headers(feature, {
                unit      : presets[zoom][1].unit,
                increment : presets[zoom][1].increment ?? 1
            })]
        };
    }

    updateZoom(zoom, was) {
        if (was) {
            this.viewPreset = this.constructor.preset(zoom, () => this.features.outcomeStrips);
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

        me.features.outcomeStrips.show(outcomes);
        // Lines through the strips and the rows. The store takes the new set and redraws what changed
        me.features.timeRanges.store.data = [
            { id : 'status', cls : 'po-line-status', startDate : statusDate, name : `Status ${dayDate(statusDate)}` },
            fifty && { id : 'fifty', cls : 'po-line-fifty', startDate : new Date(fifty), name : '' }
        ].filter(Boolean);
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
        renderData.wrapperCls.toggle('po-unmoved', this.scenario && !taskRecord.slipDays);
    }

    // A milestone names its month, and in a scenario how far it moved
    milestoneLabel(task) {
        if (!task.milestone || !task.startDate) {
            return '';
        }

        return monthYear(task.startDate) + (this.scenario && task.slipDays ? ` · ${slip(task.slipDays)}` : '');
    }
}

// Registers the widget type, used as `type : 'programmegantt'`
ProgrammeGantt.initClass();
