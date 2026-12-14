import type { PlanEntry, SessionStatus } from '../../types/domain';

export type SessionScreenProps = {
    visible: boolean;
    /** The planned workout being done or edited (kind 'workout'); its `day` is the session's day. */
    entry: PlanEntry | null;
    /** After a successful save, with the status saved. The screen has already closed itself through `onClose`. */
    onFinished?: (status: SessionStatus) => void;
    onClose: () => void;
};

/** M2 contract stub (docs/spec/m2-contract.md): the Session agent builds it. The props are fixed. */
export function SessionScreen(_props: SessionScreenProps) {
    return null;
}
