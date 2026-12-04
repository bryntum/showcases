/**
 * The outcome models of the programme, plain functions of the plan's dates: the population coverage over time and the
 * capex per quarter. They read nothing but what they are given, so the plan of record and a what-if scenario are the
 * same call with different dates, and every figure on the screen follows from the Gantt's project.
 *
 * - **Coverage:** each rollout wave carries a share of the Nordic population. Its sites come on air evenly over
 *   `onAirSpan` days, from `onAirLag` days after the wave starts; a wave on the north calendar makes no progress
 *   during ground frost
 * - **Capex:** each task's cost is spread evenly over the days it spans. A wave pushed past a frost season pays its
 *   remobilisation cost once more, in the quarter it starts
 */
export const dayMs = 864e5;

const
    // Ground frost in the north: November to April (the `north` calendar of data/programme.json)
    isFrost = time => {
        const month = new Date(time).getMonth();

        return month >= 10 || month <= 3;
    },
    // Days between two times in which a wave works, all of them unless it stops for the frost
    workedDays = (from, to, frost) => {
        if (to <= from) {
            return 0;
        }
        if (!frost) {
            return (to - from) / dayMs;
        }

        let days = 0;

        for (let time = from; time < to; time += dayMs) {
            days += isFrost(time) ? 0 : 1;
        }

        return days;
    };

/**
 * @typedef {Object} Wave
 * @property {Number} start When the wave starts, ms
 * @property {Number} share Percent of the population its sites cover
 * @property {Number} onAirLag Days from the start to the first site on air
 * @property {Number} onAirSpan Working days from the first to the last site on air
 * @property {Boolean} [frost] No progress from November to April
 */

/**
 * Percent of the population covered at a time
 * @param {Wave[]} waves
 * @param {Number} time ms
 * @returns {Number}
 */
export function coverageAt(waves, time) {
    return waves.reduce((sum, { start, share, onAirLag, onAirSpan, frost }) => {
        const done = workedDays(start + onAirLag * dayMs, time, frost) / onAirSpan;

        return sum + share * Math.min(1, Math.max(0, done));
    }, 0);
}

/**
 * The coverage at the start of every month of a time span
 * @param {Wave[]} waves
 * @param {Date} from
 * @param {Date} to
 * @returns {Object[]} `{ time, coverage }`
 */
export function coverageSeries(waves, from, to) {
    const points = [];

    for (const date = new Date(from); date <= to; date.setMonth(date.getMonth() + 1)) {
        points.push({ time : date.getTime(), coverage : coverageAt(waves, date.getTime()) });
    }

    return points;
}

/**
 * The first day the coverage reaches a target
 * @param {Wave[]} waves
 * @param {Number} target Percent
 * @param {Date} from
 * @param {Date} to
 * @returns {Number|null} ms, `null` when it is not reached in the span
 */
export function dateReaching(waves, target, from, to) {
    for (let time = from.getTime(); time <= to.getTime(); time += dayMs) {
        if (coverageAt(waves, time) >= target) {
            return time;
        }
    }

    return null;
}

/**
 * The first day of the quarter a time is in
 * @param {Number} time ms
 * @returns {Number} ms
 */
export function quarterStart(time) {
    const date = new Date(time);

    return new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3, 1).getTime();
}

/**
 * The capex of each quarter of a time span, in million euro
 * @param {Object[]} costs `{ start, end, cost, extra }` in ms and million euro; `extra` is paid in the first quarter
 * @param {Date} from
 * @param {Date} to
 * @returns {Object[]} `{ time, end, capex }`, `time` the quarter's first day
 */
export function capexByQuarter(costs, from, to) {
    const quarters = [];

    for (const date = new Date(quarterStart(from.getTime())); date < to; date.setMonth(date.getMonth() + 3)) {
        const
            time = date.getTime(),
            end  = new Date(date.getFullYear(), date.getMonth() + 3, 1).getTime();

        quarters.push({
            time,
            end,
            capex : costs.reduce((sum, { start, end : taskEnd, cost, extra = 0 }) => {
                const overlap = Math.max(0, Math.min(end, taskEnd) - Math.max(time, start));

                return sum + cost * overlap / (taskEnd - start) + (start >= time && start < end ? extra : 0);
            }, 0)
        });
    }

    return quarters;
}

/**
 * The capex spent before a date, in million euro
 * @param {Object[]} costs See capexByQuarter
 * @param {Number} time ms
 * @returns {Number}
 */
export function capexUntil(costs, time) {
    return costs.reduce((sum, { start, end, cost }) =>
        sum + cost * Math.min(1, Math.max(0, (time - start) / (end - start))), 0);
}
