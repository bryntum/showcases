// The showcase gallery: renders the cards from the list below and, from two showcases on, filters them by product.
// Adding a showcase is one entry in `showcases`
import { createColorSchemeToggle, storedColorScheme } from '@showcases/shared/color-scheme.js';
import lightThumb800 from './gallery/ev-operations-light-800.webp';
import lightThumb1600 from './gallery/ev-operations-light-1600.webp';
import lightThumbPng from './gallery/ev-operations-light-1200.png';
import darkThumb800 from './gallery/ev-operations-dark-800.webp';
import darkThumb1600 from './gallery/ev-operations-dark-1600.webp';
import darkThumbPng from './gallery/ev-operations-dark-1200.png';
import lctLightThumb800 from './gallery/logistics-control-tower-light-800.webp';
import lctLightThumb1600 from './gallery/logistics-control-tower-light-1600.webp';
import lctLightThumbPng from './gallery/logistics-control-tower-light-1200.png';
import lctDarkThumb800 from './gallery/logistics-control-tower-dark-800.webp';
import lctDarkThumb1600 from './gallery/logistics-control-tower-dark-1600.webp';
import lctDarkThumbPng from './gallery/logistics-control-tower-dark-1200.png';
import owdLightThumb800 from './gallery/offshore-wind-dispatch-light-800.webp';
import owdLightThumb1600 from './gallery/offshore-wind-dispatch-light-1600.webp';
import owdLightThumbPng from './gallery/offshore-wind-dispatch-light-1200.png';
import owdDarkThumb800 from './gallery/offshore-wind-dispatch-dark-800.webp';
import owdDarkThumb1600 from './gallery/offshore-wind-dispatch-dark-1600.webp';
import owdDarkThumbPng from './gallery/offshore-wind-dispatch-dark-1200.png';
import poLightThumb800 from './gallery/6g-programme-office-light-800.webp';
import poLightThumb1600 from './gallery/6g-programme-office-light-1600.webp';
import poLightThumbPng from './gallery/6g-programme-office-light-1200.png';
import poDarkThumb800 from './gallery/6g-programme-office-dark-800.webp';
import poDarkThumb1600 from './gallery/6g-programme-office-dark-1600.webp';
import poDarkThumbPng from './gallery/6g-programme-office-dark-1200.png';
import rcpLightThumb800 from './gallery/repair-centre-planner-light-800.webp';
import rcpLightThumb1600 from './gallery/repair-centre-planner-light-1600.webp';
import rcpLightThumbPng from './gallery/repair-centre-planner-light-1200.png';
import rcpDarkThumb800 from './gallery/repair-centre-planner-dark-800.webp';
import rcpDarkThumb1600 from './gallery/repair-centre-planner-dark-1600.webp';
import rcpDarkThumbPng from './gallery/repair-centre-planner-dark-1200.png';
// Generated with the hero tiles, see `hoverHotspots()`
import hotspots from './gallery/hero-hotspots.json';

