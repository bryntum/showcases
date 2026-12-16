import { StringHelper } from '@bryntum/core-enterprise';
import { dayDate } from '../util/Format.js';
import { readinessIcon } from '../util/Icons.js';

// What a part line says about itself
const lineNote = ({ status, shortBy, inbound }) => (status === 'short' ?
    `Short by ${shortBy}${inbound ? `, in ${dayDate(inbound)}` : ''}` :
    status === 'arriving' ? `In ${dayDate(inbound)}` : 'In stock');

/**
 * A job's tooltip: the work order and what it is done on, the day it is promised and its part lines with their
 * readiness. Drawn once each time the tooltip shows.
 * @param {JobModel} job
 * @param {Object[]} lines The job's part lines, `{ description, needed, status, shortBy, inbound }`
 * @returns {String} HTML
 */
export function jobTip(job, lines) {
    const rows = lines.map(line => StringHelper.xss`<li class="rc-tip-line">` + readinessIcon(line.status) +
        StringHelper.xss`<span class="rc-tip-part">${line.needed} × ${line.description}</span>
            <span class="rc-tip-note">${lineNote(line)}</span></li>`).join('');

    return StringHelper.xss`<div class="rc-tip">
        <div class="rc-tip-title">${job.title}</div>
        <div class="rc-tip-sub">${job.machine} · ${job.customer}</div>
        <div class="rc-tip-sub">Promised ${dayDate(job.promised)}</div>` +
        (rows ? `<ul class="rc-tip-lines">${rows}</ul>` : '<div class="rc-tip-sub">No parts needed</div>') + '</div>';
}
