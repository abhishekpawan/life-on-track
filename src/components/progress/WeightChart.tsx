import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import type { BodyWeight, Day } from '../../types/domain';
import { monthTicks, weightChart } from './bodyMath';

const CHART_HEIGHT = 110;
const AXIS_HEIGHT = 18;
/** Room on the left for the min and max values. */
const GUTTER = 40;
const PAD_X = 5;
const PAD_Y = 8;
/** Width of the box a month initial is centred in. */
const TICK_WIDTH = 14;

/**
 * The weights of the 12 weeks as a line with a dot per logged day, light guide lines at the logged min and max (values in the
 * left gutter) and month initials under the axis. The picture is SVG shapes only: every label is an ordinary `Text` laid over
 * it, so the app's font rule (Nunito, Tailwind sizes) holds. Decorative: the card carries the spoken summary.
 */
export function WeightChart({ weights, from }: { weights: BodyWeight[]; from: Day }) {
    const { ink, gray, isDarkMode } = useTheme();
    const [width, setWidth] = useState(0);
    const plotWidth = Math.max(width - GUTTER, 0);
    const box = { from, width: plotWidth, height: CHART_HEIGHT, padX: PAD_X, padY: PAD_Y };
    const { points, guides } = weightChart(weights, box);
    const ticks = monthTicks(box, TICK_WIDTH);
    const guideColour = isDarkMode ? gray[800] : gray[200];

    return (
        <View
            style={{ height: CHART_HEIGHT + AXIS_HEIGHT }}
            onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
        >
            {plotWidth > 0 && points.length > 0 ? (
                <>
                    <Svg width={plotWidth} height={CHART_HEIGHT} style={{ position: 'absolute', left: GUTTER, top: 0 }}>
                        {guides.map((g) => (
                            <Line key={g.kg} x1={0} x2={plotWidth} y1={g.y} y2={g.y} stroke={guideColour} strokeWidth={1} />
                        ))}
                        {points.length > 1 ? (
                            <Polyline
                                points={points.map((p) => `${p.x},${p.y}`).join(' ')}
                                fill="none"
                                stroke={ink}
                                strokeWidth={2}
                                strokeLinejoin="round"
                                strokeLinecap="round"
                            />
                        ) : null}
                        {points.map((p, i) => (
                            <Circle key={p.day} cx={p.x} cy={p.y} r={i === points.length - 1 ? 4 : 3} fill={ink} />
                        ))}
                    </Svg>
                    {guides.map((g) => (
                        <Text
                            key={g.kg}
                            className="text-xs text-gray-500 dark:text-gray-400"
                            style={{ position: 'absolute', left: 0, top: g.labelY - 8, width: GUTTER - 6 }}
                            numberOfLines={1}
                        >
                            {g.kg.toFixed(1)}
                        </Text>
                    ))}
                    {ticks.map((t) => (
                        <Text
                            key={t.x}
                            className="text-xs text-gray-500 dark:text-gray-400"
                            style={{ position: 'absolute', left: GUTTER + t.x - TICK_WIDTH / 2, top: CHART_HEIGHT + 2, width: TICK_WIDTH, textAlign: 'center' }}
                        >
                            {t.label}
                        </Text>
                    ))}
                </>
            ) : null}
        </View>
    );
}
