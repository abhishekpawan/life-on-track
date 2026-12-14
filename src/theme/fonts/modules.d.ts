// Private names (mapped to React Native's own files in metro.config.js) for the components AppText and AppTextInput wrap.
declare module 'rn-original/Text' {
    const Text: import('react').ComponentType<any>;
    export default Text;
}
declare module 'rn-original/TextAncestor' {
    const TextAncestor: import('react').Context<boolean>;
    export default TextAncestor;
}
declare module 'rn-original/TextInput' {
    const TextInput: import('react').ComponentType<any>;
    export default TextInput;
}
