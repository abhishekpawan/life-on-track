import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { log } from '../../lib/log';

const HINT_KEY = 'hint.today_check_seen';

/**
 * The one-time hint under Today's first slot card. `show` is false until the stored flag has been read (so it never flashes for
 * someone who has dismissed it) and after `dismiss`. Not account data: a plain flag on the phone.
 */
export function useCheckHint(): { show: boolean; dismiss: () => void } {
    const [seen, setSeen] = useState<boolean | null>(null);

    useEffect(() => {
        let alive = true;
        AsyncStorage.getItem(HINT_KEY)
            .then((value) => alive && setSeen(value === '1'))
            .catch((error) => {
                log.warn('settings.save.failed', 'Reading a hint flag failed', { which: 'hint', op: 'load', error });
                if (alive) setSeen(true);
            });
        return () => {
            alive = false;
        };
    }, []);

    const dismiss = () => {
        if (seen !== false) return;
        setSeen(true);
        AsyncStorage.setItem(HINT_KEY, '1').catch((error) =>
            log.warn('settings.save.failed', 'Reading a hint flag failed', { which: 'hint', op: 'save', error })
        );
    };

    return { show: seen === false, dismiss };
}
