import { TaskModel } from '@bryntum/gantt-enterprise';
import { dayMs } from './Outcomes.js';

// A task this many days behind its baseline is late; the approved baseline is within a week of the plan
const lateAfterDays = 30;

/**
 * A row of the programme plan: an external gate (a milestone the operator does not control), a workstream or a rollout
 * wave. The dates are the scheduling engine's, worked out from the durations, dependencies, constraints and calendars
 * of data/programme.json. The first baseline is the plan the task is measured against: the approved baseline, and the
 * plan of record while a what-if scenario is open (see Scenario).
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/model/TaskModel
 * https://bryntum.com/docs/api/Gantt/model/TaskModel#field-baselines
 */
export default class ProgrammeTask extends TaskModel {
    static $name = 'ProgrammeTask';

    static fields = [
        // `gate`, `spectrum`, `vendor`, `core`, `trial` or `rollout`: the colour of the bar (resources/plan.css)
        'workstream',
        // The name in a word or two, where a tooltip lists what a task holds up
        'short',
        // On the three parents: `gates`, `streams` or `waves`
        'group',
        // `ok` or `risk`, as reported by the owner; late is worked out from the dates
        { name : 'health', defaultValue : 'ok' },
        // A date set by someone else: a standards body, the regulator, the device makers
        { name : 'external', type : 'boolean' },
        // Placed by the coverage model, not by the engine (the 50% milestone)
        { name : 'derived', type : 'boolean' },
        // Rollout waves: the wave's number and, from the site portfolio, its number of sites
        { name : 'wave', type : 'number', defaultValue : null },
        { name : 'sites', type : 'number', defaultValue : null, persist : false },
        // Million euro, spread evenly over the task; and what a wave pays again when it loses a season
        // (`cost` is the engine's own field, worked out from resource rates)
        { name : 'budget', type : 'number', defaultValue : 0 },
        { name : 'remobilisation', type : 'number', defaultValue : 0 },
        // Rollout waves, for the coverage model (Outcomes.js)
        { name : 'share', type : 'number', defaultValue : 0 },
        { name : 'onAirLag', type : 'number', defaultValue : 0 },
        { name : 'onAirSpan', type : 'number', defaultValue : 0 }
    ];

    /**
     * The task's dates in the plan it is measured against
     * @returns {Object} `{ startDate, endDate }`
     */
    get measured() {
        return this.baselines.first ?? this;
    }

    /**
     * Days behind the plan it is measured against: a milestone's date, a task's end
     * @returns {Number}
     */
    get slipDays() {
        const { measured } = this;

        return this.endDate && measured.endDate ? Math.round((this.endDate - measured.endDate) / dayMs) : 0;
    }

    // Stops for the ground frost
    get frost() {
        return this.calendar?.id === 'north';
    }

    /**
     * `done`, `late`, `risk` or `ok`
     * @returns {String}
     */
    get status() {
        return this.percentDone >= 100 ? 'done' : this.slipDays > lateAfterDays ? 'late' : this.health;
    }
}
