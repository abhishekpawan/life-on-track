/**
 * The look of every bottom sheet in the app, so they stay in line. A raised surface: white in light mode, gray-900 in dark
 * mode, with tiles and controls one step in from it (gray-100 in light, gray-800 in dark), like controls inside a card.
 * Class names are written out in full here so Tailwind can see them.
 */

/** The sheet itself (rounded top, side padding). Heights and the bottom padding are set by each sheet. */
export const SHEET_CLASS = 'bg-white dark:bg-gray-900 rounded-t-[28px] px-4 pt-2.5';
export const SHEET_HANDLE_CLASS = 'w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700 self-center mb-3.5';
export const SHEET_TITLE_CLASS = 'text-xl font-extrabold tracking-tight text-gray-900 dark:text-white';
export const SHEET_SUBTITLE_CLASS = 'text-xs text-gray-500 dark:text-gray-400';
export const SHEET_CLOSE_CLASS = 'w-9 h-9 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800';

/** A tile on the sheet (a choice, a row of the list). */
export const SHEET_TILE_CLASS = 'rounded-[18px] border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800';
/** A quiet full-width button at the bottom of a sheet (Cancel). */
export const SHEET_BUTTON_CLASS = 'bg-gray-100 dark:bg-gray-800';

export const SHEET_SCRIM_COLOR = 'rgba(0,0,0,0.52)';
export const SHEET_CLOSE_ICON_SIZE = 18;

export const SHEET_SHADOW = {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 16,
} as const;
