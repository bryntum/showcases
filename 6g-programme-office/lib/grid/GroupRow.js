import { StringHelper } from '@bryntum/core-enterprise';
import { count, slip } from '../util/Format.js';
import { flag } from '../util/Flags.js';

/**
 * What a group row of the site grid says, an AG Grid cell renderer component inside the grid's own group row: the
 * country's flag, the region and wave, its number of sites and, at the end, the average readiness. While a scenario
 * is open the wave's slip stands before the readiness.
 *
 * The slip is written into the row that is there ({@link #function-showSlip}). The grid's group row cannot be
 * refreshed, only made again, and making the rows on screen again for every date a dragged gate passes took most of
 * a frame. While a gate is dragged the group rows wait for the pointer to rest.
 *
 * Learn more:
 * https://www.ag-grid.com/javascript-data-grid/grouping-group-rows/
 * https://www.ag-grid.com/javascript-data-grid/component-cell-renderer/
 */
// How long the pointer rests before the group rows are brought up to date
const restMs = 150;

export default class GroupRow {
    init({ node, context }) {
        const
            me        = this,
            { data }  = node.allLeafChildren[0],
            readiness = node.aggData?.readiness;

        me.context = context;
        me.wave = data.wave;
        me.north = data.north;
        me.element = Object.assign(document.createElement('span'), {
            className : 'po-group',
            innerHTML : `${flag(data.country)}<b>${StringHelper.encodeHtml(node.key)}</b>
                <span class="po-group-count">${count(node.allChildrenCount)}</span>
                <span class="po-late-chip" hidden></span>
                <span class="po-group-readiness">${Math.round(readiness?.value ?? readiness ?? 0)}%</span>`
        });
        me.chip = me.element.querySelector('.po-late-chip');
        // The rows on screen, for SitePortfolio to bring up to date
        (context.groupRows ??= new Set()).add(me);
        me.showSlip();
    }

    getGui() {
        return this.element;
    }

    /**
     * Writes the wave's slip in the scenario, or takes it away
     * @param {Boolean} [live] A gate is being dragged: the slip is written when the pointer rests. A change inside
     * the group row the grid keeps at its top (a sticky row) has the browser lay the grid's whole scroller out, 7 ms
     * for every date the gate passes, and the grid does not say which row that is. The sites' own cells follow the
     * gate meanwhile
     */
    showSlip(live = false) {
        const
            me   = this,
            days = me.context.slips?.[me.wave],
            text = days ? (me.north ? '+1 season' : slip(days)) : '';

        clearTimeout(me.resting);

        if (live) {
            me.resting = setTimeout(() => me.showSlip(), restMs);
        }
        else if (text !== me.text) {
            me.text = text;
            me.chip.hidden = !text;
            me.chip.textContent = text;
        }
    }

    destroy() {
        clearTimeout(this.resting);
        this.context.groupRows.delete(this);
    }
}