const
    // Every product a showcase can be built on, in filter order, with the page its tag links to
    productUrls = {
        Gantt        : 'https://bryntum.com/products/gantt/',
        Scheduler    : 'https://bryntum.com/products/scheduler/',
        Calendar     : 'https://bryntum.com/products/calendar/',
        'Task Board' : 'https://bryntum.com/products/taskboard/',
        'AG Grid'    : 'https://www.ag-grid.com/',
        'AG Charts'  : 'https://www.ag-grid.com/charts/',
        'AG Studio'  : null
    },
    // Latest first, the first is also the featured one in index.html
    showcases   = [
        {
            title       : 'Repair Centre Planner',
            description : 'The repair jobs of a remanufacturing centre on its bays, coloured by whether their parts ' +
                'are in: move a job or bring an order forward and see the shortages, the late days and the freight.',
            products : ['Scheduler', 'AG Grid', 'AG Charts'],
            url      : './repair-centre-planner/',
            source   : 'https://github.com/bryntum/showcases/tree/main/repair-centre-planner',
            thumb    : {
                light  : { webp : `${rcpLightThumb800} 800w, ${rcpLightThumb1600} 1600w`, png : rcpLightThumbPng },
                dark   : { webp : `${rcpDarkThumb800} 800w, ${rcpDarkThumb1600} 1600w`, png : rcpDarkThumbPng },
                width  : 1200,
                height : 741
            }
        },
        {
            title       : '6G Programme Office',
            description : 'A Nordic operator\'s 6G rollout of 4,000 sites: drag the spectrum licence gate and see ' +
                'what a late award costs in launch date, coverage and capex, on the plan\'s own time axis.',
            products : ['Gantt', 'AG Grid', 'AG Charts'],
            url      : './6g-programme-office/',
            source   : 'https://github.com/bryntum/showcases/tree/main/6g-programme-office',
            thumb    : {
                light  : { webp : `${poLightThumb800} 800w, ${poLightThumb1600} 1600w`, png : poLightThumbPng },
                dark   : { webp : `${poDarkThumb800} 800w, ${poDarkThumb1600} 1600w`, png : poDarkThumbPng },
                width  : 1200,
                height : 741
            }
        },
        {
            title       : 'Offshore Wind Dispatch',
            description : 'Crew transfer vessels and helicopters for a 60 turbine wind farm, planned against the ' +
                'wave forecast: drag a crew onto a trip and see what it can still reach before the window closes.',
            products : ['Scheduler', 'AG Charts'],
            url      : './offshore-wind-dispatch/',
            source   : 'https://github.com/bryntum/showcases/tree/main/offshore-wind-dispatch',
            thumb    : {
                light  : { webp : `${owdLightThumb800} 800w, ${owdLightThumb1600} 1600w`, png : owdLightThumbPng },
                dark   : { webp : `${owdDarkThumb800} 800w, ${owdDarkThumb1600} 1600w`, png : owdDarkThumbPng },
                width  : 1200,
                height : 741
            }
        },
        {
            title       : 'Logistics Control Tower',
            description : '2,000 inbound shipments streaming live into AG Grid, next to the dock doors of a ' +
                'distribution centre, scheduled by the Bryntum engine.',
            products : ['Scheduler', 'AG Grid', 'AG Charts'],
            url      : './logistics-control-tower/',
            source   : 'https://github.com/bryntum/showcases/tree/main/logistics-control-tower',
            thumb    : {
                light  : { webp : `${lctLightThumb800} 800w, ${lctLightThumb1600} 1600w`, png : lctLightThumbPng },
                dark   : { webp : `${lctDarkThumb800} 800w, ${lctDarkThumb1600} 1600w`, png : lctDarkThumbPng },
                width  : 1200,
                height : 741
            }
        },
        {
            title       : 'EV Operations',
            description : 'A production line, a service center with DC fast chargers and a vehicle program, ' +
                'with a live simulation.',
            products : ['Scheduler', 'Gantt'],
            url      : './ev-operations/',
            source   : 'https://github.com/bryntum/showcases/tree/main/ev-operations',
            thumb    : {
                light  : { webp : `${lightThumb800} 800w, ${lightThumb1600} 1600w`, png : lightThumbPng },
                dark   : { webp : `${darkThumb800} 800w, ${darkThumb1600} 1600w`, png : darkThumbPng },
                width  : 1200,
                height : 741
            }
        }
    ],
    // One filter per product, also for those no showcase uses yet
    products    = Object.keys(productUrls),
    encodeHtml  = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`),
    // A product tag, a link to its product page when it has one
    tagHtml     = name => productUrls[name] ? `<a href="${productUrls[name]}">${encodeHtml(name)}</a>` : encodeHtml(name),
    // The media of the light screenshot sources: the viewer's choice, else the system setting
    lightMedia  = {
        light : 'all',
        dark  : 'not all'
    };

/**
 * Shows the light or the dark screenshots. The light sources of each `<picture>` (`data-scheme="light"`) come first
 * and match by their media, so only the shown screenshot loads
 * @param {'light'|'dark'|null} scheme The chosen mode, `null` to follow the system setting
 */
function syncScreenshots(scheme) {
    document.querySelectorAll('source[data-scheme="light"]').forEach(source =>
        source.media = lightMedia[scheme] ?? '(prefers-color-scheme: light)'
    );
}

function cardHtml({ title, description, url, source, products : names, thumb }) {
    return `
        <article class="card">
            <div class="thumb">
                <a href="${url}" tabindex="-1" aria-hidden="true">
                <picture>
                    <source type="image/webp" media="(prefers-color-scheme: light)" data-scheme="light"
                        srcset="${thumb.light.webp}" sizes="(max-width: 40rem) 100vw, (max-width: 64rem) 50vw, 23rem">
                    <source type="image/webp" srcset="${thumb.dark.webp}"
                        sizes="(max-width: 40rem) 100vw, (max-width: 64rem) 50vw, 23rem">
                    <source media="(prefers-color-scheme: light)" data-scheme="light" srcset="${thumb.light.png}">
                    <img src="${thumb.dark.png}" width="${thumb.width}" height="${thumb.height}" loading="lazy"
                        alt="${encodeHtml(title)} screenshot">
                </picture>
                </a>
            </div>
            <div class="body">
                <ul class="tags" aria-label="Built with">
                    ${names.map(name => `<li>${tagHtml(name)}</li>`).join('')}
                </ul>
                <h3><a href="${url}">${encodeHtml(title)}</a></h3>
                <p>${encodeHtml(description)}</p>
                <div class="links">
                    <a href="${url}">Live demo →</a>
                    <a href="${source}">Source</a>
                </div>
            </div>
        </article>`;
}

function renderCards(list) {
    list.innerHTML = showcases.map(showcase => `<li>${cardHtml(showcase)}</li>`).join('');

    return [...list.children];
}

function renderFilters(group, items, status) {
    const buttons = ['All', ...products].map(label => {
        const button = document.createElement('button');

        button.type        = 'button';
        button.textContent = label;
        button.setAttribute('aria-pressed', String(label === 'All'));

        // Listed, so the range shows, but not selectable until a showcase uses it
        if (label !== 'All' && !showcases.some(showcase => showcase.products.includes(label))) {
            button.disabled = true;
            button.title    = 'No showcase yet';
        }

        return button;
    });

    group.append(...buttons);
    group.hidden  = false;
    status.hidden = false;

    group.addEventListener('click', ({ target }) => {
        const
            pressed = target.closest('button'),
            product = pressed?.textContent === 'All' ? null : pressed?.textContent;

        if (!pressed) {
            return;
        }

        buttons.forEach(button => button.setAttribute('aria-pressed', String(button === pressed)));
        items.forEach((item, index) => item.hidden = Boolean(product) && !showcases[index].products.includes(product));

        const shown = items.filter(item => !item.hidden).length;

        status.textContent = `${shown} ${shown === 1 ? 'showcase' : 'showcases'} shown`;
    });
}

const items = renderCards(document.querySelector('[data-cards]'));

// One showcase needs no filter
if (showcases.length > 1) {
    renderFilters(document.querySelector('.filters'), items, document.querySelector('[data-filter-status]'));
}

// The screenshots in the chosen mode, before the lazy card thumbnail loads
syncScreenshots(storedColorScheme());

// The light / dark toggle shared with the showcases, before the GitHub button. It keeps the default `color-scheme` on
// the root and swaps the screenshots
document.querySelector('.site-actions').prepend(createColorSchemeToggle({
    apply : scheme => {
        document.documentElement.style.colorScheme = scheme;
        syncScreenshots(scheme);
    }
}));

// Where the hero's tiles lean, float and light up: beside the text, with a mouse, without reduced motion. Elsewhere,
// phones and touch tablets included, they are a still picture and no pointer listener is attached (gallery.css agrees)
const pointerEffects = matchMedia(
    '(width >= 60rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

/**
 * Runs `attach` while `pointerEffects` matches, with a signal that removes its listeners when it stops matching
 * @param {Function} attach Called with an `AbortSignal` for its `addEventListener` calls, returns an optional cleanup
 */
function whilePointerEffects(attach) {
    let controller, cleanup;

    const sync = () => {
        controller?.abort();
        cleanup?.();
        controller = cleanup = null;

        if (pointerEffects.matches) {
            controller = new AbortController();
            cleanup    = attach(controller.signal);
        }
    };

    pointerEffects.addEventListener('change', sync);
    sync();
}

/**
 * Leans the hero's component stack towards the pointer anywhere in the hero's band of the page, margins included,
 * as `--px` / `--py` from -1 to 1 (gallery.css): from the stack's centre to the band's edge on each side. Eases back
 * to rest when the pointer leaves the band or the hero scrolls away. The rectangles are read once per scroll or
 * resize, one write per frame
 * @param {HTMLElement} stack The `.hero-stack`
 */
function leanTowardsPointer(stack) {
    const
        hero  = stack.closest('.hero'),
        clamp = value => Math.max(-1, Math.min(1, value)),
        // -1 at the near edge, 0 at the centre, 1 at the far edge
        along = (value, start, centre, end) =>
            clamp((value - centre) / (value < centre ? centre - start : end - centre)),
        // The hero's height, the window's width
        measure = () => {
            const
                { top, bottom } = hero.getBoundingClientRect(),
                centre          = stack.getBoundingClientRect();

            return {
                area : { left : 0, right : document.documentElement.clientWidth, top, bottom },
                cx   : centre.left + centre.width / 2,
                cy   : centre.top + centre.height / 2
            };
        };

    whilePointerEffects(signal => {
        let frame = 0, inView = false, rects = null, pointer = null;

        const
            rest     = () => {
                cancelAnimationFrame(frame);
                frame = 0;
                stack.style.removeProperty('--px');
                stack.style.removeProperty('--py');
            },
            observer = new IntersectionObserver(([entry]) => {
                inView = entry.isIntersecting;
                inView || rest();
            });

        observer.observe(hero);
        addEventListener('scroll', () => rects = null, { passive : true, signal });
        addEventListener('resize', () => rects = null, { signal });
        // Out of the window
        document.documentElement.addEventListener('pointerleave', rest, { signal });

        addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
            if (!inView || pointerType !== 'mouse') {
                return;
            }

            pointer = [clientX, clientY];
            frame ||= requestAnimationFrame(() => {
                frame = 0;
                rects ??= measure();

                const
                    { area, cx, cy } = rects,
                    [x, y]           = pointer;

                if (x < area.left || x > area.right || y < area.top || y > area.bottom) {
                    rest();
                    return;
                }

                stack.style.setProperty('--px', along(x, area.left, cx, area.right).toFixed(3));
                stack.style.setProperty('--py', along(y, area.top, cy, area.bottom).toFixed(3));
            });
        }, { passive : true, signal });

        return () => {
            observer.disconnect();
            rest();
        };
    });
}

leanTowardsPointer(document.querySelector('.hero-stack'));

// The hover micro-interactions on the hero tiles, see `hoverHotspots()`
const setVars = (element, values) => Object.entries(values).forEach(([name, value]) =>
    element.style.setProperty(`--${name}`, value));

/**
 * The hotspot of a tile at a point of its screenshot: the smallest rectangle of a `box` tile there, the row of a `row`
 * tile, `true` inside the plot of the `chart` tile
 * @param {Object} spec The tile's entry in hero-hotspots.json
 * @param {Number} px Percentage across the screenshot
 * @param {Number} py Percentage down the screenshot
 * @returns {Number[]|Boolean|undefined}
 */
function hotspotAt({ kind, r, plot }, px, py) {
    const inside = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h;

    if (kind === 'chart') {
        return inside(plot);
    }

    if (kind === 'row') {
        return r.find(([y, h]) => py >= y && py < y + h);
    }

    // The innermost of nested ones, like a chart inside a dashboard panel: the smallest
    return r.filter(inside).reduce((best, rect) => !best || rect[2] * rect[3] < best[2] * best[3] ? rect : best,
        undefined);
}

/**
 * Moves the chart's crosshair to the nearest month, the dot to the nearest series point on it, and shows its value
 */
function showChartPoint({ spot, dot, bubble }, { x : months, cats, series }, px, py) {
    const
        i       = months.reduce((best, x, index) => Math.abs(x - px) < Math.abs(months[best] - px) ? index : best, 0),
        nearest = series.reduce((best, s) => Math.abs(s.y[i] - py) < Math.abs(best.y[i] - py) ? s : best),
        x       = months[i],
        y       = nearest.y[i];

    setVars(spot, { x });
    setVars(dot, { x, y });
    // Kept inside the tile at the ends of the axis
    setVars(bubble, { x, y, shift : x < 20 ? '-15%' : x > 80 ? '-85%' : '-50%' });
    bubble.textContent = `${cats[i]} · ${nearest.name} ${nearest.v[i]}k`;
}

/**
 * `?hotspots`: outlines every hotspot of every tile at once, to check them against the screenshots
 * @param {Function} layerOf Returns the hotspot layer of a tile
 */
function outlineHotspots(stack, layerOf) {
    stack.querySelectorAll('.tile').forEach(tile => {
        const
            { layer, spec } = layerOf(tile),
            outline         = (values, point) => {
                const element = document.createElement('i');

                element.className = point ? 'outline point' : 'outline';
                setVars(element, values);
                layer.append(element);
            };

        layer.dataset.debug = '';

        if (spec.kind === 'chart') {
            const [x, y, w, h] = spec.plot;

            outline({ x, y, w, h });
            spec.series.forEach(series => series.y.forEach((y, i) => outline({ x : spec.x[i], y }, true)));
        }
        else {
            spec.r.forEach(r => outline(spec.kind === 'row' ? { x : 0, y : r[0], w : 100, h : r[1] } :
                { x : r[0], y : r[1], w : r[2], h : r[3] }));
        }
    });
}

/**
 * Lights up the real element under the pointer on the hovered hero tile: a card, a bar or a day glows, the grid row
 * gets a band, the chart a crosshair with the nearest point's value. The positions come from the rendered components
 * (gallery/hero-hotspots.json, percentages of the screenshot, made by the tile render script), in a layer inside the
 * tile so the tilt moves it too. Only with `pointerEffects`; CSS shows it on the hovered tile only
 * @param {HTMLElement} stack The `.hero-stack`
 */
function hoverHotspots(stack) {
    const
        layers  = new Map(),
        // The layer over a tile's screenshot with the elements the effect moves, made on first use
        layerOf = tile => {
            if (!layers.has(tile)) {
                const
                    spec  = hotspots[tile.dataset.tile],
                    layer = document.createElement('span');

                layer.className    = 'hot';
                layer.dataset.kind = spec.kind;
                layer.innerHTML    = '<i class="spot"></i><i class="dot"></i><b class="bubble"></b>';
                spec.plot && setVars(layer, { top : spec.plot[1], height : spec.plot[3] });
                tile.append(layer);

                const [spot, dot, bubble] = layer.children;

                layers.set(tile, { layer, spec, spot, dot, bubble });
            }

            return layers.get(tile);
        };

    if (new URLSearchParams(location.search).has('hotspots')) {
        outlineHotspots(stack, layerOf);
    }

    whilePointerEffects(signal => {
        // Built ahead, so the first hover only moves a glow
        (globalThis.requestIdleCallback ?? setTimeout)(() => stack.querySelectorAll('.tile').forEach(layerOf));

        stack.addEventListener('pointermove', ({ target, pointerType, offsetX, offsetY }) => {
            if (pointerType !== 'mouse' || target.localName !== 'img') {
                return;
            }

            // The offset is in the image's own, untilted coordinates
            const
                parts = layerOf(target.closest('.tile')),
                px    = offsetX / target.clientWidth * 100,
                py    = offsetY / target.clientHeight * 100,
                hit   = hotspotAt(parts.spec, px, py);

            parts.layer.toggleAttribute('data-on', Boolean(hit));

            if (hit === true) {
                showChartPoint(parts, parts.spec, px, py);
            }
            else if (hit) {
                setVars(parts.spot, parts.spec.kind === 'row' ? { y : hit[0], h : hit[1] } :
                    { x : hit[0], y : hit[1], w : hit[2], h : hit[3] });
            }
        }, { signal });
    });
}

hoverHotspots(document.querySelector('.hero-stack'));
