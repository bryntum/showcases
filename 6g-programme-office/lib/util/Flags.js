/**
 * The four countries' flags as small inline SVG, a Nordic cross each: field, cross and, for Norway, the inner cross
 */
const
    flags = {
        SE : ['#006aa7', '#fecc02'],
        DK : ['#c8102e', '#fff'],
        FI : ['#fff', '#002f6c'],
        NO : ['#ba0c2f', '#fff', '#00205b']
    },
    names = { SE : 'Sweden', DK : 'Denmark', FI : 'Finland', NO : 'Norway' };

/**
 * A country's flag
 * @param {String} country `SE`, `NO`, `FI` or `DK`
 * @returns {String} HTML
 */
export function flag(country) {
    const [field, cross, inner] = flags[country];

    return `<svg class="po-flag" viewBox="0 0 16 12" role="img" aria-label="${names[country]}">
        <rect width="16" height="12" fill="${field}"/>
        <path d="M5 0h3v12H5zM0 4.5h16v3H0z" fill="${cross}"/>
        ${inner ? `<path d="M5.75 0h1.5v12h-1.5zM0 5.25h16v1.5H0z" fill="${inner}"/>` : ''}
    </svg>`;
}

export const countryName = country => names[country];
