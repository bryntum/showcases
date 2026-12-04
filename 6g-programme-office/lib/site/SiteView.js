import { Container } from '@bryntum/core-enterprise';
import { crewVisits, sitePlan } from '../model/SitePlan.js';
import './SiteCard.js';
import './SiteGantt.js';
import './CrewCard.js';
import { icon } from '../util/Icons.js';
import { dayDate, monthYear } from '../util/Format.js';

const paths = ['New radio', 'Power upgrade', 'Software only'];

/**
 * One site: its card, its plan and its crew. The plan is made from the template of the site's upgrade path
 * (model/SitePlan.js) around the programme's dates, the licence award and the site's rollout wave, so a site opened
 * while a what-if scenario is open shows the scenario's dates.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/Container
 * https://bryntum.com/docs/api/Core/widget/Panel#config-strips
 */
export default class SiteView extends Container {
    static $name = 'SiteView';

    static type = 'siteview';

    static configurable = {
        /**
         * The site shown, a row of model/Sites.js
         * @prp {Object}
         */
        site : null,

        // All sites and the parsed data/network.json
        sites   : null,
        network : null,

        /**
         * The programme's dates the site's plan hangs on: `{ statusDate, gateDate, waves }` in ms, `waves` the
         * `{ start, end }` of each rollout wave by its number
         * @prp {Object}
         */
        programme : null,

        /**
         * `desktop`, `tablet` or `phone`: side by side, or stacked
         * @prp {String}
         */
        size : 'desktop',

        cls    : 'po-site-view',
        layout : 'hbox',

        items : {
            siteCard : { type : 'sitecard', width : '25.25rem', listeners : { step : 'up.onStep' } },
            right    : {
                type       : 'container',
                cls        : 'po-site-right',
                layout     : 'vbox',
                // The plan keeps its height, the crew a least one: a short window scrolls the column
                scrollable : { overflowY : true },
                items      : {
                    sitePlan : {
                        type   : 'panel',
                        cls    : 'po-card po-site-plan',
                        title  : 'Site plan',
                        layout : 'fit',
                        strips : {
                            tools : {
                                type     : 'toolbar',
                                dock     : 'header',
                                cls      : 'po-card-tools',
                                // The tools wrap where they do not fit (responsive.css), rather than going into a menu
                                overflow : null,
                                items    : {
                                    template : { type : 'widget', cls : 'po-card-note' },
                                    waiting  : { type : 'widget', cls : 'po-risk-note' },
                                    change   : {
                                        type : 'button',
                                        cls  : 'po-quiet',
                                        text : 'Change template',
                                        menu : {
                                            items  : paths.map(path => ({ text : path, path })),
                                            onItem : 'up.onTemplatePick'
                                        }
                                    }
                                }
                            }
                        },
                        items : {
                            siteGantt : { type : 'sitegantt', listeners : { planReady : 'up.onPlanReady' } }
                        }
                    },
                    crewCard : { type : 'crewcard', listeners : { reassign : 'up.onReassign' } }
                }
            }
        }
    };

    updateSize(size) {
        const { siteCard, siteGantt } = this.widgetMap;

        // Stacked, the card is as wide as the page
        siteCard.width = size === 'desktop' ? '25.25rem' : null;
        siteGantt.size = size;
    }

    updateNetwork(network) {
        this.widgetMap.siteCard.network = network;
    }

    updateProgramme() {
        this.draw();
    }

    updateSite() {
        this.draw();
    }

    // Draws the site, once there is one and the programme's dates are known
    draw() {
        const
            me                                 = this,
            { site, sites, network, programme } = me,
            { siteCard : card, sitePlan : plan, siteGantt : gantt, crewCard : crew } = me.widgetMap;

        if (!site || !programme) {
            return;
        }

        const
            wave    = programme.waves[site.wave],
            made    = sitePlan(site, { ...programme, wave }),
            members = network.crews.find(candidate => candidate.id === site.crew)?.members ?? [];

        // The same site with another upgrade path or crew is drawn again
        card.site === site ? card.refresh() : card.site = site;
        plan.widgetMap.template.html = `Template: ${made.template}`;
        gantt.plan = { ...made, statusDate : programme.statusDate };
        crew.crews = network.crews.filter(candidate => candidate.id[0] === site.crew[0]);
        crew.crew = {
            id      : site.crew,
            type    : site.type,
            members : members.map(id => network.people.find(person => person.id === id)).filter(Boolean),
            visits  : crewVisits(site, sites, wave)
        };
    }

    // The engine has placed the site's plan: what the site waits for, and its figures for the top strip
    onPlanReady() {
        const
            me        = this,
            { site }  = me,
            { siteGantt : gantt, sitePlan : plan } = me.widgetMap,
            task      = id => gantt.taskStore.getById(id),
            install   = task('install'),
            // The first step not begun
            next      = gantt.taskStore.allRecords.find(step => !step.percentDone && !step.external);

        plan.widgetMap.waiting.html = `${icon('warning')}${install.name} waits for the licence award`;
        /**
         * The site's figures are known
         * @event figures
         * @param {Object[]} figures For a KpiStrip
         */
        me.trigger('figures', {
            figures : [
                { id : 'readiness', cls : 'po-kpi-answer', value : `${site.readiness}%`, label : 'Readiness' },
                { id : 'next', value : monthYear(next.startDate), label : `Next: ${next.name.toLowerCase()}` },
                { id : 'install', value : dayDate(install.startDate), label : install.name },
                { id : 'onAir', value : dayDate(task('acceptance').startDate), label : 'On air' },
                {
                    id    : 'status',
                    cls   : `po-kpi-divided po-kpi-${site.permitStatus}`,
                    value : { ok : 'On track', pending : 'On track', risk : 'At risk', blocked : 'Blocked' }[site.permitStatus],
                    label : 'Status'
                }
            ]
        });
    }

    onStep({ by }) {
        const { sites, site } = this;

        this.site = sites[(sites.indexOf(site) + by + sites.length) % sites.length];
    }

    // Another template: the site's upgrade path changes, and its plan with it
    onTemplatePick({ item }) {
        this.site.upgradePath = item.path;
        this.draw();
        this.trigger('siteChange', { site : this.site });
    }

    onReassign({ crew }) {
        this.site.crew = crew;
        this.draw();
        /**
         * The site's row changed (its upgrade path or its crew)
         * @event siteChange
         * @param {Object} site
         */
        this.trigger('siteChange', { site : this.site });
    }
}

// Registers the widget type, used as `type : 'siteview'`
SiteView.initClass();
