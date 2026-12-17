import { GlobalEvents, Panel } from '@bryntum/core-enterprise';
import { createGrid } from 'ag-grid-community';
import { agTheme } from '../grid/AgGridSetup.js';
import { groupedBy, partsColumns, setSparklineColors } from '../grid/PartsColumns.js';
import { byUrgency } from '../parts/PartRows.js';
import { cssColors } from '../util/CssColors.js';
import { readiness } from '../util/Icons.js';

/**
 * The parts the jobs need: a Bryntum Panel hosting an AG Grid with a row for each part of each job, grouped by job or
 * by part. Picking a job in the plan narrows the grid to it (an external filter); picking a row picks its part.
 * The quantity needed and the stock on hand are typed in their cells.
 * When the plan changes, the rows are updated in a transaction: the cells whose values changed are refreshed, no row
 * is made again.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Panel
 * https://www.ag-grid.com/javascript-data-grid/grouping-group-rows/
 * https://www.ag-grid.com/javascript-data-grid/filter-external/
 * https://www.ag-grid.com/javascript-data-grid/data-update-transactions/
 */
export default class PartsCard extends Panel {
    static $name = 'PartsCard';

    static type = 'partscard';

    static configurable = {
        /**
         * The part lines (parts/PartRows.js). The first set makes the grid, later ones update its rows
         * @prp {Object[]}
         */
        rows : null,

        /**
         * The job the grid is narrowed to, `{ id, name }`; `null` for every job
         * @prp {Object|null}
         */
        job : null,

        /**
         * `job` or `part`: what the rows are grouped by
         * @prp {String}
         */
        groupBy : 'job',

        /**
         * A phone: taller rows and the columns that fit
         * @prp {Boolean}
         */
        phone : false,

        /**
         * A tablet: the supplier is left out, so the columns fit
         * @prp {Boolean}
         */
        tablet : false,

        title  : 'Parts',
        cls    : 'rc-card rc-parts',
        layout : 'fit',

        // AG Grid's own DOM goes in this widget's element
        items : {
            grid : { type : 'widget', cls : 'rc-parts-grid' }
        },

        strips : {
            tools : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'rc-card-tools',
                // The tools wrap where they do not fit, rather than going into a menu
                overflow : null,
                items    : {
                    // The job the grid is narrowed to; pressing it shows every job again
                    jobChip : {
                        type      : 'button',
                        cls       : 'rc-chip',
                        icon      : 'b-icon-remove',
                        iconAlign : 'end',
                        hidden    : true,
                        tooltip   : 'Show the parts of every job',
                        onClick   : 'up.onJobClick'
                    },
                    fill  : '->',
                    label : { type : 'widget', cls : 'rc-tool-label', html : 'Group by' },
                    group : {
                        type        : 'buttongroup',
                        cls         : 'rc-segments',
                        ariaLabel   : 'Group by',
                        rendition   : 'padded',
                        toggleGroup : true,
                        items       : {
                            byJob  : { text : 'Job', groupBy : 'job', pressed : true },
                            byPart : { text : 'Part', groupBy : 'part' }
                        },
                        onToggle : 'up.onGroupToggle'
                    }
                }
            }
        }
    };

    updateRows(rows, was) {
        const me = this;

        if (!rows) {
            return;
        }

        if (was) {
            const
                before    = new Map(was.map(row => [row.id, row.partStatus])),
                recolored = rows.filter(row => before.get(row.id) !== row.partStatus);

            me.gridApi.applyTransaction({ update : rows });
            // Workaround for AG Grid 36.3: the sparkline cell renderer keeps the options it was made with, and a
            // forced refresh of its cell does not apply new ones. The few rows whose part changed readiness are
            // drawn again, so their sparkline takes its new colour
            recolored.length && me.gridApi.redrawRows({
                rowNodes : recolored.map(row => me.gridApi.getRowNode(row.id))
            });
            return;
        }

        me.applySparklineColors();

        me.gridApi = createGrid(me.widgetMap.grid.element, {
            theme                                : agTheme,
            // The jobs that need attention are at the top when the grid opens. It keeps that order as the plan
            // changes, so no row moves under the reader
            rowData                              : byUrgency(rows),
            rowHeight                            : me.phone ? 44 : undefined,
            getRowId                             : ({ data }) => data.id,
            // Nothing in the grid is animated: a row that is filtered, sorted, grouped or opened is in its place at once
            animateRows                          : false,
            columnDefs                           : me.columnDefs,
            // A count is typed after one click, and kept when the pointer goes elsewhere
            singleClickEdit                      : true,
            stopEditingWhenCellsLoseFocus        : true,
            defaultColDef                        : { sortable : true, resizable : false, suppressMovable : true },
            // Full width group rows, all open
            groupDisplayType                     : 'groupRows',
            groupDefaultExpanded                 : -1,
            // The columns the rows were grouped by stay hidden when the grouping changes
            suppressGroupChangesColumnVisibility : true,
            suppressAggFuncInHeader              : true,
            // Only a cell whose text is cut has a tooltip
            tooltipShowMode                      : 'whenTruncated',
            tooltipShowDelay                     : 300,
            rowSelection                         : { mode : 'singleRow', checkboxes : false, enableClickSelection : true },
            isExternalFilterPresent              : () => Boolean(me.job),
            doesExternalFilterPass               : ({ data }) => data.jobId === me.job.id,
            onSelectionChanged                   : () => me.onSelectionChanged()
        });
        me.syncColumns();

        // The sparklines are drawn on a canvas, which does not follow the page's colour scheme by itself
        me.detachTheme = GlobalEvents.on({ theme : () => me.onColorScheme() });
        me.media = matchMedia('(prefers-color-scheme: dark)');
        me.media.onchange = () => me.onColorScheme();
    }

    // The columns, for a phone or not. A count typed in one is told to whoever owns the data
    get columnDefs() {
        return partsColumns({
            phone  : this.phone,
            /**
             * A count was typed in a cell: the quantity a job needs of a part, or the part's stock on hand
             * @event lineEdit
             * @param {Object} row The part line
             * @param {String} field `needed` or `onHand`
             * @param {Number} value
             */
            onEdit : edit => this.trigger('lineEdit', edit)
        });
    }

    doDestroy() {
        this.detachTheme?.();
        this.media && (this.media.onchange = null);
        this.gridApi?.destroy();
        super.doDestroy();
    }

    /**
     * Takes the pick away from the row picked, if any
     */
    clearPick() {
        this.gridApi?.deselectAll();
    }

    updateJob(job) {
        const chip = this.widgetMap.jobChip;

        chip.hidden = !job;
        job && (chip.text = job.name);
        this.gridApi?.onFilterChanged();
    }

    updateGroupBy() {
        this.syncColumns();
    }

    updateTablet() {
        this.syncColumns();
    }

    updatePhone(phone) {
        const { gridApi } = this;

        if (gridApi) {
            // The description wraps on a phone, a column definition
            gridApi.setGridOption('columnDefs', this.columnDefs);
            gridApi.setGridOption('rowHeight', phone ? 44 : undefined);
            gridApi.resetRowHeights();
            this.syncColumns();
        }
    }

    // The rows' group and the columns shown with it: the group row names the job or the part, so its own columns are
    // left out. A phone shows the part's description, how many are needed and the status
    syncColumns() {
        const
            { gridApi, groupBy, phone, tablet } = this,
            { group, hidden }                   = groupedBy[groupBy],
            narrow                              = phone ? ['part', 'onHand', 'inbound', 'supplier', 'trend'] :
                tablet ? ['supplier'] : [];

        if (gridApi) {
            const all = ['part', 'description', 'job', 'needed', 'onHand', 'inbound', 'supplier', 'status', 'trend'];

            gridApi.setRowGroupColumns([group]);
            gridApi.setColumnsVisible(all.filter(column => !hidden.includes(column) && !narrow.includes(column)), true);
            gridApi.setColumnsVisible([...hidden, ...narrow], false);
        }
    }

    applySparklineColors() {
        const
            statuses = Object.keys(readiness),
            colors   = cssColors(this.element, statuses.map(status => `--rc-${status}`));

        setSparklineColors(Object.fromEntries(statuses.map((status, index) => [status, colors[index]])));
    }

    // Workaround for AG Grid 36.3: as in updateRows, a sparkline takes new options only when its row is drawn again
    onColorScheme() {
        this.applySparklineColors();
        this.gridApi.redrawRows();
    }

    onSelectionChanged() {
        const [row] = this.gridApi.getSelectedRows();

        /**
         * A part line was picked, or the pick was taken away
         * @event partPick
         * @param {String|null} part The part's id
         */
        this.trigger('partPick', { part : row?.part ?? null });
    }

    onJobClick() {
        /**
         * The grid is to show every job again
         * @event jobClear
         */
        this.trigger('jobClear');
    }

    onGroupToggle({ source, pressed }) {
        if (pressed) {
            this.groupBy = source.groupBy;
        }
    }
}

// Registers the widget type, used as `type : 'partscard'`
PartsCard.initClass();
