import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import Animated, {
    Easing,
    cancelAnimation,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

export type YinYangProps = {
    /** Diameter in dp. */
    size: number;
    /** Turns slowly and continuously (loaders). Stands still when the phone asks to reduce motion. */
    spinning?: boolean;
};

/** One full turn takes this long, at a constant speed. */
const TURN_MS = 6000;
/** The drawing sits on a 100 x 100 grid; the SVG scales it to `size`. */
const GRID = 100;

/**
 * The yin-yang as SVG shapes on the 100 x 100 grid (pure geometry; scripts/generate-icons.cjs draws the same shapes, keep in step).
 * `r` is the radius of the ring's centre line. The yin (black) half is the left half-disc, plus a bulge on the right at the top
 * and minus a bulge on the left at the bottom: two half-circle arcs of radius r / 2 make the S. The dots sit on the vertical axis.
 */
function yinYangShapes(r: number) {
    const c = GRID / 2;
    const h = r / 2;
    const yin =
        `M${c} ${c - r}` +
        `A${h} ${h} 0 0 1 ${c} ${c}` + // top bulge, curving right
        `A${h} ${h} 0 0 0 ${c} ${c + r}` + // bottom bulge, curving left
        `A${r} ${r} 0 0 1 ${c} ${c - r}Z`; // the outer edge, back up the left side
    return { yin, dotR: r / 6, topDotY: c - h, bottomDotY: c + h };
}

export function YinYang({ size, spinning = false }: YinYangProps) {
    const dark = useColorScheme() === 'dark';
    const reduceMotion = useReducedMotion();
    const angle = useSharedValue(0);

    // On a near-black page the colours swap so the yang half and the ring read as light, as in the app icon's dark splash.
    const yinColor = '#0A0A0A';
    const yangColor = dark ? '#FAFAFA' : '#FFFFFF';
    const ringColor = dark ? '#FAFAFA' : '#0A0A0A';

    // The outline is 3% of the diameter on big marks and never thinner than 1.5 dp, so small ones keep a visible edge.
    const ringWidth = Math.min(0.08, Math.max(0.03, 1.5 / size)) * GRID;
    const shapes = yinYangShapes(GRID / 2 - ringWidth / 2);

    const turning = spinning && !reduceMotion;
    useEffect(() => {
        if (turning) {
            angle.value = 0;
            angle.value = withRepeat(withTiming(360, { duration: TURN_MS, easing: Easing.linear }), -1, false);
        } else {
            cancelAnimation(angle);
            angle.value = 0;
        }
        return () => cancelAnimation(angle);
    }, [turning, angle]);

    const turnStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));

    return (
        // Decorative: the screens around it carry the meaning, so screen readers skip it.
        <Animated.View style={[{ width: size, height: size }, turnStyle]} importantForAccessibility="no-hide-descendants">
            <Svg width={size} height={size} viewBox={`0 0 ${GRID} ${GRID}`}>
                <Circle cx={GRID / 2} cy={GRID / 2} r={GRID / 2 - ringWidth / 2} fill={yangColor} />
                <Path d={shapes.yin} fill={yinColor} />
                <Circle cx={GRID / 2} cy={shapes.topDotY} r={shapes.dotR} fill={yangColor} />
                <Circle cx={GRID / 2} cy={shapes.bottomDotY} r={shapes.dotR} fill={yinColor} />
                <Circle
                    cx={GRID / 2}
                    cy={GRID / 2}
                    r={GRID / 2 - ringWidth / 2}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={ringWidth}
                />
            </Svg>
        </Animated.View>
    );
}
