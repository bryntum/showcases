import { dayMs } from './Outcomes.js';

/**
 * A site's own plan and facts, worked out from the site's row (Sites.js) and the programme's dates. Deterministic: a
 * site's id seeds what is not in its row, so a site looks the same every time it is opened.
 */

const
    vendor   = 'Halvard Radio · HR-6 massive MIMO',
    // Days each step of the upgrade takes
    days     = { permit : 100, structural : 60, power : 90, fibre : 90, install : 8, software : 2, integration : 26 },
    // A step beside another starts this many days into it
    besideAfter = 30,
    // A site's readiness when its power and fibre are done (Sites.js), where its preparation ends
    prepared = 70,
    clamp    = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value)),
    midnight = time => new Date(new Date(time).setHours(0, 0, 0, 0)).getTime();

/**
 * A number from 0 up to 1 from a text, the same for the same text
 * @param {String} text
 * @returns {Number}
 */
export function seed(text) {
    let hash = 2166136261;

    for (const char of text) {
        hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    }

    return (hash >>> 0) / 4294967296;
}

/**
 * The day a site's radio is installed: its slot in its wave, which leaves six weeks at the end for integration. A
 * site with a slot on record (`record.installDay`, days into its wave) keeps it.
 * @param {Object} site
 * @param {Object} wave `{ start, end }` of the site's rollout wave in ms
 * @returns {Number} ms
 */
export function installSlot(site, wave) {
    const day = site.record?.installDay;

    const into = day == null ? seed(site.id) * Math.max(0, wave.end - wave.start - 42 * dayMs) : day * dayMs;

    return midnight(wave.start + into);
}

// The steps that prepare a site for its upgrade path. Power and fibre run side by side once the structure is cleared
function preparation(site) {
    const
        software = site.upgradePath === 'Software only',
        fibre    = site.backhaul.startsWith('Fibre');

    return [
        // A software upgrade needs no permit
        !software && site.permit !== 'Not required' && { id : 'permit', name : 'Permit', note : site.permit },
        site.upgradePath === 'New radio' && { id : 'structural', name : 'Structural analysis', note : `${loadOf[site.type]} load` },
        !software && { id : 'power', name : 'Power upgrade', note : '63 A feed' },
        { id : 'fibre', name : fibre ? 'Fibre' : 'Backhaul', note : site.backhaul, beside : !software }
    ].filter(Boolean);
}

/**
 * A site's plan from the template of its upgrade path: the preparation (permit, structural analysis, power, fibre),
 * the programme's licence award as an external gate, then the install in the site's slot of its wave, integration and
 * acceptance. How far the preparation has come follows from the site's readiness, or is the site's own where its
 * steps are on record (`record.steps`).
 * @param {Object} site A row of Sites.js
 * @param {Object} programme `{ statusDate, gateDate, wave }` in ms, `wave` the `{ start, end }` of the site's wave
 * @returns {Object} `{ template, tasks, dependencies }` for a Gantt project
 */
export function sitePlan(site, { statusDate, gateDate, wave }) {
    const
        software = site.upgradePath === 'Software only',
        steps    = preparation(site),
        recorded = site.record?.steps ?? {},
        // A step beside the one before it starts a month into it
        offsets  = steps.reduce((list, step, index) => {
            const before = list[index - 1];

            list.push(!index ? 0 : step.beside ? before + besideAfter : before + days[steps[index - 1].id]);

            return list;
        }, []),
        length   = Math.max(...steps.map((step, index) => offsets[index] + days[step.id])) * dayMs,
        blocked  = site.permitStatus === 'blocked',
        // The preparation is as far along as the site is ready: done at 70, not started at 0. A blocked permit
        // holds everything after it
        behind   = blocked ? 0.4 * days.permit * dayMs : clamp(site.readiness / prepared, 0, 1.4) * length,
        first    = midnight(statusDate - behind),
        tasks    = [],
        links    = [];

    steps.forEach((step, index) => {
        const
            { beside, ...fields } = step,
            record   = recorded[step.id],
            start    = record ? new Date(`${record.start}T00:00`).getTime() : first + offsets[index] * dayMs,
            duration = record?.days ?? days[step.id],
            done     = record?.percentDone ?? Math.round(clamp((statusDate - start) / (duration * dayMs)) * 100),
            // What the step follows: the one before it, or the one before that for a step beside it
            follows  = steps[index - (beside && index > 1 ? 2 : 1)];

        tasks.push({
            ...fields,
            note           : record?.note ?? (step.id === 'structural' && done >= 100 ? `${step.note} within limits` : step.note),
            duration,
            percentDone    : done,
            health         : step.id === 'permit' ? permitHealth(site, done) : done ? (done >= 100 ? 'done' : 'ok') : 'pending',
            // Its own start; later where the step it follows ends later
            constraintType : 'startnoearlierthan',
            constraintDate : new Date(start)
        });
        follows && links.push({ fromEvent : follows.id, toEvent : step.id });
    });

    tasks.push(
        {
            id             : 'gate',
            name           : 'Licence award gate',
            note           : 'Upper 6 GHz',
            duration       : 0,
            external       : true,
            health         : 'risk',
            // The programme's date, not this plan's
            constraintType : 'muststarton',
            constraintDate : new Date(gateDate)
        },
        {
            id             : 'install',
            name           : software ? 'Software upgrade' : 'Radio install',
            note           : `Crew ${site.crew}`,
            duration       : software ? days.software : days.install,
            health         : 'pending',
            // The site's slot in its wave; later if the licence is
            constraintType : 'startnoearlierthan',
            constraintDate : new Date(installSlot(site, wave))
        },
        { id : 'integration', name : 'Integration', note : '', duration : software ? 10 : days.integration, health : 'pending' },
        { id : 'acceptance', name : 'Acceptance', note : 'On air', duration : 0, health : 'pending' }
    );
    links.push(
        { fromEvent : 'gate', toEvent : 'install', fromSide : 'bottom' },
        { fromEvent : 'install', toEvent : 'integration', lag : 3 },
        { fromEvent : 'integration', toEvent : 'acceptance', lag : 16 }
    );

    return {
        template     : `${site.type.toLowerCase()}, ${site.upgradePath.toLowerCase()}`,
        tasks,
        dependencies : links.map((link, index) => ({ id : index + 1, ...link }))
    };
}

