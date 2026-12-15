/**
 * Life on Track exercise catalogue: builds the bundled demo data from the Everkinetic dataset.
 *
 * Source: https://github.com/everkinetic/data at the pinned commit 6f3ce86eb79b17e7bbaf588b7960149725bc8fc7 (data and
 * drawings by Greg Priday, licence CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/). The output (changed
 * drawings, steps and names) stays under CC BY-SA 4.0; see assets/catalogue/CREDITS.md. The source is untrusted data:
 * this script only READS `exercises.json` and `svg/*.svg` as files; nothing from it is run or required.
 *
 * Get the source (once, into an empty folder outside the repo) and run:
 *   gh api repos/everkinetic/data/tarball/6f3ce86eb79b17e7bbaf588b7960149725bc8fc7 > src.tar.gz
 *   tar -xzf src.tar.gz            # then the dist folder is <extracted>/dist
 *   node scripts/build-catalogue.cjs <path to the extracted dist folder>
 * No network. Idempotent: clears and rewrites assets/catalogue/*.png, src/data/catalogue.json, src/data/catalogueFrames.ts
 * (CREDITS.md is hand-written and kept). Needs the devDependency @resvg/resvg-js.
 *
 * What it does: keeps the exercises that have both drawings (start, end); cleans names (explicit map), muscles and
 * equipment (explicit maps); renders each SVG to a small indexed PNG (black line art, alpha levels only); writes the
 * entries as JSON and the image `require`s as a TypeScript module.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Resvg } = require('@resvg/resvg-js');

const root = path.resolve(__dirname, '..');
const outAssets = path.join(root, 'assets', 'catalogue');
const outJson = path.join(root, 'src', 'data', 'catalogue.json');
const outFrames = path.join(root, 'src', 'data', 'catalogueFrames.ts');

/** Frame size: this wide, and no taller than MAX_HEIGHT (taller drawings are fitted to that height instead). */
const FRAME_WIDTH = 480;
const MAX_HEIGHT = 640;
/** Alpha levels of the PNG: 16 (4-bit) first; 4 (2-bit) when the total passes the budget. */
const BUDGET_BYTES = 6 * 1024 * 1024;
const LEVEL_STEPS = [16, 4];
/** The darkest line colour of the drawings is #333 (luminance 51): this much darkness is full ink. */
const INK_LUMINANCE = 51;
const NAME_MAX = 60;
const FRAMES_PER_LINE = 3;

/** Names: fixes for typos and spelling, applied to the trimmed title (exact match). */
const NAME_FIX = {
    "Back Fly's with Exercise Band": 'Back Flys with Exercise Band',
    "Decline Dumbbell Fly's": 'Decline Dumbbell Flys',
    "Incline Cable Fly's": 'Incline Cable Flys',
    "Incline Dumbbell Fly's": 'Incline Dumbbell Flys',
    "Incline Fly's with a Twist": 'Incline Flys with a Twist',
    'One Arm Flat Bench Fly’s': 'One Arm Flat Bench Flys',
    'Biceps Curl: Medicine Balll (Lunge, Bowling Motion)': 'Biceps Curl: Medicine Ball (Lunge, Bowling Motion)',
    'Pile Squat with Dumbbell': 'Plié Squat with Dumbbell',
    'Zecher Squats': 'Zercher Squats',
    'Reverse Grips Bent Over Barbell Rows': 'Reverse Grip Bent Over Barbell Rows',
    'Push Up: Exercise ball': 'Push Up: Exercise Ball',
    'Biceps Curl: Stability Ball with Dumbbell (seated)': 'Biceps Curl: Stability Ball with Dumbbell (Seated)',
    'Biceps Curl: Stability Ball with Dumbbell (leg raised)': 'Biceps Curl: Stability Ball with Dumbbell (Leg Raised)',
};
/** Names: hand-written short names for titles over NAME_MAX characters (by source id). */
const NAME_SHORT = {
    '0179': 'Triceps Extension: Barbell (Lying, Close, Behind Head)',
    '0260': 'Biceps Curl: Stability Ball with Dumbbell (Overhead)',
};
/**
 * Names: two source entries (0093, 0095) share the title "Pull Down: Underhand" and the same steps, with near-identical
 * drawings. Both are kept (the count stays 268); the second is told apart by a neutral word, not an invented grip.
 */
const NAME_DUPLICATE = {
    '0095': 'Pull Down: Underhand (Variant)',
};

/** Muscles: source word to the word the app shows (plain, lower-case). Typos in the source fixed here as well. */
const MUSCLE = {
    'pectoralis major': 'chest',
    'triceps brachii': 'triceps',
    'biceps brachii': 'biceps',
    bicpes: 'biceps',
    deltoid: 'shoulders',
    'deltoideus (clavicula)': 'shoulders',
    should: 'shoulders',
    'latissimus dorsi': 'lats',
    trapezius: 'traps',
    abdominals: 'abs',
    'erector spinae': 'lower back',
    'glutaeus maximus': 'glutes',
    'ischiocrural muscles': 'hamstrings',
    gastrocnemius: 'calves',
    soleus: 'calves',
    forerm: 'forearms',
    forearm: 'forearms',
};

