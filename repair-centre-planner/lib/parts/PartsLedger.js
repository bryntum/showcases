import { dayMs } from '../util/Format.js';

const
    rank  = { ready : 0, arriving : 1, short : 2 },
    worst = (a, b) => (rank[a] >= rank[b] ? a : b);

/**
 * The stock of every part over the plan: what is on hand, what the orders on the way bring and what the jobs take
 * when they start. From those it tells, for every part line of every job, whether the parts are there at the start.
 * It reads plain properties and gives plain data back: it knows nothing of the Scheduler, the grid or the chart.
 *
 * Stock is given first come, first served: a job starting earlier takes its parts before one starting later.
 */
export default class PartsLedger {
    /**
     * @param {Object} options
     * @param {Object[]} options.parts The catalogue, `{ id, description, supplier, onHand, safetyStock }`: objects or
     * records, read anew for each projection
     * @param {Number[]} options.days The working days of the plan, each the ms of its start
     */
    constructor({ parts, days }) {
        this.parts = new Map(parts.map(part => [part.id, part]));
        this.days = days;
    }

    //region The projection

    /**
     * Works the stock out for a plan
     * @param {Object[]} demands What the jobs need, `{ id, jobId, part, qty, date }` with `date` the ms of the job's
     * start
     * @param {Object[]} inbound The orders on the way, `{ part, qty, eta }` with `eta` the ms of the day it comes in
     * @returns {Object} `{ lines, jobs, parts }`, each a Map by id:
     * - a line `{ status, shortBy, availableFrom, inbound }`
     * - a job `{ status, availableFrom, short }`, `short` its short lines
     * - a part `{ status, days }`, `days` the stock at the end of each working day with what came in and went out
     */
    project(demands, inbound) {
        const
            me     = this,
            lines  = new Map(),
            jobs   = new Map(),
            parts  = new Map(),
            byPart = Map.groupBy(demands, demand => demand.part);

        me.parts.forEach((part, partId) => {
            const
                orders = inbound.filter(order => order.part === partId).sort((a, b) => a.eta - b.eta),
                needs  = (byPart.get(partId) ?? []).sort((a, b) => a.date - b.date || (a.id < b.id ? -1 : 1));
            let
                taken  = 0,
                status = 'ready';

            needs.forEach(need => {
                taken += need.qty;

                const line = me.line(part, orders, need, taken);

                lines.set(need.id, line);
                status = worst(status, line.status);
                me.addToJob(jobs, need, line);
            });

            parts.set(partId, { status, days : me.stockByDay(part, orders, needs) });
        });

        return { lines, jobs, parts };
    }

    // One part line: `taken` is what this job and the ones starting before it take of the part
    line(part, orders, need, taken) {
        const
            { onHand } = part,
            // The order that brings the stock up to what is taken, and what has come in when the job starts
            covering   = this.covering(orders, taken - onHand),
            received   = orders.reduce((sum, order) => sum + (order.eta <= need.date ? order.qty : 0), 0),
            missing    = taken - onHand - received;

        if (onHand >= taken) {
            return { status : 'ready', shortBy : 0, availableFrom : null, inbound : null };
        }

        if (missing <= 0) {
            return { status : 'arriving', shortBy : 0, availableFrom : null, inbound : covering?.eta ?? null };
        }

        return {
            status        : 'short',
            shortBy       : Math.min(need.qty, missing),
            availableFrom : covering?.eta ?? null,
            // The order that covers it, else the last one on the way
            inbound       : (covering ?? orders.at(-1))?.eta ?? null
        };
    }

    // The first order with which the orders so far bring `quantity`
    covering(orders, quantity) {
        let sum = 0;

        return orders.find(order => (sum += order.qty) >= quantity);
    }

    // A job is as ready as its worst line, and can start when the last of its short parts is in
    addToJob(jobs, need, line) {
        const job = jobs.get(need.jobId) ?? { status : 'ready', availableFrom : 0, short : [] };

        job.status = worst(job.status, line.status);

        if (line.status === 'short') {
            job.short.push({ part : need.part, shortBy : line.shortBy, availableFrom : line.availableFrom });
            // No order covers one of its parts: no date to move it to
            job.availableFrom = job.availableFrom === null || line.availableFrom === null ?
                null : Math.max(job.availableFrom, line.availableFrom);
        }

        jobs.set(need.jobId, job);
    }

    // The stock at the end of each working day. What comes in or goes out on a weekend counts on the working day before
    stockByDay(part, orders, needs) {
        const
            { days } = this,
            dayOf    = date => Math.max(0, days.findLastIndex(day => day <= date)),
            flows    = days.map(day => ({ time : day, received : 0, taken : 0 }));
        let stock = part.onHand;

        orders.forEach(order => order.eta < days.at(-1) + dayMs && (flows[dayOf(order.eta)].received += order.qty));
        needs.forEach(need => need.date < days.at(-1) + dayMs && (flows[dayOf(need.date)].taken += need.qty));

        return flows.map(flow => ({ ...flow, stock : stock += flow.received - flow.taken }));
    }

    //endregion
}
