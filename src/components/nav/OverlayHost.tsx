import React, { createContext, useContext, useEffect, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * Lets a sheet or a full-screen editor inside a tab cover the tab bar. The tab bar is drawn over the tab panes; while at
 * least one layer is open the panes are drawn above the bar instead (App.tsx), so what is open inside a pane covers it.
 *
 * - `OverlayProvider` wraps the app's screen area (App.tsx).
 * - `useOverlayLayer(open)`: call it with "this sheet / editor is on screen". `BottomSheet` does it for every sheet; a
 *   full-screen editor does it with its own `visible`.
 * - `useOverlayOpen()`: true while any layer is open (App.tsx reads it).
 * The counter is state in a context, so no ref is read while rendering.
 */
const OpenLayersContext = createContext(0);
const SetOpenLayersContext = createContext<Dispatch<SetStateAction<number>>>(() => {});

export function OverlayProvider({ children }: { children: React.ReactNode }) {
    const [layers, setLayers] = useState(0);
    return (
        <SetOpenLayersContext.Provider value={setLayers}>
            <OpenLayersContext.Provider value={layers}>{children}</OpenLayersContext.Provider>
        </SetOpenLayersContext.Provider>
    );
}

/** Counts this component as an open layer for as long as `open` is true. */
export function useOverlayLayer(open: boolean): void {
    const setLayers = useContext(SetOpenLayersContext);
    useEffect(() => {
        if (!open) return;
        setLayers((n) => n + 1);
        return () => setLayers((n) => Math.max(0, n - 1));
    }, [open, setLayers]);
}

/** True while a sheet or editor is open over the tab bar. */
export function useOverlayOpen(): boolean {
    return useContext(OpenLayersContext) > 0;
}

/**
 * How much of the screen's bottom edge the area a sheet is rendered in already leaves free (px). In the tabs it is 0: the panes
 * run to the screen's bottom edge, so a sheet pads its own content above the navigation bar. A screen that pads itself above the
 * navigation bar (the Profile overlay in App.tsx) provides its inset here, so the sheet does not pad twice.
 */
export const SheetContainerPadContext = createContext(0);
export function useSheetContainerPad(): number {
    return useContext(SheetContainerPadContext);
}
