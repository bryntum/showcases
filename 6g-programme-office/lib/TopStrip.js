import { Container } from '@bryntum/core-enterprise';
import { dayDate } from './util/Format.js';
// Registers the widget type used below
import './KpiStrip.js';

/**
 * The top strip: the programme's name and status date, the three views to pick from and the key
 * figures. It says what was picked; the app acts on it.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Container
 * https://bryntum.com/docs/api/Core/widget/ButtonGroup#config-toggleGroup
 */
export default class TopStrip extends Container {
    static $name = 'TopStrip';

    static type = 'topstrip';

    static configurable = {
        /**
         * The date the plan's progress was reported on, under the programme's name
         * @config {Date|String}
         */
        statusDate : null,

        /**
         * `programme`, `sites` or `site`: the view whose button is pressed
         * @prp {String}
         */
        view : 'programme',

        /**
         * The key figures (KpiStrip#config-figures): the programme's, or the site's
         * @prp {Object[]}
         */
        figures : null,

        cls    : 'po-top',
        layout : 'hbox',

        items : {
            title : { type : 'widget', cls : 'po-title' },
            views : {
                type        : 'buttongroup',
                cls         : 'po-segments',
                rendition   : 'padded',
                toggleGroup : true,
                items       : [
                    { text : 'Programme', value : 'programme', pressed : true },
                    { text : 'Sites', value : 'sites' },
                    { text : 'Site view', value : 'site' }
                ],
                onAction : 'up.onViewAction'
            },
            kpis : { type : 'kpistrip' }
        }
    };

    updateStatusDate(statusDate) {
        this.widgetMap.title.html = `<h2>Nordvik 6G rollout</h2><p>Status ${dayDate(statusDate)}</p>`;
    }

    updateView(view) {
        this.widgetMap.views.items.forEach(button => button.pressed = button.value === view);
    }

    updateFigures(figures) {
        this.widgetMap.kpis.figures = figures;
    }

    onViewAction({ source }) {
        /**
         * A view was picked
         * @event viewPick
         * @param {String} view `programme`, `sites` or `site`
         */
        this.trigger('viewPick', { view : source.value });
    }
}

// Registers the widget type, used as `type : 'topstrip'`
TopStrip.initClass();
