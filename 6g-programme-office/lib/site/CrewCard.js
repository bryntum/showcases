import { AvatarRendering, DateHelper, DomHelper, Panel, StringHelper } from '@bryntum/core-enterprise';
import { face } from '../util/Faces.js';

const
    // What each place in a crew does, and what it is certified for
    roles  = [
        { role : 'Crew lead, site survey', badge : { Rooftop : 'Roof access', Tower : 'Tower rescue', Mast : 'Mast rescue' } },
        { role : 'Rigger', badge : 'Certified climber' },
        { role : 'Integration engineer, remote', badge : 'HR-6 commissioning' }
    ],
    days   = (start, end) => {
        const last = DateHelper.add(new Date(end), -1, 'day');

        return `${DateHelper.format(new Date(start), 'D')} – ${DateHelper.format(last, 'D MMM')}`;
    };

/**
 * The crew that installs at the site: its members as avatars with their role and certification, and the crew's
 * visits around this one. Both are store-backed Lists; the avatars are drawn by Bryntum's AvatarRendering, as in the
 * plan's Owner column.
 *
 * Learn more:
 * https://bryntum.com/docs/api/Core/widget/List
 * https://bryntum.com/docs/api/Core/widget/util/AvatarRendering
 */
export default class CrewCard extends Panel {
    static $name = 'CrewCard';

    static type = 'crewcard';

    static configurable = {
        /**
         * The crew shown: `{ id, members, visits, type }`, its people (of data/network.json), its visits
         * (model/SitePlan.js) and the site's type
         * @prp {Object}
         */
        crew : null,

        // The crews the site can be given to, `{ id }`
        crews : null,

        title  : 'Crew',
        cls    : 'po-card po-crew-card',
        layout : 'hbox',

        strips : {
            tools : {
                type     : 'toolbar',
                dock     : 'header',
                cls      : 'po-card-tools',
                // The tools wrap where they do not fit (responsive.css), rather than going into a menu
                overflow : null,
                items    : {
                    faces  : { type : 'widget', cls : 'po-avatars' },
                    onSite : { type : 'widget', cls : 'po-card-note' },
                    assign : {
                        type : 'button',
                        cls  : 'po-quiet',
                        text : 'Reassign crew',
                        menu : { items : [], onItem : 'up.onCrewPick' }
                    }
                }
            }
        },

        items : {
            members : {
                type       : 'list',
                cls        : 'po-crew-members',
                flex       : 1,
                selectable : false,
                itemTpl    : record => `${record.avatar}
                    <span class="po-member"><b>${StringHelper.encodeHtml(record.name)}</b><small>${record.role}</small></span>
                    <span class="po-chip-soft">${record.badge}</span>`
            },
            schedule : {
                type   : 'container',
                cls    : 'po-crew-schedule',
                width  : '27em',
                layout : 'vbox',
                items  : {
                    scheduleTitle : { type : 'widget', cls : 'po-site-section', tag : 'h3' },
                    visits        : {
                        type       : 'list',
                        cls        : 'po-crew-visits',
                        selectable : false,
                        itemTpl    : record => `<span class="po-site-id">${record.id}</span>
                            <span class="po-visit-what">${StringHelper.encodeHtml(record.what)}</span>
                            <span class="po-visit-when">${record.when}</span>`,
                        getItemCls : record => (record.own ? 'po-visit-own' : '')
                    }
                }
            }
        }
    };

    updateCrews(crews) {
        this.widgetMap.assign.menu.items = crews.map(({ id }) => ({ text : `Crew ${id}`, crew : id }));
    }

    updateCrew(crew) {
        if (!crew) {
            return;
        }

        const
            me        = this,
            { faces, onSite, members, scheduleTitle, visits } = me.widgetMap,
            avatars   = me.avatars ??= new AvatarRendering({ element : me.element }),
            avatar    = person => avatars.getResourceAvatar(face(person)),
            own       = crew.visits.find(visit => visit.own);

        me.title = `Crew ${crew.id}`;
        faces.html = crew.members.map(person => DomHelper.createElement(avatar(person)).outerHTML).join('');
        onSite.html = own ? `On site ${days(own.start, own.end)} ${new Date(own.start).getFullYear()}` : '';

        members.store.data = crew.members.map((person, index) => {
            const { role, badge } = roles[Math.min(index, roles.length - 1)];

            return {
                id     : person.id,
                name   : person.name,
                role,
                badge  : badge[crew.type] ?? badge,
                avatar : DomHelper.createElement(avatar(person)).outerHTML
            };
        });

        scheduleTitle.html = own ? `Crew schedule, ${DateHelper.format(new Date(own.start), 'MMMM YYYY')}` : 'Crew schedule';
        visits.store.data = crew.visits.map(({ site, start, end, own : isOwn }) => ({
            id   : site.id,
            what : `${site.municipality} · ${site.upgradePath === 'Software only' ? 'software upgrade' : 'radio install'}`,
            when : days(start, end),
            own  : isOwn
        }));
    }

    onCrewPick({ item }) {
        /**
         * Another crew was picked for the site
         * @event reassign
         * @param {String} crew The crew's id
         */
        this.trigger('reassign', { crew : item.crew });
    }
}

// Registers the widget type, used as `type : 'crewcard'`
CrewCard.initClass();
