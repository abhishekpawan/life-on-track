/**
 * Life on Track icons and start screens: the yin-yang, drawn as SVG and rendered to PNG with resvg.
 * The geometry matches src/components/ui/YinYang.tsx (keep the two in step): a ring, the black (yin) left half with a white dot,
 * the white (yang) right half with a black dot, the S made of two half-circle arcs of radius r / 2, dots of radius r / 6.
 * Run: node scripts/generate-icons.cjs   (needs the devDependency @resvg/resvg-js)
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const root = path.resolve(__dirname, '..');
const assetsDir = path.join(root, 'assets');

const INK = '#0A0A0A';
const PAPER = '#FFFFFF';
const LIGHT_INK = '#FAFAFA';

/** Share of the 1024 canvas the yin-yang's diameter takes. */
const LAUNCHER_RATIO = 0.7;
/** Adaptive icons are cropped to a circle or squircle: the safe zone is the middle 66 % of the canvas; stay a little inside it. */
const ADAPTIVE_RATIO = 0.6;
/** Outline width as a share of the diameter: thin on big icons, heavier on tiny ones so the edge survives. */
const RING_BIG = 0.03;
const RING_SMALL = 0.055;

const n = (v) => Number(v.toFixed(3));

/** The shapes for a yin-yang centred on (cx, cy) with outer diameter `d`; `r` is the radius of the ring's centre line. */
function shapes(cx, cy, d, ringRatio) {
    const ring = d * ringRatio;
    const r = d / 2 - ring / 2;
    const h = r / 2;
    const dotR = r / 6;
    const yin =
        `M${n(cx)} ${n(cy - r)}A${n(h)} ${n(h)} 0 0 1 ${n(cx)} ${n(cy)}A${n(h)} ${n(h)} 0 0 0 ${n(cx)} ${n(cy + r)}` +
        `A${n(r)} ${n(r)} 0 0 1 ${n(cx)} ${n(cy - r)}Z`;
    // The top dot lies inside the yin half: as a hole in a single-colour version it is the same circle as a sub-path.
    const topDot = { cx, cy: cy - h, r: dotR };
    const bottomDot = { cx, cy: cy + h, r: dotR };
    return { ring, r, yin, topDot, bottomDot };
}

const circle = (c, fill) => `<circle cx="${n(c.cx)}" cy="${n(c.cy)}" r="${n(c.r)}" fill="${fill}"/>`;
const circlePath = (c) =>
    `M${n(c.cx - c.r)} ${n(c.cy)}a${n(c.r)} ${n(c.r)} 0 1 0 ${n(2 * c.r)} 0a${n(c.r)} ${n(c.r)} 0 1 0 ${n(-2 * c.r)} 0Z`;

/** The yin-yang in colour, or (with `mono`) one solid colour on transparent: yin half and the bottom dot solid, yang half and top dot cut out. */
function art({ cx, cy, d, ringRatio, yin, yang, ring, mono }) {
    const s = shapes(cx, cy, d, ringRatio);
    const outer = { cx, cy, r: s.r };
    const ringEl = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(s.r)}" fill="none" stroke="${ring}" stroke-width="${n(s.ring)}"/>`;
    if (mono) {
        return (
            `<path d="${s.yin}${circlePath(s.topDot)}" fill="${ring}" fill-rule="evenodd"/>` +
            circle(s.bottomDot, ring) +
            ringEl
        );
    }
    return circle(outer, yang) + `<path d="${s.yin}" fill="${yin}"/>` + circle(s.topDot, yang) + circle(s.bottomDot, yin) + ringEl;
}

/** A square canvas with the yin-yang centred, `ratio` of the canvas wide, on `background` (or transparent). */
function svg({ size, ratio, ringRatio = RING_BIG, background, ...colours }) {
    const c = size / 2;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
        (background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '') +
        art({ cx: c, cy: c, d: size * ratio, ringRatio, ...colours }) +
        `</svg>`
    );
}

const lightColours = { yin: INK, yang: PAPER, ring: INK };
const darkColours = { yin: INK, yang: LIGHT_INK, ring: LIGHT_INK };
const white = { yin: '#FFFFFF', yang: '#FFFFFF', ring: '#FFFFFF', mono: true };

async function write(file, markup, width) {
    const png = new Resvg(markup, { fitTo: { mode: 'width', value: width }, background: 'transparent' }).render().asPng();
    const target = path.join(assetsDir, file);
    await fs.promises.writeFile(target, png);
    console.log('Wrote', path.relative(root, target), `${width}x${width}`);
}

async function main() {
    await fs.promises.mkdir(assetsDir, { recursive: true });
    // The launcher icon: opaque white square (iOS needs it opaque). The adaptive foreground is transparent over app.config.js's #FFFFFF.
    await write('icon.png', svg({ size: 1024, ratio: LAUNCHER_RATIO, background: PAPER, ...lightColours }), 1024);
    await write('android-icon-foreground.png', svg({ size: 1024, ratio: ADAPTIVE_RATIO, ...lightColours }), 1024);
    // Android 13 themed icon: one colour (the OS tints it, using only the alpha).
    await write('android-icon-monochrome.png', svg({ size: 1024, ratio: ADAPTIVE_RATIO, ...white }), 1024);
    // The start screen follows the phone's light / dark setting: the mark on transparent, over the page colour (#FFFFFF / #0A0A0A).
    await write('splash-icon.png', svg({ size: 512, ratio: 0.9, ...lightColours }), 512);
    await write('splash-icon-dark.png', svg({ size: 512, ratio: 0.9, ...darkColours }), 512);
    await write('favicon.png', svg({ size: 48, ratio: 0.94, ringRatio: RING_SMALL, ...lightColours }), 48);
    // The status-bar icon: white on transparent.
    await write('notification-icon.png', svg({ size: 96, ratio: 0.92, ringRatio: RING_SMALL, ...white }), 96);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