/** Equipment: source word to the word the app shows. Anything not here is kept as it is (lower-case, singular). */
const EQUIPMENT = {
    body: 'bodyweight',
    dumbbells: 'dumbbell',
    'bench: incline': 'incline bench',
    'bench: decline': 'decline bench',
    'bench: hyperextension': 'hyperextension bench',
    'machine: butterfly': 'butterfly machine',
    'machine: bench press': 'bench press machine',
    'machine: chest': 'chest machine',
    'swiss ball': 'stability ball',
    'exercise ball': 'stability ball',
    weight: 'weight plate',
    bar: 'pull-up bar',
};
/** Equipment that carries a load to record: such an exercise is measured in reps and weight. */
const LOADED = new Set([
    'barbell',
    'dumbbell',
    'cable',
    'kettlebell',
    'weight plate',
    'medicine ball',
    'ez bar',
    'wide bar',
    'v-bar',
    'machine',
    'smith machine',
    't-bar machine',
    'butterfly machine',
    'bench press machine',
    'chest machine',
]);

const skipped = [];

const tidy = (s) => String(s).replace(/\s+/g, ' ').trim();

function cleanName(src) {
    if (NAME_SHORT[src.id]) return NAME_SHORT[src.id];
    if (NAME_DUPLICATE[src.id]) return NAME_DUPLICATE[src.id];
    const title = tidy(src.title);
    return NAME_FIX[title] || title;
}

function uniqueWords(list, map) {
    const out = [];
    for (const raw of list) {
        const key = tidy(raw).toLowerCase();
        if (!key) continue;
        const word = map[key] || key;
        if (!out.includes(word)) out.push(word);
    }
    return out;
}

/** Held positions the source does not mark isometric: counted by time. */
const HELD = new Set(['0113']); // Side Plank

function measureOf(src, equipment) {
    if (src.type === 'isometric' || HELD.has(src.id)) return 'time';
    return equipment.some((w) => LOADED.has(w)) ? 'reps_weight' : 'reps';
}

// ---- PNG (indexed, black ink, alpha levels) ----

const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
}

/** Cheapest of the filters None, Sub and Up for one row (smallest sum of absolute signed bytes), applied to packed bytes. */
function filterRow(row, prev) {
    const n = row.length;
    const sub = Buffer.alloc(n);
    const up = Buffer.alloc(n);
    for (let i = 0; i < n; i++) {
        sub[i] = (row[i] - (i > 0 ? row[i - 1] : 0)) & 255;
        up[i] = (row[i] - (prev ? prev[i] : 0)) & 255;
    }
    const cost = (b) => {
        let s = 0;
        for (let i = 0; i < n; i++) s += b[i] < 128 ? b[i] : 256 - b[i];
        return s;
    };
    const options = [
        [0, row, cost(row)],
        [1, sub, cost(sub)],
        [2, up, cost(up)],
    ];
    options.sort((a, b) => a[2] - b[2]);
    return Buffer.concat([Buffer.from([options[0][0]]), options[0][1]]);
}

/**
 * Encode a greyscale-on-white image (RGBA from resvg, composited over white) as an indexed PNG: every palette entry is
 * black, the transparency (tRNS) carries the ink level, so the line art lies on any background. `levels` = 16 or 4.
 */
