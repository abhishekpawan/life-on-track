/**
 * The app's font is Nunito (as in the approved mockups). React Native on Android measures text with the font named in the
 * style, so every text needs the family in its own style, and one file per weight is how Nunito is shipped
 * (assets/fonts/Nunito-*.ttf, copied into the app by the expo-font plugin in app.config.js). AppText and AppTextInput add the
 * family for them, so no screen has to name a font: the existing `font-bold`, `font-semibold` ... classes keep working.
 */

/** The family file for a CSS font weight: 'normal' and 'bold' or a number as a string or a number. */
export function nunitoFor(weight: string | number | undefined): string {
    const value = weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : Number(weight);
    if (value >= 800) return 'Nunito-ExtraBold';
    if (value >= 700) return 'Nunito-Bold';
    if (value >= 600) return 'Nunito-SemiBold';
    if (value >= 500) return 'Nunito-Medium';
    return 'Nunito-Regular';
}
