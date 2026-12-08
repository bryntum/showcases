import { AvatarRendering, DomHelper, GlobalEvents, Panel } from '@bryntum/core-enterprise';
import { createGrid } from 'ag-grid-community';
import { agTheme } from '../grid/AgGridSetup.js';
import GroupRow from '../grid/GroupRow.js';
import { columnSets, permitFull, permitIcon, setSparklineColors, siteColumns } from '../grid/SiteColumns.js';
import { cssColor } from '../chart/HostedChart.js';
import { face } from '../util/Faces.js';
import { count } from '../util/Format.js';

/**
 * The site portfolio: a Bryntum Panel hosting an AG Grid of every site, grouped by region and wave. The header holds
 * the number of sites shown and "Open site"; the body is AG Grid's own DOM. The grid is filtered from
 * outside (a wave picked in the plan, a region picked on the map, the sites a scenario moves) by an external filter,
 * and shows the columns that fit its width.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Panel
 * https://www.ag-grid.com/javascript-data-grid/grouping-group-rows/
 * https://www.ag-grid.com/javascript-data-grid/filter-external/
 */
export default class SitePortfolio extends Panel {
    static $name = 'SitePortfolio';

    static type = 'siteportfolio';

    static configurable = {
        /**
         * The sites (model/Sites.js), set once
         * @config {Object[]}
         */
        sites : null,

        // The crews and their members, `{ crews, people }` of data/network.json
        network : null,

        /**
         * What the grid is narrowed to: `{ wave, region }`, either or neither
         * @prp {Object}
         */
        filter : null,

        /**
         * While a what-if scenario is open, the days each wave slips, `{ [wave] : days }`; `null` otherwise
         * @prp {Object|null}
         */
        slips : null,

        /**
         * A gate is being dragged and the slips are those of the plan as it would be. The rows shown stay as they
         * are until the drag ends: filtering every site again as a wave starts or stops slipping takes several
         * frames
         * @config {Boolean}
         */
        live : false,

        /**
         * `compact`, `phone`, `tablet` or `full`: the columns shown (grid/SiteColumns.js)
         * @prp {String}
         */
        columnSet : 'compact',

        /**
         * The rows' height in px; `null` for the theme's (grid/AgGridSetup.js). Taller on a touch screen
         * @prp {Number|null}
         */
        rowHeight : null,

        /**
         * The grid of every site, not the side card's: several sites can be selected
         * @config {Boolean}
         */
        everySite : false,

        /**
         * The id of the site selected from the start
         * @config {String}
         */
        firstSite : null,

        title  : 'Site portfolio',
        cls    : 'po-card po-portfolio',
        layout : 'fit',

        // AG Grid's own DOM goes in this widget's element
        items : {
            grid : { type : 'widget', cls : 'po-portfolio-grid' }
        },

        strips : {
            tools : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'po-card-tools',
                // The tools wrap where they do not fit (responsive.css), rather than going into a menu
                overflow : null,
                items    : {
                    // In a scenario: only the sites it moves, with their number
                    affected : {
                        type       : 'button',
                        cls        : 'po-late-note',
                        hidden     : true,
                        toggleable : true,
                        pressed    : true,
                        tooltip    : 'Show only the sites the scenario moves',
                        onToggle   : 'up.onAffectedToggle'
                    },
                    count : { type : 'widget', cls : 'po-card-count' },
                    open  : {
                        type      : 'button',
                        cls       : 'po-open-site',
                        text      : 'Open site',
                        icon      : 'b-icon-next',
                        iconAlign : 'end',
                        disabled  : true,
                        onClick   : 'up.onOpenClick'
                    }
                }
            }
        }
    };

    updateSites(sites) {
        const
            me      = this,
            context = { columnSet : me.columnSet, slips : me.slips };

        me.applySparklineColors();

        me.gridApi = createGrid(me.widgetMap.grid.element, {
            theme      : agTheme,
            rowData    : sites,
            context,
            rowHeight  : me.rowHeight ?? undefined,
            getRowId   : ({ data }) => data.id,
            columnDefs : siteColumns({
                crewAvatars : crew => me.crewAvatars(crew),
                columnSet   : me.columnSet
            }),
            defaultColDef           : { sortable : true, resizable : false, suppressMovable : true },
            // Full width group rows, the capitals' first two open
            groupDisplayType        : 'groupRows',
            groupRowRendererParams  : { innerRenderer : GroupRow, suppressCount : true },
            isGroupOpenByDefault    : ({ rowNode }) => me.openGroups.has(rowNode.key),
            suppressAggFuncInHeader : true,
            rowSelection            : me.selection(),
            isExternalFilterPresent : () => Boolean(me.filter?.wave || me.filter?.region || me.slips),
            doesExternalFilterPass  : ({ data }) => me.passes(data),
            onSelectionChanged      : () => me.onSelectionChanged(),
            onFilterChanged         : () => me.showCount(),
            onFirstDataRendered     : () => me.showCount()
        });
        me.context = context;
        me.selectFirstSite();

        // The sparklines are drawn on a canvas, redrawn in the colours of the new mode
        me.detachTheme = GlobalEvents.on({ theme : () => me.onColorScheme() });
        me.media = matchMedia('(prefers-color-scheme: dark)');
        me.media.onchange = () => me.onColorScheme();
    }

    // A site is selected from the start, so "Open site" has somewhere to go. Right when the grid is made, its rows
    // already in place, so its first paint is at that site and not at the top, then moved
    selectFirstSite() {
        const
            { gridApi } = this,
            node        = gridApi.getRowNode(this.firstSite) ?? gridApi.getDisplayedRowAtIndex(1);

        node?.setSelected(true);
        node && gridApi.ensureNodeVisible(node, 'middle');
    }

    // The groups open from the start: the first of the capitals, as in the design
    openGroups = new Set(['Stockholm–Mälardalen · Wave 1', 'Østlandet · Wave 1']);

    doDestroy() {
        this.detachTheme?.();
        this.media && (this.media.onchange = null);
        this.gridApi?.destroy();
        super.doDestroy();
    }

    // A site passes when it is in the wave and region picked and, in a scenario, when its wave slips. A scenario in
    // which nothing slips yet, as when a gate has just been picked up, keeps every site: emptying the grid to fill
    // it again a moment later costs it every row
    passes(site) {
        const { filter, slips } = this;

        return (!filter?.wave || site.wave === filter.wave) && (!filter?.region || site.region === filter.region) &&
            (!slips || !this.widgetMap.affected.pressed || !this.anySlips || Boolean(slips[site.wave]));
    }

    updateFilter() {
        this.gridApi?.onFilterChanged();
    }

    // The drag ended: the rows are those of the waves that slip now
    updateLive(live) {
        if (!live && this.unfiltered) {
            this.filterRows();
        }
    }

    // Has the grid work out which rows to show. Not while a gate is dragged (the `live` config): then it is owed,
    // and done when the drag ends
    filterRows() {
        const me = this;

        me.unfiltered = me.live;

        if (me.live) {
            // What the grid's `filterChanged` would have brought up to date
            me.showCount();
        }
        else {
            me.gridApi?.onFilterChanged();
        }
    }

    updateSlips(slips, was) {
        const { gridApi, context } = this;

        this.anySlips = Boolean(slips) && Object.values(slips).some(Boolean);

        // The scenario's slips changed while it is open, as they do while a gate is dragged: the columns stay as
        // they are, the rows shown change only when another wave starts or stops slipping
        if (gridApi && slips && was) {
            const moving = waves => Object.keys(waves).filter(wave => waves[wave]).join();

            context.slips = slips;

            if (moving(slips) !== moving(was)) {
                this.filterRows();
            }

            this.refreshSlips(['slip']);
            this.showCount();
        }
        else if (gridApi) {
            const { affected, count : shown, open } = this.widgetMap;

            // The header gives way to the scenario's filter
            affected.hidden = !slips;
            shown.hidden = open.hidden = Boolean(slips);

            context.slips = slips;
            // The permit keeps its icon and makes room for the slip: both columns in one change, so the grid lays
            // its columns out once
            gridApi.applyColumnState({
                state : [
                    { colId : 'permit', width : slips || this.columnSet === 'phone' ? permitIcon : permitFull },
                    { colId : 'slip', hide : !slips }
                ]
            });
            gridApi.refreshHeader();
            this.filterRows();
            // The permit as its icon, the slip beside it
            this.refreshSlips(['permit', 'slip']);
        }
    }

    // Draws what a scenario changes in the rows on screen: the cells of the columns given, and the group rows, which
    // name the slip too (GroupRow). Not every row from scratch, which would make each sparkline and avatar again
    refreshSlips(columns) {
        this.gridApi.refreshCells({ columns, force : true });
        this.context.groupRows?.forEach(row => row.showSlip(this.live));
    }

    updateRowHeight(rowHeight) {
        const { gridApi } = this;

        if (gridApi) {
            gridApi.setGridOption('rowHeight', rowHeight ?? undefined);
            gridApi.resetRowHeights();
        }
    }

    // One site at a time in the side card; in the grid of every site any number, by their checkboxes where there is
    // room for them
    selection() {
        return this.everySite ?
            { mode : 'multiRow', checkboxes : this.columnSet !== 'phone', headerCheckbox : false, enableClickSelection : true } :
            { mode : 'singleRow', checkboxes : false, enableClickSelection : true };
    }

    updateColumnSet() {
        this.syncColumns();
    }

    syncColumns() {
        const { gridApi, context, columnSet } = this;

        if (gridApi) {
            const shown = columnSets[columnSet];

            context.columnSet = columnSet;
            gridApi.setGridOption('rowSelection', this.selection());
            gridApi.setColumnsVisible(shown, true);
            gridApi.setColumnsVisible(columnSets.full.filter(column => !shown.includes(column)), false);
            // On a phone the permit is its icon alone
            gridApi.setColumnWidths([{ key : 'permit', newWidth : columnSet === 'phone' || context.slips ? permitIcon : permitFull }]);
            gridApi.refreshHeader();
            gridApi.refreshCells({ force : true });
        }
    }

    /**
     * Draws a site's row again after the site changed
     * @param {Object} site
     */
    refreshSite(site) {
        const node = this.gridApi?.getRowNode(site.id);

        node && this.gridApi.refreshCells({ rowNodes : [node], force : true });
    }

    onAffectedToggle() {
        this.gridApi?.onFilterChanged();
    }

    /**
     * The site selected in the grid, the last one of several
     * @returns {Object|undefined}
     */
    get selectedSite() {
        return this.gridApi?.getSelectedRows().at(-1);
    }

    onSelectionChanged() {
        const site = this.selectedSite;

        this.widgetMap.open.disabled = !site;
        /**
         * A site was selected, or the selection cleared
         * @event siteSelect
         * @param {Object} site
         */
        this.trigger('siteSelect', { site });
    }

    onOpenClick() {
        /**
         * "Open site" was pressed
         * @event openSite
         * @param {Object} site The selected site
         */
        this.trigger('openSite', { site : this.selectedSite });
    }

    // "4,012 sites", or the sites shown of all of them
    showCount() {
        const
            { gridApi, sites } = this,
            shown              = gridApi.getDisplayedRowCount() && countLeaves(gridApi);

        this.widgetMap.count.html = shown === sites.length ? `${count(shown)} sites` : `${count(shown)} of ${count(sites.length)}`;
        this.widgetMap.affected.text = `Affected only · ${count(sites.filter(site => this.slips?.[site.wave]).length)}`;
    }

    /**
     * A crew's members as stacked avatars, drawn by Bryntum's AvatarRendering as in the plan's Owner column
     * @param {String} crewId
     * @returns {HTMLElement}
     */
    crewAvatars(crewId) {
        const
            me              = this,
            { crews, people } = me.network,
            members         = crews.find(crew => crew.id === crewId)?.members ?? [];

        me.avatars ??= new AvatarRendering({ element : me.element });

        return DomHelper.createElement({
            class    : 'po-avatars',
            children : members
                .map(id => people.find(person => person.id === id) ?? { id })
                .map(person => me.avatars.getResourceAvatar(face(person)))
        });
    }

    applySparklineColors() {
        setSparklineColors({
            ready : cssColor(this.element, '--po-brand'),
            low   : cssColor(this.element, '--po-text-3')
        });
    }

    onColorScheme() {
        this.applySparklineColors();
        this.gridApi.redrawRows();
    }
}

// The sites shown: the leaves passing the filters, whether their group is open or not
function countLeaves(gridApi) {
    let leaves = 0;

    gridApi.forEachNodeAfterFilter(node => leaves += node.group ? 0 : 1);

    return leaves;
}

// Registers the widget type, used as `type : 'siteportfolio'`
SitePortfolio.initClass();
