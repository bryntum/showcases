import { DomHelper, StringHelper } from '@bryntum/core-enterprise';
import { statusIcon } from '../util/Icons.js';
import { flag } from '../util/Flags.js';
import { count, slip } from '../util/Format.js';

// The columns shown at each width of the grid: in the side card, on a phone, on a tablet, and where there is room
// for all
export const columnSets = {
    compact : ['id', 'municipality', 'permit', 'history', 'readiness'],
    phone   : ['id', 'municipality', 'permit', 'history', 'readiness'],
    tablet  : ['id', 'municipality', 'type', 'upgradePath', 'permit', 'crew', 'history', 'readiness'],
    full    : ['id', 'municipality', 'type', 'upgradePath', 'permit', 'backhaul', 'crew', 'history', 'readiness']
};

// The permit column's width with its label, and as its icon alone (on a phone, and beside a scenario's slip)
export const
    permitFull = 94,
    permitIcon = 36;

const
    // A site this ready is drawn in the brand colour, under it in grey
    lowReadiness = 40,
    text         = value => StringHelper.encodeHtml(value ?? ''),
    // The sparkline's options by readiness, two stable objects: the colours are set by setSparklineColors
    sparkline    = {
        ready : { type : 'line', strokeWidth : 1.5, marker : { enabled : false }, padding : { top : 7, bottom : 7, left : 2 } },
        low   : { type : 'line', strokeWidth : 1.5, marker : { enabled : false }, padding : { top : 7, bottom : 7, left : 2 } }
    };

/**
 * Sets the sparklines' colours, resolved from CSS: they are drawn on a canvas, which does not read custom properties
 * @param {Object} colors `{ ready, low }`
 */
export function setSparklineColors({ ready, low }) {
    sparkline.ready.stroke = ready;
    sparkline.low.stroke   = low;
}

/**
 * The portfolio's columns. The first, hidden, groups the rows by region and wave
 * @param {Object} options
 * @param {Function} options.crewAvatars `crew id => HTMLElement`, the crew's members as stacked avatars
 * @returns {Object[]} AG Grid column definitions
 *
 * Learn more:
 * https://www.ag-grid.com/javascript-data-grid/grouping-group-rows/
 * https://www.ag-grid.com/javascript-data-grid/sparklines-overview/
 * https://www.ag-grid.com/javascript-data-grid/component-cell-renderer/
 */
export function siteColumns({ crewAvatars, columnSet = 'compact' }) {
    const columns = [
        {
            colId       : 'group',
            headerName  : 'Region and wave',
            valueGetter : ({ data }) => data && `${data.region} · Wave ${data.wave}`,
            rowGroup    : true,
            hide        : true
        },
        { colId : 'id', field : 'id', headerName : 'Site ID', width : 96, sort : 'asc', cellClass : 'po-site-id' },
        {
            colId        : 'municipality',
            field        : 'municipality',
            headerName   : 'Municipality',
            flex         : 1,
            minWidth     : 84,
            cellRenderer : ({ data, value, context }) => (['full', 'tablet'].includes(context.columnSet) ? flag(data.country) : '') + text(value)
        },
        { colId : 'type', field : 'type', headerName : 'Type', width : 96 },
        {
            colId        : 'upgradePath',
            field        : 'upgradePath',
            headerName   : 'Upgrade path',
            width        : 138,
            cellRenderer : ({ value }) => `<span class="po-chip-soft">${text(value)}</span>`
        },
        {
            colId             : 'permit',
            field             : 'permit',
            headerName        : 'Permit',
            // Where the permit is its icon alone there is no room for its title
            headerValueGetter : ({ context }) => (context.columnSet === 'phone' || context.slips ? '' : 'Permit'),
            width             : permitFull,
            // The status as an icon with a label, never by colour alone; on a phone the icon carries the label
            cellRenderer      : ({ data, value, context }) => `<span class="po-permit">${statusIcon(data.permitStatus)}${
                context.columnSet === 'phone' || context.slips ? '' : text(shortPermit(value))}</span>`
        },
        { colId : 'backhaul', field : 'backhaul', headerName : 'Backhaul', width : 124 },
        {
            colId        : 'crew',
            field        : 'crew',
            headerName   : 'Crew',
            width        : 118,
            cellClass    : 'po-crew',
            cellRenderer : ({ value }) => {
                const element = DomHelper.createElement({ class : 'po-crew-cell', children : [crewAvatars(value)] });

                element.append(value);

                return element;
            }
        },
        {
            colId          : 'slip',
            headerName     : 'Slip',
            width          : 66,
            hide           : true,
            cellClass      : 'po-slip',
            // The slip of the site's wave, while a what-if scenario is open
            valueGetter    : ({ data, context }) => data && (context.slips?.[data.wave] ?? 0),
            valueFormatter : ({ value }) => (value ? slip(value) : '')
        },
        {
            colId              : 'history',
            field              : 'history',
            // The readiness' title is over the figure beside the sparkline
            headerName         : '',
            // Drawn up to its figure; wider where every column is shown
            width              : columnSet === 'full' ? 132 : 78,
            sortable           : false,
            cellRenderer       : 'agSparklineCellRenderer',
            cellRendererParams : ({ data }) => ({
                sparklineOptions : data?.readiness < lowReadiness ? sparkline.low : sparkline.ready
            })
        },
        {
            colId          : 'readiness',
            field          : 'readiness',
            headerName     : 'Readiness',
            // As wide as its figure, so the history beside it ends at the figure; the title is wider and runs out
            // over the history's empty header (resources/side.css)
            width          : 56,
            type           : 'rightAligned',
            aggFunc        : 'avg',
            cellClass      : ['ag-right-aligned-cell', 'po-readiness'],
            valueFormatter : ({ value }) => (value == null ? '' : `${Math.round(value?.value ?? value)}%`)
        }
    ];

    // The grid is created with the columns of its set, so it is not laid out twice
    columns.forEach(column => {
        if (!['group', 'slip'].includes(column.colId)) {
            column.hide = !columnSets[columnSet].includes(column.colId);
        }
    });
    columns.find(column => column.colId === 'permit').width = columnSet === 'phone' ? permitIcon : permitFull;

    return columns;
}

// "Not required" is "Not req." where the column is narrow
function shortPermit(permit) {
    return permit === 'Not required' ? 'Not req.' : permit.startsWith('Overdue') ? 'Overdue' : permit;
}

/**
 * A group row: the country's flag, the region and wave, its number of sites and, at the end, the average readiness;
 * while a scenario is open, the wave's slip
 * @param {Object} params AG Grid's group row renderer params
 * @returns {String} HTML
 */
export function renderGroup({ node, context }) {
    const
        { data }  = node.allLeafChildren[0],
        readiness = node.aggData?.readiness,
        days      = context.slips?.[data.wave];

    return `<span class="po-group">${flag(data.country)}<b>${text(node.key)}</b>
        <span class="po-group-count">${count(node.allChildrenCount)}</span>
        ${days ? `<span class="po-late-chip">${data.north ? '+1 season' : slip(days)}</span>` : ''}
        <span class="po-group-readiness">${Math.round(readiness?.value ?? readiness ?? 0)}%</span></span>`;
}
