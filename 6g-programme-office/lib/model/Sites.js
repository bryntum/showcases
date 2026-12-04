/**
 * The site portfolio: about 4,000 sites generated from the region table of data/network.json, the same every time
 * (a seeded generator), with the sites shown in the design kept as they are. Everything the screen says about sites
 * is worked out from these rows: the stages, each region's and country's share of prepared sites, the waves' counts.
 */

// A site is prepared, its power and fibre ready for the 6G radio, from this readiness
export const preparedFrom = 70;

const
    types    = ['Rooftop', 'Tower', 'Mast'],
    paths    = ['Software only', 'New radio', 'Power upgrade'],
    // By site type: what a rooftop in a city has, a mast in the country does not
    backhaul = {
        Rooftop : ['Fibre 25G', 'Fibre 25G', 'Fibre 10→25G', 'Fibre 10G'],
        Tower   : ['Fibre 10G', 'Fibre 10→25G', 'Fibre 25G', 'E-band radio'],
        Mast    : ['E-band radio', 'Microwave', 'Fibre 10G', 'E-band radio']
    },
    weeks    = 12;

// mulberry32: a small seeded generator, the same numbers on every load
function seeded(seed) {
    let state = seed >>> 0;

    return () => {
        state = (state + 0x6D2B79F5) >>> 0;

        let t = state;

        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Generates the sites
 * @param {Object} network The parsed data/network.json
 * @param {Number} [seed]
 * @returns {Object[]} The sites, see the fields below
 */
export function generateSites({ regions, crews, sampleSites }, seed = 2030) {
    const
        random = seeded(seed),
        pick   = list => list[Math.floor(random() * list.length)],
        // Twelve weekly readings rising to today's readiness
        history = readiness => {
            const start = readiness * (0.45 + random() * 0.4);

            return Array.from({ length : weeks }, (unused, week) => Math.round(
                start + (readiness - start) * (week / (weeks - 1)) ** (0.6 + random() * 0.2)
            )).map((value, week) => (
                week === weeks - 1 ? readiness : Math.max(0, value + Math.round(random() * 4 - 2))
            ));
        },
        sites  = [];

    regions.forEach(region => {
        const
            { name, country, wave, code } = region,
            ownCrews = crews.filter(crew => crew.id.startsWith(country[0])),
            kept     = sampleSites.filter(site => site.region === name && site.wave === wave),
            taken    = new Set(kept.map(site => site.id)),
            // More rooftops in the capitals, more masts in the north
            typeOdds = [0.56 - wave * 0.09, 0.3, 0.14 + wave * 0.09],
            numbers  = {};

        kept.forEach(site => sites.push({ ...site, north : Boolean(region.north), history : history(site.readiness) }));

        for (let index = kept.length; index < region.sites; index++) {
            const
                [municipality, own = code] = pick(region.municipalities).split(':'),
                roll        = random(),
                type        = types[roll < typeOdds[0] ? 0 : roll < typeOdds[0] + typeOdds[1] ? 1 : 2],
                upgradePath = paths[(roll * 97 % 1) < 0.22 ? 0 : (roll * 97 % 1) < 0.72 ? 1 : 2],
                permit      = permitOf(upgradePath, random),
                // Prepared sites are among those with their permit in order, so the stages nest
                ready       = permit.permitStatus === 'ok' && random() < region.prepared / 100 / okShare(upgradePath),
                readiness   = ready ? preparedFrom + Math.floor(random() * 30) :
                    Math.floor((permit.permitStatus === 'blocked' ? 4 : 10) + random() * (permit.permitStatus === 'blocked' ? 36 : 58));
            let id;

            // Numbers rise through the region's code, a few apart
            do {
                numbers[own] = (numbers[own] ?? 0) + 1 + Math.floor(random() * 3);
                id = `${country}-${own}-${String(numbers[own]).padStart(4, '0')}`;
            } while (taken.has(id));

            sites.push({
                id,
                country,
                region   : name,
                wave,
                municipality,
                type,
                upgradePath,
                ...permit,
                backhaul : pick(backhaul[type]),
                crew     : pick(ownCrews).id,
                readiness,
                north    : Boolean(region.north),
                history  : history(readiness)
            });
        }
    });

    return sites;
}

// The share of sites with their permit in order: a software upgrade needs none
function okShare(upgradePath) {
    return upgradePath === 'Software only' ? 1 : 0.62;
}

function permitOf(upgradePath, random) {
    if (upgradePath === 'Software only') {
        return { permit : 'Not required', permitStatus : 'ok' };
    }

    const roll = random();

    return roll < 0.62 ? { permit : 'Approved', permitStatus : 'ok' } :
        roll < 0.84 ? { permit : 'Pending', permitStatus : 'pending' } :
            roll < 0.93 ? { permit : `Overdue ${3 + Math.floor(random() * 40)} d`, permitStatus : 'risk' } :
                { permit : 'Objection', permitStatus : 'blocked' };
}

/**
 * Whether a site's power and fibre are ready
 * @param {Object} site
 * @returns {Boolean}
 */
export function isPrepared(site) {
    return site.readiness >= preparedFrom;
}

/**
 * The sites per stage of the upgrade. The last three start with the rollout waves
 * @param {Object[]} sites
 * @returns {Object[]} `{ stage, sites, note }`
 */
export function stagesOf(sites) {
    return [
        { stage : 'Surveyed', sites : sites.length },
        { stage : 'Permit in order', sites : sites.filter(site => site.permitStatus === 'ok').length },
        { stage : 'Power and fibre ready', sites : sites.filter(isPrepared).length },
        { stage : 'Radio installed', sites : 0, note : 'Starts Jan 2030' },
        { stage : 'Integrated', sites : 0, note : 'Starts Feb 2030' },
        { stage : 'Accepted', sites : 0, note : 'Starts Mar 2030' }
    ];
}

/**
 * The sites and the share of them prepared, by a field of the site
 * @param {Object[]} sites
 * @param {String} field `region`, `country` or `wave`
 * @returns {Object} `{ [value] : { sites, prepared, share } }`, `share` in percent
 */
export function preparedBy(sites, field) {
    const groups = {};

    sites.forEach(site => {
        const group = groups[site[field]] ??= { sites : 0, prepared : 0, north : site.north };

        group.sites++;
        group.prepared += isPrepared(site) ? 1 : 0;
    });

    Object.values(groups).forEach(group => group.share = Math.round(group.prepared / group.sites * 100));

    return groups;
}
