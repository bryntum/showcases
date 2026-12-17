import {
    CellStyleModule, ClientSideRowModelApiModule, ClientSideRowModelModule, ColumnApiModule, ExternalFilterModule,
    ModuleRegistry, NumberEditorModule,
    RenderApiModule, RowApiModule, RowAutoHeightModule, RowSelectionModule, TooltipModule,
    enableDevValidations, themeQuartz
} from 'ag-grid-community';
import { LicenseManager, RowGroupingModule, SparklinesModule } from 'ag-grid-enterprise';
import { AgChartsCommunityModule } from 'ag-charts-community';

/**
 * AG Grid setup, once per page: the licence key, the modules the parts grid uses and a theme on the showcase's CSS
 * variables.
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
    RowSelectionModule,
    // A long description takes a second line on a phone
    RowAutoHeightModule,
    CellStyleModule,
    // The quantity needed and the stock on hand are typed in the grid
    NumberEditorModule,
    // A description that does not fit its cell is shown whole on hover
    TooltipModule,
    ExternalFilterModule,
    RowGroupingModule,
    // The projected stock sparklines, drawn by AG Charts (Community)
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
    browserColorScheme                     : 'inherit',
    fontFamily                             : 'inherit',
    fontSize                               : 13,
    headerFontSize                         : 12,
    headerFontWeight                       : 'var(--rc-header-weight)',
    backgroundColor                        : 'var(--rc-surface)',
    foregroundColor                        : 'var(--rc-text)',
    textColor                              : 'var(--rc-text)',
    subtleTextColor                        : 'var(--rc-text-3)',
    accentColor                            : 'var(--rc-brand)',
    borderColor                            : 'var(--rc-line)',
    headerBackgroundColor                  : 'var(--rc-surface-2)',
    headerTextColor                        : 'var(--rc-text-2)',
    headerRowBorder                        : { color : 'var(--rc-border)' },
    chromeBackgroundColor                  : 'var(--rc-surface-2)',
    rowHoverColor                          : 'var(--rc-hover-tint)',
    headerCellBackgroundTransitionDuration : '0s',
    selectedRowBackgroundColor             : 'var(--rc-brand-soft)',
    oddRowBackgroundColor                  : 'var(--rc-surface)',
    // The plan's row height (RepairSchedule), so the two read as one table
    rowHeight                              : 28,
    headerHeight                           : 36,
    spacing                                : 6,
    cellHorizontalPadding                  : 10,
    wrapperBorder                          : false,
    wrapperBorderRadius                    : 0,
    borderRadius                           : 4
});
