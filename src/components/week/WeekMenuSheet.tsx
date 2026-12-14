import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { Bookmark, CalendarPlus, LayoutTemplate, Trash2 } from '../ui/icons';
import { ConfirmStep, MenuRow, ModeButtons, StepBack } from './SheetParts';
import { ApplyTemplateStep, SaveTemplateStep, TemplateListStep } from './TemplateSteps';
import { copiedMessage, removedMessage } from './resultMessage';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useSheetBack } from '../plan/useSheetBack';
import { usePlanActions, useTemplates } from '../../hooks/data';
import { addDays, formatWeekRange } from '../../utils/date';
import type { CopyMode, Day, WeekTemplate } from '../../types/domain';

type Step = 'menu' | 'last' | 'save' | 'templates' | 'apply' | 'delete' | 'clear';

const TITLES: Record<Step, string> = {
    menu: 'Week',
    last: 'Copy last week',
    save: 'Save week as template',
    templates: 'Apply template',
    apply: 'Apply template',
    delete: 'Delete template',
    clear: 'Clear week',
};

interface WeekMenuSheetProps {
    visible: boolean;
    monday: Day;
    /** How many entries the shown week has, for the confirm. */
    entryCount: number;
    onClose: () => void;
    onResult: (text: string) => void;
}

/** The header's ⋯ menu: copy last week, save the week as a template, apply a template, clear the week. */
export function WeekMenuSheet({ visible, monday, entryCount, onClose, onResult }: WeekMenuSheetProps) {
    const actions = usePlanActions();
    const { templates } = useTemplates();
    const keyboard = useKeyboardHeight();
    const [step, setStep] = useState<Step>('menu');
    const [chosen, setChosen] = useState<WeekTemplate | null>(null);
    useEffect(() => {
        if (visible) setStep('menu');
    }, [visible]);
    useSheetBack(visible, () => (step === 'menu' ? onClose() : setStep(step === 'apply' || step === 'delete' ? 'templates' : 'menu')));

    const finish = (text: string) => {
        onClose();
        onResult(text);
    };
    const copyLast = async (mode: CopyMode) => {
        const n = await actions.copyWeek(addDays(monday, -7), monday, mode);
        if (n !== null) finish(copiedMessage(n, mode));
    };
    const save = async (name: string) => {
        const replaced = templates.some((t) => t.name.trim().toLowerCase() === name.toLowerCase());
        if (await actions.saveTemplate(monday, name)) finish(replaced ? `Replaced template “${name}”` : `Saved template “${name}”`);
    };
    const apply = async (mode: CopyMode) => {
        if (!chosen) return;
        const n = await actions.applyTemplate(chosen.id, monday, mode);
        if (n !== null) finish(copiedMessage(n, mode));
    };
    const remove = async () => {
        if (!chosen) return;
        if (await actions.deleteTemplate(chosen.id)) {
            onResult(`Deleted template “${chosen.name}”`);
            setStep('templates');
        }
    };
    const clear = async () => {
        const n = await actions.clearDays(monday, addDays(monday, 6));
        if (n !== null) finish(removedMessage(n));
    };

    const title = step === 'menu' ? formatWeekRange(monday) : step === 'apply' && chosen ? chosen.name : TITLES[step];
    return (
        <BottomSheet visible={visible} onClose={onClose} title={title} backdropLabel="Close week menu" style={{ marginBottom: keyboard }}>
            <View>
                {step !== 'menu' ? <StepBack onPress={() => setStep(step === 'apply' || step === 'delete' ? 'templates' : 'menu')} /> : null}
                {step === 'menu' ? (
                    <>
                        <MenuRow Icon={CalendarPlus} label="Copy last week" hint={formatWeekRange(addDays(monday, -7))} onPress={() => setStep('last')} />
                        <MenuRow Icon={Bookmark} label="Save week as template" onPress={() => setStep('save')} />
                        <MenuRow Icon={LayoutTemplate} label="Apply template…" hint={templates.length ? `${templates.length} saved` : 'None saved yet'} onPress={() => setStep('templates')} />
                        <MenuRow Icon={Trash2} label="Clear week" danger onPress={() => setStep('clear')} />
                    </>
                ) : null}
                {step === 'last' ? <LastWeekStep monday={monday} onCopy={copyLast} /> : null}
                {step === 'save' ? <SaveTemplateStep templates={templates} onSave={save} /> : null}
                {step === 'templates' ? (
                    <TemplateListStep
                        templates={templates}
                        onPick={(t) => {
                            setChosen(t);
                            setStep('apply');
                        }}
                        onDelete={(t) => {
                            setChosen(t);
                            setStep('delete');
                        }}
                    />
                ) : null}
                {step === 'apply' && chosen ? <ApplyTemplateStep template={chosen} monday={monday} onApply={apply} /> : null}
                {step === 'delete' && chosen ? (
                    <ConfirmStep text={`Delete the template “${chosen.name}”? Weeks you already planned from it stay as they are.`} confirmLabel="Delete" onConfirm={remove} onCancel={() => setStep('templates')} />
                ) : null}
                {step === 'clear' ? (
                    <ConfirmStep
                        text={entryCount === 0 ? `Nothing is planned in ${formatWeekRange(monday)}.` : `Remove everything planned in ${formatWeekRange(monday)}? That is ${entryCount} ${entryCount === 1 ? 'item' : 'items'}.`}
                        confirmLabel="Clear week"
                        onConfirm={clear}
                        onCancel={() => setStep('menu')}
                    />
                ) : null}
            </View>
        </BottomSheet>
    );
}

function LastWeekStep({ monday, onCopy }: { monday: Day; onCopy: (mode: CopyMode) => void }) {
    return (
        <View>
            <Text className="text-base text-gray-700 dark:text-gray-300 mb-4 leading-6">
                Copy {formatWeekRange(addDays(monday, -7))} onto {formatWeekRange(monday)}.
            </Text>
            <ModeButtons replaceLabel="Replace this week" onFill={() => onCopy('fill')} onReplace={() => onCopy('replace')} />
        </View>
    );
}
