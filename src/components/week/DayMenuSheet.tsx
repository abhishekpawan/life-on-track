import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { Copy, Trash2 } from '../ui/icons';
import { CopyDayGrid } from './CopyDayGrid';
import { ConfirmStep, MenuRow, StepBack } from './SheetParts';
import { copiedMessage, removedMessage } from './resultMessage';
import { useSheetBack } from '../plan/useSheetBack';
import { usePlanActions } from '../../hooks/data';
import { formatDayLong, formatDayShort } from '../../utils/date';
import type { CopyMode, Day } from '../../types/domain';

type Step = 'menu' | 'copy' | 'clear';

interface DayMenuSheetProps {
    visible: boolean;
    /** The day the menu is for (kept while the sheet slides away). */
    day: Day | null;
    /** The shown week's Monday: the copy grid shows that week and the next. */
    monday: Day;
    /** How many entries the day has, for the confirm. */
    entryCount: number;
    onClose: () => void;
    onResult: (text: string) => void;
}

/** The day's ⋯ menu: Copy day to… (a 14-day grid) and Clear day (asks first). */
export function DayMenuSheet({ visible, day, monday, entryCount, onClose, onResult }: DayMenuSheetProps) {
    const actions = usePlanActions();
    const [step, setStep] = useState<Step>('menu');
    useEffect(() => {
        if (visible) setStep('menu');
    }, [visible]);
    useSheetBack(visible, () => (step === 'menu' ? onClose() : setStep('menu')));

    const copy = async (targets: Day[], mode: CopyMode) => {
        if (!day) return;
        const n = await actions.copyDay(day, targets, mode);
        if (n === null) return;
        onClose();
        onResult(copiedMessage(n, mode));
    };
    const clear = async () => {
        if (!day) return;
        const n = await actions.clearDays(day, day);
        if (n === null) return;
        onClose();
        onResult(removedMessage(n));
    };

    const title = !day ? '' : step === 'copy' ? `Copy ${formatDayShort(day)} to…` : step === 'clear' ? 'Clear day' : formatDayLong(day);
    return (
        <BottomSheet visible={visible} onClose={onClose} title={title} backdropLabel="Close day menu">
            {day ? (
                <View>
                    {step !== 'menu' ? <StepBack onPress={() => setStep('menu')} /> : null}
                    {step === 'menu' ? (
                        <>
                            <MenuRow Icon={Copy} label="Copy day to…" hint="This week or next" onPress={() => setStep('copy')} />
                            <MenuRow Icon={Trash2} label="Clear day" danger onPress={() => setStep('clear')} />
                        </>
                    ) : null}
                    {step === 'copy' ? <CopyDayGrid from={day} monday={monday} onCopy={copy} /> : null}
                    {step === 'clear' ? (
                        <ConfirmStep
                            text={entryCount === 0 ? `Nothing is planned on ${formatDayLong(day)}.` : `Remove everything planned on ${formatDayLong(day)}? That is ${entryCount} ${entryCount === 1 ? 'item' : 'items'}.`}
                            confirmLabel="Clear day"
                            onConfirm={clear}
                            onCancel={() => setStep('menu')}
                        />
                    ) : null}
                </View>
            ) : null}
        </BottomSheet>
    );
}
