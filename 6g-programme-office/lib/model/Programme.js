import { capexByQuarter, capexUntil, coverageSeries, dateReaching } from './Outcomes.js';

// The coverage the programme is steered by, percent of the population
export const coverageTarget = 50;

/**
 * The outcome of a plan: what the coverage and capex models (Outcomes.js) make of the dates in the Gantt's project.
 * Asked for the baseline, it reads each task's first baseline instead, so the plan a scenario is compared with is
 * the same calculation on the other set of dates.
 * @param {Object} options
 * @param {ProgrammeTask[]} options.tasks The project's leaf tasks
 * @param {Date} options.from The time axis
 * @param {Date} options.to
 * @param {Date} options.statusDate
 * @param {Boolean} [options.baseline] Read the baselines
 * @returns {Object} `{ coverage, fifty, capex, total, spent, launch }`, times in ms, money in million euro
 */
export function outcomeOf({ tasks, from, to, statusDate, baseline = false }) {
    const
        dates = task => (baseline ? task.measured : task),
        time  = date => date.getTime(),
        waves = tasks.filter(task => task.share).map(task => ({
            start     : time(dates(task).startDate),
            share     : task.share,
            onAirLag  : task.onAirLag,
            onAirSpan : task.onAirSpan,
            frost     : task.frost
        })),
        costs = tasks.filter(task => task.budget).map(task => ({
            start : time(dates(task).startDate),
            end   : time(dates(task).endDate),
            cost  : task.budget,
            // A season lost against the plan it is measured against is paid for once more
            extra : baseline ? 0 : task.remobilisation * Math.max(0, seasonsLost(task))
        })),
        capex = capexByQuarter(costs, from, to);

    return {
        coverage : coverageSeries(waves, from, to),
        fifty    : dateReaching(waves, coverageTarget, from, to),
        capex,
        total    : capex.reduce((sum, quarter) => sum + quarter.capex, 0),
        spent    : capexUntil(costs, time(statusDate)),
        launch   : time(dates(tasks.find(task => task.id === 'g5')).startDate)
    };
}

// Frost-free seasons between the start a task is measured against and its start: one a year
function seasonsLost(task) {
    return task.startDate.getFullYear() - task.measured.startDate.getFullYear();
}
