import { StringHelper } from '@bryntum/core-enterprise';
import { statusIcon } from '../util/Icons.js';
import { count } from '../util/Format.js';

/**
 * The plan's columns: the task with its status, its owner as an avatar and its progress
 * @param {Function} strips Returns the Gantt's OutcomeStrips feature, whose legends are the task column's header
 * @returns {Object[]} Column configs
 *
 * Learn more:
 * https://bryntum.com/docs/api/Gantt/column/NameColumn
 * https://bryntum.com/docs/api/Gantt/column/ResourceAssignmentColumn#config-showAvatars
 * https://bryntum.com/docs/api/Gantt/column/PercentDoneColumn
 */
export function planColumns(strips) {
    return [
        {
            type           : 'name',
            id             : 'name',
            text           : 'Task',
            flex           : 1,
            minWidth       : 200,
            // The status icon is the leaf's icon
            leafIconCls    : null,
            editor         : false,
            sortable       : false,
            headerRenderer : () => strips()?.labelHtml ?? 'Task',
            renderer       : renderTask
        },
        {
            type        : 'resourceassignment',
            id          : 'owner',
            text        : 'Owner',
            width       : 48,
            align       : 'center',
            editor      : false,
            sortable    : false,
            showAvatars : true
        },
        {
            type     : 'percentdone',
            id       : 'done',
            text     : 'Done',
            width    : 52,
            align    : 'end',
            editor   : false,
            sortable : false,
            // A gate is passed or not, a task has its share done
            renderer : ({ record, value }) => (record.isParent ? '' : record.milestone ?
                (value >= 100 ? 'Done' : '') : `${Math.round(value)}%`)
        }
    ];
}

// A group names its rows and counts them; a task has its status as an icon with a label, a wave its sites
function renderTask({ record }) {
    if (record.isParent) {
        const total = record.children.reduce((sum, task) => sum + (task.sites ?? 0), 0);

        return StringHelper.xss`<span class="po-group-name">${record.name} · ${total ? `${count(total)} sites` : record.children.length}</span>`;
    }

    return statusIcon(record.status) + StringHelper.xss`<span class="po-task-name">${record.name}</span>` +
        (record.sites ? `<span class="po-task-sites">${count(record.sites)}</span>` : '');
}
