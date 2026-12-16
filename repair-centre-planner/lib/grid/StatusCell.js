import { readiness, readinessIcon } from '../util/Icons.js';

/**
 * The readiness of a part line: its icon and what it says, an AG Grid cell renderer component. It keeps its
 * element: when the plan changes the line's readiness, the icon and the text in it are changed (`refresh`), the cell
 * is not made again.
 *
 * Learn more:
 * https://www.ag-grid.com/javascript-data-grid/component-cell-renderer/
 */
export default class StatusCell {
    init(params) {
        const me = this;

        me.element = Object.assign(document.createElement('span'), { className : 'rc-line-status' });
        me.iconElement = me.element.appendChild(document.createElement('span'));
        me.textElement = me.element.appendChild(document.createElement('span'));
        me.refresh(params);
    }

    getGui() {
        return this.element;
    }

    refresh({ data }) {
        const
            me   = this,
            text = data.status === 'short' ? `Short by ${data.shortBy}` : readiness[data.status].label;

        if (data.status !== me.status) {
            me.status = data.status;
            me.element.dataset.status = data.status;
            me.iconElement.innerHTML = readinessIcon(data.status);
        }

        if (text !== me.text) {
            me.textElement.textContent = me.text = text;
        }

        return true;
    }
}
