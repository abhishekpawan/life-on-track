const { withGradleProperties, withAppBuildGradle, withPodfile } = require('@expo/config-plugins');

/**
 * Bakes build optimizations into the native Android project so they survive
 * `npx expo prebuild --clean`. Settings and reasons: docs/release/build.md.
 */
function withBuildOptimizations(config) {
  // ── 1. gradle.properties ──────────────────────────────────────────────────
  config = withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;

    const set = (key, value) => {
      const existing = props.find((p) => p.type === 'property' && p.key === key);
      if (existing) {
        existing.value = value;
      } else {
        props.push({ type: 'property', key, value });
      }
    };

    // Only build for arm64-v8a (64-bit ARM) — covers 99% of modern devices
    set('reactNativeArchitectures', 'arm64-v8a');
    // Enable R8 code shrinking / obfuscation in release builds
    set('android.enableMinifyInReleaseBuilds', 'true');
    // Remove unused resources in release builds
    set('android.enableShrinkResourcesInReleaseBuilds', 'true');
    // Compress PNG images in release builds (already default but explicit)
    set('android.enablePngCrunchInReleaseBuilds', 'true');
    // The template's 512 MB Metaspace is too small for R8 once the release build has a few native libraries.
    set('org.gradle.jvmargs', '-Xmx4096m -XX:MaxMetaspaceSize=1536m');

    return cfg;
  });

  // ── 2. app/build.gradle — NDK abiFilters ─────────────────────────────────
  config = withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes('abiFilters "arm64-v8a"')) {
      return cfg; // already present, skip
    }

    // Insert ndk block after the buildConfigField line inside defaultConfig
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /(buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL"[^\n]*\n)/,
      '$1\n        ndk {\n            abiFilters "arm64-v8a"\n        }\n'
    );

    // The anchor line above can disappear in a newer Expo/RN template; fail the prebuild instead of silently skipping.
    if (!cfg.modResults.contents.includes('abiFilters "arm64-v8a"')) {
      throw new Error(
        'withBuildOptimizations: could not insert ndk abiFilters into android/app/build.gradle ' +
          '(anchor line REACT_NATIVE_RELEASE_LEVEL not found). Update the plugin in app.config.js.'
      );
    }

    return cfg;
  });

  return config;
}

const MIN_IOS_POD_TARGET = '16.4';

/**
 * Xcode 27 refuses to build any target below iOS 15.0, and several pods (GoogleSignIn, AppAuth, SDWebImage,
 * RNSVG, AsyncStorage...) still declare 9.0 to 13.4. Raise those to the app's own minimum (16.4 since Expo SDK 56) in the Podfile's
 * post_install, so the change survives `expo prebuild --clean`. Real devices are unaffected (the app needs 16.4).
 */
function withMinimumPodDeploymentTarget(config) {
  return withPodfile(config, (cfg) => {
    const marker = '# withMinimumPodDeploymentTarget';
    if (cfg.modResults.contents.includes(marker)) return cfg;

    const anchor = /post_install do \|installer\|\n/;
    if (!anchor.test(cfg.modResults.contents)) {
      throw new Error('withMinimumPodDeploymentTarget: post_install block not found in ios/Podfile. Update the plugin in app.config.js.');
    }
    cfg.modResults.contents = cfg.modResults.contents.replace(
      anchor,
      `$&    ${marker}\n` +
        `    installer.pods_project.targets.each do |target|\n` +
        `      target.build_configurations.each do |bc|\n` +
        `        if bc.build_settings['IPHONEOS_DEPLOYMENT_TARGET'].to_f < ${MIN_IOS_POD_TARGET}\n` +
        `          bc.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN_IOS_POD_TARGET}'\n` +
        `        end\n` +
        `      end\n` +
        `    end\n`
    );
    return cfg;
  });
}

