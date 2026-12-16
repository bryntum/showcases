/**
 * The rows of the parts grid and of a job's tooltip: one for each part a job needs, with its readiness in the plan
 * @param {Object} options
 * @param {JobModel[]} options.jobs
 * @param {Map} options.parts The catalogue by part id (PartsLedger#parts)
 * @param {Object} options.projection What PartsLedger#project returns
 * @returns {Object[]}
 */
export function partRows({ jobs, parts, projection }) {
    return jobs.flatMap(job => job.parts.map(({ part : partId, qty }) => {
        const
            id      = lineId(job, partId),
            part    = parts.get(partId),
            line    = projection.lines.get(id),
            stocked = projection.parts.get(partId);

        return {
            id,
            jobId       : job.id,
            job         : job.title,
            part        : partId,
            description : part.description,
            supplier    : part.supplier,
            needed      : qty,
            onHand      : part.onHand,
            inbound     : line.inbound,
            status      : line.status,
            shortBy     : line.shortBy,
            // The part's stock at the end of each working day, in the colour of its worst line
            trend       : stocked.days.map(day => day.stock),
            partStatus  : stocked.status
        };
    }));
}

const urgency = { short : 0, arriving : 1, ready : 2 };

/**
 * The rows in the order the grid opens with: the jobs short of a part first, then the ones whose parts are on their
 * way, and within a job its worst line first. The grid's groups are in the order of its rows
 * @param {Object[]} rows What partRows returns
 * @returns {Object[]}
 */
export function byUrgency(rows) {
    const worst = new Map();

    rows.forEach(({ jobId, status }) => worst.set(jobId, Math.min(worst.get(jobId) ?? 2, urgency[status])));

    return rows.toSorted((a, b) => worst.get(a.jobId) - worst.get(b.jobId) || a.jobId.localeCompare(b.jobId) ||
        urgency[a.status] - urgency[b.status]);
}

/**
 * What the jobs need, for PartsLedger#project
 * @param {JobModel[]} jobs
 * @param {Map} [moved] `{ start }` in ms by job id, for the jobs counted on another day than they are planned
 * @returns {Object[]} `{ id, jobId, part, qty, date }`
 */
export function demands(jobs, moved) {
    return jobs.flatMap(job => job.parts.map(({ part, qty }) => ({
        id    : lineId(job, part),
        jobId : job.id,
        part,
        qty,
        date  : moved?.get(job.id)?.start ?? job.startDate.getTime()
    })));
}

function lineId(job, part) {
    return `${job.id}:${part}`;
}
