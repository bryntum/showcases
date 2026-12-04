/**
 * The showcase's icons as inline SVG in `currentColor`: Phosphor Regular, one weight throughout. Each SVG is imported
 * `?raw`, so the bundle holds these and no others.
 */
import arrowUndo from '@phosphor-icons/core/assets/regular/arrow-u-up-left.svg?raw';
import check from '@phosphor-icons/core/assets/regular/check.svg?raw';
import checkCircle from '@phosphor-icons/core/assets/regular/check-circle.svg?raw';
import clock from '@phosphor-icons/core/assets/regular/clock.svg?raw';
import dotsCircle from '@phosphor-icons/core/assets/regular/dots-three-circle.svg?raw';
import flask from '@phosphor-icons/core/assets/regular/flask.svg?raw';
import prohibit from '@phosphor-icons/core/assets/regular/prohibit.svg?raw';
import warning from '@phosphor-icons/core/assets/regular/warning.svg?raw';

const
    icons    = { arrowUndo, check, checkCircle, clock, dotsCircle, flask, prohibit, warning },
    // A status is never told by colour alone: each has its own icon shape and a label
    statuses = {
        ok      : { icon : 'checkCircle', label : 'On track' },
        done    : { icon : 'checkCircle', label : 'Done' },
        risk    : { icon : 'warning', label : 'At risk' },
        late    : { icon : 'clock', label : 'Late' },
        pending : { icon : 'dotsCircle', label : 'Pending' },
        blocked : { icon : 'prohibit', label : 'Blocked' }
    };

/**
 * An icon, decorative unless it is given a label
 * @param {String} name
 * @param {String} [cls] Extra CSS classes
 * @param {String} [label] Read out and shown as the native tooltip
 * @returns {String} HTML
 */
export function icon(name, cls = '', label) {
    const aria = label ? `role="img" aria-label="${label}" title="${label}"` : 'aria-hidden="true"';

    return `<span class="po-icon ${cls}" ${aria}>${icons[name]}</span>`;
}

/**
 * The icon of a status, in the status colour and labelled
 * @param {String} status `ok`, `done`, `risk`, `late`, `pending` or `blocked`
 * @returns {String} HTML
 */
export function statusIcon(status) {
    const { icon : name, label } = statuses[status] ?? statuses.ok;

    return icon(name, `po-status po-status-${status}`, label);
}

/**
 * A status in words
 * @param {String} status
 * @returns {String}
 */
export function statusLabel(status) {
    return (statuses[status] ?? statuses.ok).label;
}