// Google Sign-In on iOS returns to the app through the reversed iOS client ID as a URL scheme. Without a Firebase config file
// the plugin refuses to run unless it is given one, on every platform. The app is Android-only for now (the scheme is unused
// there), so a placeholder stands in until EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID is set.
const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const googleIosUrlScheme = `com.googleusercontent.apps.${googleIosClientId ? googleIosClientId.replace('.apps.googleusercontent.com', '') : 'not-set'}`;

export default {
  expo: {
    experiments: { reactCompiler: true },
    name: 'Life on Track',
    slug: 'life-on-track',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    scheme: 'lifeontrack',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.novarex.lifeontrack',
    },
    android: {
      package: 'com.novarex.lifeontrack',
      // Raise by one for every build installed over the last one (Android refuses a build that is not higher). `version` above
      // changes once per release (CHANGELOG.md says how).
      versionCode: 2,
      // Stops Android copying app data into Google/device backups (adb backup, cloud restore on another device).
      allowBackup: false,
      // Not used by the app; blocked so no library can add them back to the merged manifest.
      blockedPermissions: [
        'android.permission.RECORD_AUDIO',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.USE_BIOMETRIC',
        'android.permission.USE_FINGERPRINT',
      ],
      adaptiveIcon: {
        foregroundImage: './assets/android-icon-foreground.png',
        monochromeImage: './assets/android-icon-monochrome.png',
        backgroundColor: '#FFFFFF',
      },
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-router',
      // Expo SDK 56 asks for these two plugins (the date picker and the status bar set their native defaults through them).
      '@react-native-community/datetimepicker',
      'expo-status-bar',
      [
        // Nunito, the app's font: the files are copied into the app and src/theme/fonts adds the family to every
        // Text and TextInput (see metro.config.js).
        'expo-font',
        {
          fonts: [
            './assets/fonts/Nunito-Regular.ttf',
            './assets/fonts/Nunito-Medium.ttf',
            './assets/fonts/Nunito-SemiBold.ttf',
            './assets/fonts/Nunito-Bold.ttf',
            './assets/fonts/Nunito-ExtraBold.ttf',
          ],
        },
      ],
      [
        // The one start screen: it stays up until the first real screen is drawn (see app/_layout.tsx). It follows the phone's
        // light / dark setting: white with the black yin-yang, or near-black with the white one.
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          imageWidth: 124,
          backgroundColor: '#FFFFFF',
          dark: { image: './assets/splash-icon-dark.png', backgroundColor: '#0A0A0A' },
        },
      ],
      [
        'expo-build-properties',
        {
          // Android SDK, build tools, NDK and Kotlin versions come from React Native itself (0.88: compile 37, target 36,
          // build-tools 37.0.0, NDK 27.1, Kotlin 2.2.0). Pinning them here held the build back after an Expo SDK upgrade.
          android: {},
          ios: {
            // Google Sign-In's iOS SDK pulls in AppCheckCore (Swift), which can only import these two
            // as static libraries if they generate module maps; without this `pod install` fails.
            extraPods: [
              { name: 'GoogleUtilities', modular_headers: true },
              { name: 'RecaptchaInterop', modular_headers: true },
            ],
          },
        },
      ],
      ['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }],
      [
        // Local reminders only (M3): no push, no Firebase. The small icon is the white yin-yang (scripts/generate-icons.cjs);
        // Android tints it with `color`. The library adds POST_NOTIFICATIONS and RECEIVE_BOOT_COMPLETED (scheduled
        // reminders survive a restart); no exact-alarm permission, so a reminder may come a few minutes late.
        'expo-notifications',
        { icon: './assets/notification-icon.png', color: '#0A0A0A', enableRemoteNotifications: false },
      ],
      withBuildOptimizations,
      withMinimumPodDeploymentTarget,
      // Release builds signed with the upload key from ~/.gradle/gradle.properties (debug key if it isn't set).
      './plugins/withReleaseSigning',
    ],
  },
};
