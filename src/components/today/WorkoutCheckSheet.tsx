import React from 'react';
import { BottomSheet } from '../ui/BottomSheet';
import { Check, CircleDashed, Minus, RotateCcw } from '../ui/icons';
import type { SessionStatus } from '../../types/domain';
import { Tile } from './CheckSheet';

export type WorkoutCheckChoice = SessionStatus | 'clear';

/**
 * What a workout's check can be: done as planned, partly (opens the session screen), skipped, or cleared. A note ("Rest",
 * "Football") has no sets: Done, Skipped, Clear.
 */
export function WorkoutCheckSheet({ visible, title, isNote, canDoPlanned, status, onChoose, onClose }: {
    visible: boolean;
    title: string;
    isNote: boolean;
    /** The workout's sets are known (its data has loaded), so "Done as planned" can be saved. */
    canDoPlanned: boolean;
    status: SessionStatus | undefined;
    onChoose: (choice: WorkoutCheckChoice) => void;
    onClose: () => void;
}) {
    return (
        <BottomSheet visible={visible} onClose={onClose} title={title} subtitle="How did it go?" backdropLabel="Close the workout choices">
            <Tile
                Icon={Check}
                label={isNote ? 'Done' : 'Done as planned'}
                disabled={!isNote && !canDoPlanned}
                selected={status === 'done'}
                onPress={() => onChoose('done')}
            />
            {isNote ? null : <Tile Icon={CircleDashed} label="Partly…" hint="Tick the sets you did" selected={status === 'partial'} onPress={() => onChoose('partial')} />}
            <Tile Icon={Minus} label="Skipped" selected={status === 'skipped'} onPress={() => onChoose('skipped')} />
            {status ? <Tile Icon={RotateCcw} label="Clear" hint="Back to not tracked" onPress={() => onChoose('clear')} /> : null}
        </BottomSheet>
    );
}
