import { dayMs, money } from '../util/Format.js';

// A figure's place before the plan is worked out: as tall as a figure, with nothing to read
const blank = '\u00a0';

/**
 * The key figures before the plan is worked out: their tiles with their labels, so nothing moves when the figures
 * arrive
 * @returns {Object[]} `{ id, value, label, note, cls }`
 */
export function blankKpis() {
    return kpis({ projection : { lines : new Map(), jobs : new Map() }, rushFreight : 0, workOrders : [] })
        .map(figure => ({ ...figure, value : blank, cls : '' }));
}

/**
 * The key figures of a plan, from the projected stock and the jobs' dates
 * @param {Object} options
 * @param {Object} options.projection What PartsLedger#project returns
 * @param {Number} options.rushFreight The rush freight of the orders brought forward
 * @param {Object[]} options.workOrders `{ end, promised }` in ms: the end of the last step and the day promised
 * @returns {Object[]} `{ id, value, label, note, cls }`
 */
export function kpis({ projection, rushFreight, workOrders }) {
    const
        lines   = [...projection.lines.values()],
        short   = lines.filter(line => line.status === 'short').length,
        blocked = [...projection.jobs.values()].filter(job => job.status === 'short').length,
        // A component promised for a day is due when that day ends
        late    = workOrders.reduce((sum, { end, promised }) =>
            sum + Math.max(0, Math.ceil((end - (promised + dayMs)) / dayMs)), 0);

    return [
        {
            id    : 'availability',
            value : `${(lines.length ? (1 - short / lines.length) * 100 : 100).toFixed(1)}%`,
            label : 'Parts availability',
            note  : 'part lines ready at job start'
        },
        {
            id    : 'blocked',
            value : String(blocked),
            label : 'Jobs blocked by parts',
            note  : 'start before their parts arrive',
            cls   : blocked ? 'rc-kpi-alert' : ''
        },
        {
            id    : 'late',
            value : String(late),
            label : 'Machine-down days at risk',
            note  : 'past the promised return date',
            cls   : late ? 'rc-kpi-alert' : ''
        },
        {
            id    : 'rush',
            value : money(rushFreight),
            label : 'Rush freight',
            note  : 'orders brought forward'
        }
    ];
}
