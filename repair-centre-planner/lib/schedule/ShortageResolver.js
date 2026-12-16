// More jobs than this are never short at once in the plan; a guard against a plan that cannot be resolved
const maxMoves = 40;

/**
 * Moves a job to a date by its constraint, so the engine places it and what depends on it
 * @param {JobModel} job
 * @param {Date} date
 * @returns {Promise} Resolves when the engine has placed the plan
 */
export function moveJob(job, date) {
    job.set({ constraintType : 'startnoearlierthan', constraintDate : date });

    return job.project.commitAsync();
}

/**
 * Moves every job that starts before its parts are in to the first date they are, the earliest job first. One at a
 * time: a job that moves leaves its parts to the jobs before it and pushes the steps after it, so the stock is
 * worked out again before the next. A job no order on the way covers stays where it is.
 * @param {Object} options
 * @param {Core.data.Store} options.eventStore The jobs
 * @param {Function} options.reproject Works the parts' stock out again and writes each job's readiness
 * @returns {Promise} Resolves when the last job has been placed
 */
export async function resolveShortages({ eventStore, reproject }) {
    for (let moves = 0; moves < maxMoves; moves++) {
        const [job] = eventStore.query(job => job.readiness === 'short' && job.availableFrom)
            .sort((a, b) => a.startDate - b.startDate);

        if (!job) {
            break;
        }

        await moveJob(job, job.availableFrom);
        reproject();
    }
}
