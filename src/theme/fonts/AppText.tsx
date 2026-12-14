import React from 'react';
import { StyleSheet } from 'react-native';
import OriginalText from 'rn-original/Text';
import TextAncestor from 'rn-original/TextAncestor';
import { nunitoFor } from './nunito';

/**
 * React Native's Text with the app's font added to its style. metro.config.js makes every import of Text (the app's, NativeWind's,
 * the libraries') resolve to this file, so nothing else has to change. The family follows the style's fontWeight, and the weight
 * is then reset so Android does not bold a font that already is bold. A Text inside another Text without a weight of its own keeps
 * the family it inherits; an explicit fontFamily always wins.
 */
const AppText = ({ style, ...props }: any) => {
    const nested = React.useContext(TextAncestor);
    const flat = (StyleSheet.flatten(style) ?? {}) as { fontFamily?: string; fontWeight?: string | number };
    if (flat.fontFamily || (nested && flat.fontWeight === undefined)) return <OriginalText {...props} style={style} />;
    return <OriginalText {...props} style={[style, { fontFamily: nunitoFor(flat.fontWeight), fontWeight: '400' }]} />;
};

AppText.displayName = 'Text';

export default AppText;
