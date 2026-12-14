const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// The app's font (Nunito): every import of React Native's Text and TextInput, by the app, NativeWind and the libraries, resolves to
// a wrapper that adds the font to the style (src/theme/fonts). The wrappers reach the real components through private names
// ('rn-original/...') that map to React Native's own files, which avoids the "deep imports are deprecated" warning and any loop.
// Remove this block (and the expo-font fonts in app.config.js) to go back to the system font. Restart Metro with --clear after
// changing it.
const rnLibraries = path.join(path.dirname(require.resolve('react-native/package.json')), 'Libraries');
const ORIGINALS = {
  'rn-original/Text': path.join(rnLibraries, 'Text', 'Text.js'),
  'rn-original/TextAncestor': path.join(rnLibraries, 'Text', 'TextAncestor.js'),
  'rn-original/TextInput': path.join(rnLibraries, 'Components', 'TextInput', 'TextInput.js'),
};
const WRAPPERS = [
  { original: ORIGINALS['rn-original/Text'], wrapper: path.join(__dirname, 'src/theme/fonts/AppText.tsx') },
  { original: ORIGINALS['rn-original/TextInput'], wrapper: path.join(__dirname, 'src/theme/fonts/AppTextInput.tsx') },
];
const same = (a, b) => path.normalize(a).toLowerCase() === path.normalize(b).toLowerCase();

// One lucide icon per import: 'lucide-react-native/icons/<file>' (used only in src/components/ui/icons.ts) resolves to that
// icon's own module. Importing the package root makes Metro bundle and run every icon (no tree shaking); lucide 0.577 does
// not export single icons, lucide 1.x does under this same path, so drop this mapping after upgrading.
const lucideIcons = path.join(path.dirname(require.resolve('lucide-react-native')), '..', 'esm', 'icons');
const LUCIDE_ICON = /^lucide-react-native\/icons\/([a-z0-9-]+)$/;

const resolveUpstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (ORIGINALS[moduleName]) return { type: 'sourceFile', filePath: ORIGINALS[moduleName] };
  const icon = LUCIDE_ICON.exec(moduleName);
  if (icon) return { type: 'sourceFile', filePath: path.join(lucideIcons, `${icon[1]}.js`) };
  const resolution = resolveUpstream ? resolveUpstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
  if (resolution && resolution.type === 'sourceFile') {
    for (const { original, wrapper } of WRAPPERS) {
      if (same(resolution.filePath, original)) return { type: 'sourceFile', filePath: wrapper };
    }
  }
  return resolution;
};

module.exports = withNativeWind(config, { input: './global.css' });
