import { Alert } from 'react-native';

/** The one place a failed action tells the user: a single alert with a short human sentence. */
export function showError(message: string): void {
    Alert.alert('Something went wrong', message);
}
