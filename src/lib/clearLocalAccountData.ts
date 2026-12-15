import AsyncStorage from '@react-native-async-storage/async-storage';
import { queryClient, queryPersister } from './queryClient';
import { ANALYTICS_OFF_KEY } from './analytics';
import { log } from './log';
import { cancelReminders } from './notifications';

/** Sign-out's last step: forgets everything the phone kept about the account (each part is best effort and never throws). */
export async function clearLocalAccountData(): Promise<void> {
  // Clear all AsyncStorage data (including Supabase session storage)
  // This ensures no cached auth data persists. The "Share usage data" switch is a device setting, not account data, so it is
  // put back: signing out should not change it.
  try {
    const kept = (await AsyncStorage.multiGet([ANALYTICS_OFF_KEY])).filter((entry): entry is [string, string] => entry[1] !== null);
    await AsyncStorage.clear();
    if (kept.length > 0) await AsyncStorage.multiSet(kept);
  } catch (storageErr) {
    // Continue even if storage clear fails
    log.warn('auth.signout.failed', 'Could not clear the saved data on sign-out', { step: 'storage', error: storageErr });
  }

  // Clear in-memory query cache so no data persists across accounts
  try {
    queryClient.clear();
    // Also drop the copy saved on disk for the next launch.
    await queryPersister.removeClient();
  } catch (queryErr) {
    log.warn('auth.signout.failed', 'Could not clear the data cache on sign-out', { step: 'cache', error: queryErr });
  }

  // The next person to sign in on this phone must not get this account's reminders.
  try {
    await cancelReminders();
  } catch (reminderErr) {
    log.warn('auth.signout.failed', 'Could not cancel the scheduled reminders on sign-out', { step: 'reminders', error: reminderErr });
  }
}