function encodePng(width, height, rgba, levels) {
    const bits = levels === 16 ? 4 : 2;
    const perByte = 8 / bits;
    const stride = Math.ceil(width / perByte);
    const raw = [];
    let prev = null;
    for (let y = 0; y < height; y++) {
        const row = Buffer.alloc(stride);
        for (let x = 0; x < width; x++) {
            const o = (y * width + x) * 4;
            const a = rgba[o + 3] / 255;
            // Composite over white, then read the darkness as ink amount.
            const lum = 0.2126 * (rgba[o] * a + 255 * (1 - a)) + 0.7152 * (rgba[o + 1] * a + 255 * (1 - a)) + 0.0722 * (rgba[o + 2] * a + 255 * (1 - a));
            const ink = Math.min(1, Math.max(0, (255 - lum) / (255 - INK_LUMINANCE)));
            const idx = Math.round(ink * (levels - 1));
            row[Math.floor(x / perByte)] |= idx << (8 - bits - (x % perByte) * bits);
        }
        raw.push(filterRow(row, prev));
        prev = row;
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = bits;
    ihdr[9] = 3; // indexed
    const plte = Buffer.alloc(levels * 3); // all black
    const trns = Buffer.alloc(levels);
    for (let i = 0; i < levels; i++) trns[i] = Math.round((i * 255) / (levels - 1));
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', ihdr),
        chunk('PLTE', plte),
        chunk('tRNS', trns),
        chunk('IDAT', zlib.deflateSync(Buffer.concat(raw), { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

/** Render one SVG to RGBA pixels: 480 wide, or fitted to 640 high when that would be taller. */
function renderSvg(svgText) {
    const probe = new Resvg(svgText, { fitTo: { mode: 'width', value: FRAME_WIDTH }, background: 'white' });
    // `probe.width` / `.height` are the drawing's own size: the height it would have at FRAME_WIDTH decides.
    const tooTall = (probe.height * FRAME_WIDTH) / probe.width > MAX_HEIGHT;
    const r = tooTall ? new Resvg(svgText, { fitTo: { mode: 'height', value: MAX_HEIGHT }, background: 'white' }) : probe;
    const img = r.render();
    return { width: img.width, height: img.height, pixels: img.pixels };
}

// ---- main ----

function main() {
    const dist = process.argv[2];
    if (!dist) {
        console.error('Usage: node scripts/build-catalogue.cjs <path to the extracted everkinetic dist folder>');
        process.exit(1);
    }
    const source = JSON.parse(fs.readFileSync(path.join(dist, 'exercises.json'), 'utf8'));
    const entries = [];
    const jobs = [];
    for (const src of source) {
        const files = Array.isArray(src.svg) ? src.svg.map((f) => path.join(dist, f)) : [];
        if (files.length !== 2 || !files.every((f) => fs.existsSync(f))) {
            skipped.push(`${src.id} ${tidy(src.title)}: ${files.length === 2 ? 'a drawing file is missing' : `${files.length} drawing(s), needs 2`}`);
            continue;
        }
        const equipment = uniqueWords(src.equipment || [], EQUIPMENT);
        const primary = uniqueWords(src.primary || [], MUSCLE);
        const secondary = uniqueWords(src.secondary || [], MUSCLE).filter((w) => !primary.includes(w));
        const id = `ek-${src.id}`;
        entries.push({
            id,
            name: cleanName(src),
            kind: 'strength',
            measure: measureOf(src, equipment),
            primary,
            secondary,
            equipment,
            steps: (src.steps || []).map(tidy).filter(Boolean),
        });
        jobs.push({ id, files });
    }

    const names = new Map();
    for (const e of entries) {
        if (e.name.length > NAME_MAX) throw new Error(`Name over ${NAME_MAX}: ${e.name}`);
        const key = e.name.toLowerCase();
        if (names.has(key)) throw new Error(`Duplicate name: ${e.name} (${names.get(key)}, ${e.id})`);
        names.set(key, e.id);
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    // Render once to RGBA, encode at 16 levels; if over budget, encode again at 4.
    const rendered = [];
    for (const job of jobs) {
        job.files.forEach((f, i) => {
            const image = renderSvg(fs.readFileSync(f, 'utf8'));
            rendered.push({ name: `${job.id}-${i}.png`, image });
        });
    }
    let used = LEVEL_STEPS[0];
    let pngs = [];
    const totals = {};
    for (const levels of LEVEL_STEPS) {
        pngs = rendered.map((r) => ({ name: r.name, data: encodePng(r.image.width, r.image.height, r.image.pixels, levels) }));
        totals[levels] = pngs.reduce((s, p) => s + p.data.length, 0);
        used = levels;
        if (totals[levels] <= BUDGET_BYTES) break;
    }

    fs.mkdirSync(outAssets, { recursive: true });
    for (const f of fs.readdirSync(outAssets)) if (f.endsWith('.png')) fs.unlinkSync(path.join(outAssets, f));
    for (const p of pngs) fs.writeFileSync(path.join(outAssets, p.name), p.data);

    fs.mkdirSync(path.dirname(outJson), { recursive: true });
    fs.writeFileSync(outJson, '[\n' + entries.map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');

    const pairs = entries.map(
        (e) => `'${e.id}': [require('../../assets/catalogue/${e.id}-0.png'), require('../../assets/catalogue/${e.id}-1.png')],`,
    );
    const lines = [];
    for (let i = 0; i < pairs.length; i += FRAMES_PER_LINE) lines.push('    ' + pairs.slice(i, i + FRAMES_PER_LINE).join(' '));
    fs.writeFileSync(
        outFrames,
        '// Generated by scripts/build-catalogue.cjs. Do not edit.\n' +
            'export const CATALOGUE_FRAMES: Record<string, [number, number]> = {\n' +
            lines.join('\n') +
            '\n};\n',
    );

    const byMeasure = {};
    for (const e of entries) byMeasure[e.measure] = (byMeasure[e.measure] || 0) + 1;
    console.log(`Entries: ${entries.length} (of ${source.length}); frames: ${pngs.length}`);
    console.log(`PNG bytes: ${Object.entries(totals).map(([l, b]) => `${l} levels ${(b / 1048576).toFixed(2)} MB`).join(', ')}; used ${used} levels`);
    console.log(`Measures: ${JSON.stringify(byMeasure)}`);
    console.log(`Skipped (${skipped.length}):`);
    for (const s of skipped) console.log(`  ${s}`);
}

main();
