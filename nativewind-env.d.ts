/// <reference types="nativewind/types" />

// TypeScript 6 checks side-effect imports; global.css (NativeWind's Tailwind entry, imported in app/_layout.tsx) is handled by Metro.
declare module '*.css';
