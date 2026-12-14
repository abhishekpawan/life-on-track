import { Platform } from 'react-native';
import Constants from 'expo-constants';

/** "0.1.0 (3)": the version and the build number (Android's versionCode), so a report can be matched to a release. */
export function appVersionLabel(): string {
    const config = Constants.expoConfig;
    const version = config?.version ?? '?';
    const build = Platform.OS === 'ios' ? config?.ios?.buildNumber : config?.android?.versionCode;
    return build ? `${version} (${build})` : version;
}
