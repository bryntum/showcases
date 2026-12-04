import { Container, StringHelper } from '@bryntum/core-enterprise';
import EnergyChart from '../chart/EnergyChart.js';
import { siteFacts } from '../model/SitePlan.js';
import { illustration } from './Illustration.js';
import { flag } from '../util/Flags.js';
import { statusIcon } from '../util/Icons.js';

/**
 * The site's card: where it is and its id, chips for its type, upgrade path and permit, the drawing of the site, what
 * is known about it, and the energy a site uses with this site's type brought out (an AG Charts chart). The previous
 * and next buttons step through the portfolio.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Container
 * https://bryntum.com/docs/api/Core/widget/Button
 */
export default class SiteCard extends Container {
    static $name = 'SiteCard';

    static type = 'sitecard';

    static configurable = {
        /**
         * The site shown, a row of model/Sites.js
         * @prp {Object}
         */
        site : null,

        // The parsed data/network.json
        network : null,

        cls    : 'po-card po-site-card',
        layout : 'vbox',

        items : {
            head : {
                type   : 'container',
                cls    : 'po-site-head',
                layout : 'hbox',
                items  : {
                    name     : { type : 'widget', cls : 'po-site-name', flex : 1 },
                    previous : {
                        type      : 'button',
                        cls       : 'po-step',
                        icon      : 'b-icon-previous',
                        ariaLabel : 'Previous site',
                        tooltip   : 'Previous site',
                        onClick   : 'up.onPreviousClick'
                    },
                    next : {
                        type      : 'button',
                        cls       : 'po-step',
                        icon      : 'b-icon-next',
                        ariaLabel : 'Next site',
                        tooltip   : 'Next site',
                        onClick   : 'up.onNextClick'
                    }
                }
            },
            // Scrolls where the window is short, so the energy chart under it keeps its room
            about  : { type : 'widget', cls : 'po-site-about', scrollable : { overflowY : true } },
            energy : {
                type   : 'container',
                cls    : 'po-site-energy',
                layout : 'vbox',
                items  : {
                    energyTitle : { type : 'widget', cls : 'po-site-section', tag : 'h3', html : 'Energy per site' },
                    energyChart : { type : 'widget', cls : 'po-chart po-energy-chart' }
                }
            }
        }
    };

    updateSite(site) {
        if (!site) {
            return;
        }

        const
            me                   = this,
            { network }          = me,
            { name, about, energyChart } = me.widgetMap,
            { facts, height }    = siteFacts(site, network),
            chip                 = html => `<span class="po-chip-soft">${html}</span>`;

        const
            text  = StringHelper.encodeHtml,
            place = `${site.municipality} · ${site.region} · Wave ${site.wave}`;

        name.html = `<span class="po-site-where">${flag(site.country)}<span class="po-site-place" title="${text(place)}">${text(place)}</span></span>
            <h2 class="po-site-id">${text(site.id)}</h2>`;
        about.html = `<p class="po-site-chips">${chip(text(site.type))}${chip(text(site.upgradePath))}${
            chip(statusIcon(site.permitStatus) + text(`Permit ${site.permit.toLowerCase()}`))}</p>
            ${illustration(site, height)}
            <dl class="po-site-facts">${facts.map(({ label, value }) => `<dt>${label}</dt><dd>${text(value)}</dd>`).join('')}</dl>`;

        me.energy ??= new EnergyChart(energyChart.element);
        me.energy.show({ energy : network.energy, type : site.type });
    }

    /**
     * Draws the site again after its row changed
     */
    refresh() {
        this.updateSite(this.site);
    }

    onPreviousClick() {
        /**
         * The previous or the next site was asked for
         * @event step
         * @param {Number} by -1 or 1
         */
        this.trigger('step', { by : -1 });
    }

    onNextClick() {
        this.trigger('step', { by : 1 });
    }

    doDestroy() {
        this.energy?.destroy();
        super.doDestroy();
    }
}

// Registers the widget type, used as `type : 'sitecard'`
SiteCard.initClass();
