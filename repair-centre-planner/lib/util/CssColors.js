import { GlobalEvents } from '@bryntum/core-enterprise';

let pixel;

// The colours resolved so far, by custom property. Reading one makes the browser compute its styles, so each is read
// once per colour scheme: the cache is emptied when the page switches between light and dark, before any chart is
// drawn again (these listeners are the first ones registered)
const resolved = new Map();

GlobalEvents.on({ theme : () => resolved.clear() });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => resolved.clear());

/**
 * The resolved colours of CSS custom properties, as `rgba()`. The browser computes `light-dark()` and `color-mix()` to
 * `color(srgb …)`, which AG Charts does not read, so each colour is painted on a one pixel canvas and read back. The
 * showcase's colours are the same everywhere in the page, so a colour is resolved once per colour scheme, and those
 * not resolved yet are read together: the browser computes its styles once for all of them
 * @param {HTMLElement} element Where the properties are read
 * @param {String[]} names The custom properties
 * @returns {String[]}
 */
export function cssColors(element, names) {
    const probes = names.filter(name => !resolved.has(name)).map(name => {
        const probe = document.createElement('span');

        probe.style.color = `var(${name})`;
        probe.dataset.name = name;

        return probe;
    });

    if (probes.length) {
        element.append(...probes);

        // One style computation: every probe is in the page before the first is read
        const styles = probes.map(probe => getComputedStyle(probe).color);

        pixel ??= Object.assign(document.createElement('canvas'), { width : 1, height : 1 })
            .getContext('2d', { willReadFrequently : true });

        probes.forEach((probe, index) => {
            probe.remove();
            pixel.clearRect(0, 0, 1, 1);
            pixel.fillStyle = styles[index];
            pixel.fillRect(0, 0, 1, 1);

            const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;

            resolved.set(probe.dataset.name, `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`);
        });
    }

    return names.map(name => resolved.get(name));
}
