import StatusCell from './StatusCell.js';
import { dayDate } from '../util/Format.js';
import { readiness } from '../util/Icons.js';

// The sparkline's options by readiness, stable objects: the colours are set by setSparklineColors
const sparkline = Object.fromEntries(Object.keys(readiness).map(status => [status, {
    type        : 'line',
    strokeWidth : 1.5,
    marker      : { enabled : false },
    padding     : { top : 7, bottom : 7, left : 2, right : 2 }
}]));

/**
 * Sets the sparklines' colours, resolved from CSS: they are drawn on a canvas, which does not read custom properties
 * @param {Object} colors `{ ready, arriving, short }`
 */
export function setSparklineColors(colors) {
    Object.keys(sparkline).forEach(status => sparkline[status].stroke = colors[status]);
}

// A count typed in the grid: a whole number, at least `min`. The grid's row is not written here: the value is handed
// on (`onEdit`), and comes back in the rows worked out from it
const count = (min, onEdit) => ({
    type             : 'rightAligned',
    // The type's own class, which a `cellClass` replaces, and the mark of a cell that is typed in
    cellClass        : ['ag-right-aligned-cell', 'rc-editable'],
    editable         : ({ node }) => !node.group,
    cellEditor       : 'agNumberCellEditor',
    cellEditorParams : { min, precision : 0, step : 1 },
    valueSetter      : ({ data, colDef, oldValue, newValue }) => {
        Number.isInteger(newValue) && newValue >= min && newValue !== oldValue &&
            onEdit?.({ row : data, field : colDef.field, value : newValue });

        return false;
    }
});

// The columns left out when the rows are grouped by them: the group row names the job, or the part
export const groupedBy = {
    job  : { group : 'jobGroup', hidden : ['job'] },
    part : { group : 'partGroup', hidden : ['part', 'description'] }
};

/**
 * The parts grid's columns: a row is a part a job needs. The first two, hidden, group the rows by job or by part.
 * @param {Object} [options]
 * @param {Boolean} [options.phone] The columns of a phone
 * @param {Function} [options.onEdit] Called with `{ row, field, value }` when a count is typed in a cell
 * @returns {Object[]} AG Grid column definitions
 *
 * Learn more:
 * https://www.ag-grid.com/javascript-data-grid/grouping-group-rows/
 * https://www.ag-grid.com/javascript-data-grid/row-height/#auto-row-height
 * https://www.ag-grid.com/javascript-data-grid/sparklines-overview/
 * https://www.ag-grid.com/javascript-data-grid/cell-editing/
 * https://www.ag-grid.com/javascript-data-grid/value-setters/
 * https://www.ag-grid.com/javascript-data-grid/component-cell-renderer/
 */
export function partsColumns({ phone = false, onEdit } = {}) {
    return [
        { colId : 'jobGroup', field : 'job', headerName : 'Job', rowGroup : true, hide : true },
        {
            colId       : 'partGroup',
            headerName  : 'Part',
            valueGetter : ({ data }) => data && `${data.part} · ${data.description}`,
            hide        : true
        },
        { colId : 'part', field : 'part', headerName : 'Part no.', width : 98, cellClass : 'rc-part-id' },
        {
            colId      : 'description',
            field      : 'description',
            headerName : 'Description',
            flex       : 1,
            minWidth   : 116,
            tooltip    : true,
            // On a phone a long description takes a second line, and the row its height
            wrapText   : phone,
            autoHeight : phone,
            cellClass  : 'rc-part-description'
        },
        { colId : 'job', field : 'job', headerName : 'Job', flex : 1, minWidth : 150, hide : true },
        { colId : 'needed', field : 'needed', headerName : phone ? 'Qty' : 'Needed', width : phone ? 56 : 70, ...count(1, onEdit) },
        { colId : 'onHand', field : 'onHand', headerName : 'On hand', width : 78, ...count(0, onEdit) },
        {
            colId          : 'inbound',
            field          : 'inbound',
            headerName     : 'Inbound',
            width          : 108,
            valueFormatter : ({ value }) => (value ? dayDate(value) : '')
        },
        { colId : 'supplier', field : 'supplier', headerName : 'Supplier', width : 104 },
        {
            colId        : 'status',
            field        : 'status',
            headerName   : 'Status',
            width        : 146,
            cellRenderer : StatusCell,
            // What the cell says is the status and how many are missing
            equals       : () => false,
            comparator   : (a, b) => readiness[a].rank - readiness[b].rank
        },
        {
            colId              : 'trend',
            field              : 'trend',
            headerName         : 'Stock trend',
            width              : 96,
            sortable           : false,
            cellRenderer       : 'agSparklineCellRenderer',
            cellRendererParams : ({ data }) => ({ sparklineOptions : sparkline[data?.partStatus ?? 'ready'] })
        }
    ];
}