const loadOf = { Rooftop : 'Roof', Tower : 'Tower', Mast : 'Mast' };

// The permit's status is the site's, until it is through
function permitHealth(site, done) {
    return done >= 100 && site.permitStatus === 'ok' ? 'done' : site.permitStatus;
}

/**
 * What is known about a site beyond its row, for the site card
 * @param {Object} site A row of Sites.js
 * @param {Object} network The parsed data/network.json
 * @returns {Object[]} `{ label, value }`
 */
export function siteFacts(site, network) {
    const
        random  = seed(site.id),
        capital = network.countries.find(country => country.id === site.country),
        record  = site.record ?? {},
        // Somewhere in its country, north of the capital for the northern regions; its own place where on record
        lat     = record.lat ?? capital.lat + (site.north ? 4 + random * 4 : random * 1.2 - 0.6),
        lon     = record.lon ?? capital.lon + seed(`${site.id}e`) * 2 - 1,
        [base, range] = { Rooftop : [18, 14], Tower : [32, 16], Mast : [42, 30] }[site.type],
        height  = record.height ?? base + Math.round(random * range),
        fibre   = site.backhaul.startsWith('Fibre');

    return {
        height,
        facts : [
            { label : 'Location', value : `${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E` },
            {
                label : 'Structure',
                value : {
                    Rooftop : `Office roof, ${Math.round(height / 3.4)} floors`,
                    Tower   : `Lattice tower, ${height} m`,
                    Mast    : `Guyed mast, ${height} m`
                }[site.type]
            },
            { label : 'Vendor', value : vendor },
            { label : 'Band', value : 'Upper 6 GHz, 400 MHz' },
            {
                label : 'Backhaul',
                value : fibre ? `${site.backhaul}, ring ${record.ring ?? `${site.id.slice(3, 6)}-${String(1 + Math.floor(random * 12)).padStart(2, '0')}`}` : site.backhaul
            },
            { label : 'Power', value : `${site.upgradePath === 'Software only' ? 35 : 63} A feed · 4 h battery` },
            {
                label : site.type === 'Rooftop' ? 'Roof lease' : 'Ground lease',
                value : `Runs to ${2032 + Math.floor(random * 8)}, access agreed`
            }
        ]
    };
}

/**
 * The visits of a site's crew around the site's own: of the sites of the same crew and wave, the last one finished
 * before this one starts and the first one started after it is done
 * @param {Object} site
 * @param {Object[]} sites All sites
 * @param {Object} wave `{ start, end }` of the site's wave in ms
 * @returns {Object[]} `{ site, start, end, own }`
 */
export function crewVisits(site, sites, wave) {
    const
        visit  = other => {
            const start = installSlot(other, wave);

            return {
                site : other,
                start,
                end  : start + (other.upgradePath === 'Software only' ? days.software : days.install) * dayMs,
                own  : other === site
            };
        },
        own    = visit(site),
        others = sites.filter(other => other !== site && other.crew === site.crew && other.wave === site.wave)
            .map(visit).sort((a, b) => a.start - b.start),
        before = others.findLast(other => other.end <= own.start),
        after  = others.find(other => other.start >= own.end);

    return [before, own, after].filter(Boolean);
}
