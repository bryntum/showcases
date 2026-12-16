/**
 * The showcase's icons as inline SVG in `currentColor`: Phosphor Regular, one weight throughout. Each SVG is imported
 * `?raw`, so the bundle holds these and no others.
 */
import checkCircle from '@phosphor-icons/core/assets/regular/check-circle.svg?raw';
import truck from '@phosphor-icons/core/assets/regular/truck.svg?raw';
import warning from '@phosphor-icons/core/assets/regular/warning.svg?raw';

const icons = { checkCircle, truck, warning };

/**
 * The readiness of a job or of one of its part lines: never told by colour alone, each has its own icon and words
 */
export const readiness = {
    ready    : { icon : 'checkCircle', label : 'Parts ready', rank : 0 },
    arriving : { icon : 'truck', label : 'Arriving in time', rank : 1 },
    short    : { icon : 'warning', label : 'Short at start', rank : 2 }
};

/**
 * The icon of a readiness, in its colour. Decorative where words say the same beside it, labelled where it stands
 * alone (a job's bar)
 * @param {String} status `ready`, `arriving` or `short`
 * @param {Boolean} [labelled] `true` to have the icon read out
 * @returns {String} HTML
 */
export function readinessIcon(status, labelled = false) {
    const
        { icon, label } = readiness[status],
        aria            = labelled ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';

    return `<span class="rc-icon rc-status rc-status-${status}" ${aria}>${icons[icon]}</span>`;
}
