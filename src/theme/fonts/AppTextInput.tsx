import React from 'react';
import { StyleSheet } from 'react-native';
import OriginalTextInput from 'rn-original/TextInput';
import { nunitoFor } from './nunito';

/** React Native's TextInput with the app's font added to its style (see AppText). Keeps the static `State` other code uses. */
const AppTextInput: any = ({ style, ...props }: any) => {
    const flat = (StyleSheet.flatten(style) ?? {}) as { fontFamily?: string; fontWeight?: string | number };
    if (flat.fontFamily) return <OriginalTextInput {...props} style={style} />;
    return <OriginalTextInput {...props} style={[style, { fontFamily: nunitoFor(flat.fontWeight), fontWeight: '400' }]} />;
};

AppTextInput.State = (OriginalTextInput as any).State;
AppTextInput.displayName = 'TextInput';

export default AppTextInput;
