const
    // The parts every drawing has: the sectors' 5G panels and 6G radios with their callout, the cabinet with power
    // and fibre, and the height
    sectors = (poles, top) => poles.map(([x, y]) => `<rect class="po-d-panel" x="${x - 9}" y="${y + 6}" width="6" height="28" rx="1.5"/>
        <rect class="po-d-radio" x="${x + 3}" y="${y + 4}" width="10" height="20" rx="2"/>`).join('') +
        `<circle class="po-d-callout" cx="${top[0] + 8}" cy="${top[1] + 14}" r="16"/>
        <path class="po-d-callout-line" d="M${top[0] + 21} ${top[1] + 4} ${top[0] + 38} 20h8"/>
        <text class="po-d-title" x="${top[0] + 50}" y="24">6G radio · HR-6</text>
        <text x="${top[0] + 50}" y="37">3 sectors, upper 6 GHz</text>
        <path class="po-d-leader" d="M${poles[0][0] - 10} ${poles[0][1] + 20}H${poles[0][0] - 34}"/>
        <text x="${poles[0][0] - 38}" y="${poles[0][1] + 23}" text-anchor="end">5G panel</text>`,
    cabinet = (x, y, site) => `<rect class="po-d-cabinet" x="${x}" y="${y}" width="26" height="17" rx="2"/>
        <path class="po-d-leader" d="M${x + 5} ${y + 6}h16M${x + 5} ${y + 11}h16M${x + 26} ${y + 8}h20"/>
        <text x="${x + 50}" y="${y + 5}">Power ${site.upgradePath === 'Software only' ? 35 : 63} A</text>
        <text x="${x + 50}" y="${y + 17}">${site.backhaul.replace('→', ' to ')}</text>`,
    measure = (x, top, height) => `<path class="po-d-measure" d="M${x} ${top}v${190 - top}M${x - 4} ${top}h8"/>
        <text class="po-d-strong" x="${x - 6}" y="${(top + 190) / 2 + 4}" text-anchor="end">${height} m</text>`,
    // Open country behind a tower or a mast: two ridges and a few spruces
    country = `<path class="po-d-far" d="M0 150q60-34 130-10t120-8 122-2v60H0z"/>
        <path class="po-d-near" d="M0 172q90-22 186-6t186-10v34H0z"/>
        <path class="po-d-far" d="m40 176 9-26 9 26zM60 180l7-20 7 20zM300 172l9-26 9 26zM322 178l7-20 7 20z"/>`,
    drawings = {
        Rooftop : {
            label : 'three sector poles on an office roof',
            draw  : (site, height) => `<defs><pattern id="po-site-windows" x="108" y="100" width="20" height="13" patternUnits="userSpaceOnUse"><rect class="po-d-window" x="5" y="3" width="10" height="7" rx="1"/></pattern></defs>
                <rect class="po-d-far" x="0" y="122" width="62" height="68"/>
                <rect class="po-d-near" x="30" y="98" width="46" height="92"/>
                <rect class="po-d-far" x="302" y="112" width="70" height="78"/>
                <rect class="po-d-near" x="322" y="88" width="34" height="102"/>
                <rect class="po-d-building" x="100" y="92" width="176" height="100"/>
                <rect x="108" y="100" width="160" height="91" fill="url(#po-site-windows)"/>
                <rect class="po-d-roof" x="96" y="87" width="184" height="6" rx="1.5"/>
                <path class="po-d-pole" d="M126 87V40M168 87V30M210 87V40"/>
                ${sectors([[126, 40], [168, 30], [210, 40]], [168, 30])}
                ${cabinet(240, 70, site)}
                ${measure(88, 93, height)}`
        },
        Tower : {
            label : 'a lattice tower with three sectors at its top',
            draw  : (site, height) => `${country}
                <path class="po-d-lattice" d="M150 190 176 34M222 190 196 34M176 34h20M171 64h30M166 94h40M161 124h50M156 156h60M171 64l35 30M201 64l-35 30M166 94l45 30M206 94l-45 30M161 124l55 32M211 124l-55 32"/>
                <path class="po-d-pole" d="M186 34V26M162 62V36M210 62V36"/>
                ${sectors([[162, 34], [186, 22], [210, 34]], [186, 22])}
                ${cabinet(238, 172, site)}
                ${measure(128, 34, height)}`
        },
        Mast : {
            label : 'a guyed mast with three sectors at its top',
            draw  : (site, height) => `${country}
                <path class="po-d-guy" d="M186 60 96 190M186 60l90 130M186 112l-52 78M186 112l52 78"/>
                <path class="po-d-mast" d="M186 190V30"/>
                <path class="po-d-pole" d="M162 60V34M210 60V34M162 50h48"/>
                ${sectors([[162, 32], [186, 22], [210, 32]], [186, 22])}
                ${cabinet(206, 172, site)}
                ${measure(76, 30, height)}`
        }
    };

/**
 * The site as a small drawing by its type: three sector poles on an office roof, a lattice tower or a guyed mast,
 * each with its 5G panels and the new 6G radios, and the cabinet with power and fibre. Hand-drawn SVG, no product
 * draws it; coloured by the showcase's CSS variables (resources/site.css).
 * @param {Object} site A row of Sites.js
 * @param {Number} height The structure's height in metres
 * @returns {String} SVG
 */
export function illustration(site, height) {
    const { label, draw } = drawings[site.type];

    return `<svg class="po-site-drawing" viewBox="0 0 372 190" role="img" aria-label="${site.type} site: ${label}, each with a 5G panel and the new 6G radio, and a cabinet with power and fibre">
        ${draw(site, height)}
    </svg>`;
}
