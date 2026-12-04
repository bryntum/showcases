import {
    CellStyleModule, ClientSideRowModelApiModule, ClientSideRowModelModule, ColumnApiModule, EventApiModule,
    ExternalFilterModule, ModuleRegistry, QuickFilterModule, RenderApiModule, RowApiModule, RowSelectionModule,
    RowStyleModule, ScrollApiModule, enableDevValidations, themeQuartz
} from 'ag-grid-community';
import { LicenseManager, RowGroupingModule, SparklinesModule } from 'ag-grid-enterprise';
import { AgChartsCommunityModule } from 'ag-charts-community';

/**
 * AG Grid setup, once per page: the licence key, the modules the site portfolio uses and a theme on the showcase's
 * CSS variables.
 *
 * AG Grid Enterprise is a separately licensed third-party library, not part of Bryntum. The key is read at build time
 * from `VITE_AG_LICENSE_KEY` (a gitignored `.env.local` at the repository root). Without it AG Grid runs unlicensed:
 * it shows its watermark and logs a licence notice in the console.
 *
 * Learn more:
 * https://www.ag-grid.com/javascript-data-grid/modules/
 * https://www.ag-grid.com/javascript-data-grid/theming/
 * https://www.ag-grid.com/javascript-data-grid/license-install/
 */

const licenseKey = import.meta.env.VITE_AG_LICENSE_KEY;

if (licenseKey) {
    LicenseManager.setLicenseKey(licenseKey);
}

ModuleRegistry.registerModules([
    ClientSideRowModelModule,
    ClientSideRowModelApiModule,
    RowApiModule,
    ColumnApiModule,
    RenderApiModule,
    ScrollApiModule,
    EventApiModule,
    RowSelectionModule,
    RowStyleModule,
    CellStyleModule,
    QuickFilterModule,
    ExternalFilterModule,
    RowGroupingModule,
    // The readiness sparklines, drawn by AG Charts (Community)
    SparklinesModule.with(AgChartsCommunityModule)
]);

// Explains a misconfiguration in the console during development, left out of the build
if (import.meta.env.DEV) {
    enableDevValidations();
}

/**
 * The Quartz theme on the showcase's CSS variables (resources/tokens.css). They follow light and dark mode
 * (light-dark()), so the grid follows the shell's light / dark switch with no code: one theme for both modes
 */
export const agTheme = themeQuartz.withParams({
    // The `color-scheme` of the page (scrollbars, inputs), not one of AG Grid's own
    browserColorScheme              : 'inherit',
    fontFamily                      : 'inherit',
    fontSize                        : 13,
    headerFontSize                  : 12,
    headerFontWeight                : 600,
    backgroundColor                 : 'var(--po-surface)',
    foregroundColor                 : 'var(--po-text)',
    textColor                       : 'var(--po-text)',
    subtleTextColor                 : 'var(--po-text-3)',
    accentColor                     : 'var(--po-brand)',
    borderColor                     : 'var(--po-line)',
    headerBackgroundColor           : 'var(--po-surface)',
    headerTextColor                 : 'var(--po-text-2)',
    headerRowBorder                 : { color : 'var(--po-border)' },
    chromeBackgroundColor           : 'var(--po-surface-2)',
    rowHoverColor                   : 'color-mix(in srgb, var(--po-brand) 5%, transparent)',
    selectedRowBackgroundColor      : 'var(--po-brand-soft)',
    oddRowBackgroundColor           : 'var(--po-surface)',
    // Read by the row heights of the tablet and the phone too (resources/tokens.css)
    rowHeight                       : 32,
    headerHeight                    : 36,
    spacing                         : 6,
    cellHorizontalPadding           : 10,
    wrapperBorder                   : false,
    wrapperBorderRadius             : 0,
    borderRadius                    : 4,
    headerColumnResizeHandleDisplay : 'none'
});
