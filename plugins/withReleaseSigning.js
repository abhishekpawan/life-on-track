const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Signs release builds (`bundleRelease`, `assembleRelease`) with the Play upload key instead of the debug keystore.
 *
 * The keystore and its password never enter the repo. Gradle reads them from the machine's own
 * `~/.gradle/gradle.properties` (outside `android/`, so `prebuild --clean` can't delete it):
 *
 *   LIFEONTRACK_UPLOAD_STORE_FILE=<path to the keystore>/lifeontrack-upload.jks
 *   LIFEONTRACK_UPLOAD_KEY_ALIAS=lifeontrack-upload
 *   LIFEONTRACK_UPLOAD_STORE_PASSWORD=<from the password manager>
 *
 * PKCS12 keystores use one password for the store and the key, so there is one property. Without these properties
 * (a fresh clone, another machine) release builds fall back to the debug key with a warning, as before; Play rejects
 * those uploads, so a debug-signed build can't reach the store by accident. See "Signing" in
 * docs/release/build.md.
 */
const MARKER = '// withReleaseSigning';

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (contents.includes(MARKER)) return cfg;

    const debugConfig = /(signingConfigs \{\n\s*debug \{[^}]*\}\n)/;
    const releaseUsesDebug = /(buildTypes \{[\s\S]*?release \{\n(?:\s*\/\/[^\n]*\n)*\s*)signingConfig signingConfigs\.debug/;
    if (!debugConfig.test(contents) || !releaseUsesDebug.test(contents)) {
      throw new Error(
        'withReleaseSigning: the signingConfigs or release buildType block in android/app/build.gradle no longer matches. ' +
          'Update plugins/withReleaseSigning.js.'
      );
    }

    contents = contents.replace(
      debugConfig,
      `$1` +
        `        ${MARKER}: the upload key, from ~/.gradle/gradle.properties (see plugins/withReleaseSigning.js).\n` +
        `        if (findProperty('LIFEONTRACK_UPLOAD_STORE_FILE')) {\n` +
        `            release {\n` +
        `                storeFile file(findProperty('LIFEONTRACK_UPLOAD_STORE_FILE'))\n` +
        `                storePassword findProperty('LIFEONTRACK_UPLOAD_STORE_PASSWORD')\n` +
        `                keyAlias findProperty('LIFEONTRACK_UPLOAD_KEY_ALIAS')\n` +
        `                keyPassword findProperty('LIFEONTRACK_UPLOAD_STORE_PASSWORD')\n` +
        `            }\n` +
        `        } else {\n` +
        `            logger.warn('Life on Track: LIFEONTRACK_UPLOAD_STORE_FILE is not set; release builds are signed with the debug key.')\n` +
        `        }\n`
    );
    contents = contents.replace(
      releaseUsesDebug,
      `$1signingConfig findProperty('LIFEONTRACK_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`
    );

    cfg.modResults.contents = contents;
    return cfg;
  });
}

module.exports = withReleaseSigning;
