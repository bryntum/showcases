import { DomSync, Widget } from '@bryntum/core-enterprise';

/**
 * The plan's key figures in a row of tiles: a label and a note, the figure at the far end.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/helper/DomSync#function-sync-static
 */
export default class KpiBar extends Widget {
    static $name = 'KpiBar';

    static type = 'kpibar';

    static configurable = {
        /**
         * The figures, `{ id, value, label, note, cls }` (parts/Kpis.js)
         * @prp {Object[]}
         */
        figures : null,

        cls       : 'rc-kpis',
        role      : 'group',
        ariaLabel : 'Key figures'
    };

    // Synced, not written as HTML: a figure that changes is a changed text in the elements that are there
    updateFigures(figures) {
        DomSync.sync({
            targetElement : this.contentElement,
            // The widget's own classes and attributes are left as they are
            strict        : true,
            domConfig     : {
                children : (figures ?? []).map(({ id, value, label, note, cls = '' }) => ({
                    class    : `rc-kpi ${cls}`,
                    dataset  : { kpi : id, syncId : id },
                    children : [
                        {
                            class    : 'rc-kpi-text',
                            children : [
                                { tag : 'span', class : 'rc-kpi-label', text : label },
                                { tag : 'span', class : 'rc-kpi-note', text : note }
                            ]
                        },
                        { tag : 'span', class : 'rc-kpi-value', text : value }
                    ]
                }))
            }
        });
    }
}

// Registers the widget type, used as `type : 'kpibar'`
KpiBar.initClass();
