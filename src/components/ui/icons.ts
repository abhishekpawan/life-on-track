/**
 * Every icon the app uses, imported one file each. Importing from 'lucide-react-native' itself makes Metro bundle and run
 * all ~3,400 icon modules at start (it does not tree-shake). Add a new icon here, from 'lucide-react-native/icons/<file>'
 * (the file name is the kebab-case name on lucide.dev), and import it from this file. metro.config.js maps that path to
 * the icon's own file (lucide 0.577 does not export it); lucide-icons.d.ts types it. ./scripts/check-icons.sh stops a
 * root import at commit time.
 */
export type { LucideIcon, LucideProps } from 'lucide-react-native';

export { default as ArrowLeft } from 'lucide-react-native/icons/arrow-left';
export { default as BookOpen } from 'lucide-react-native/icons/book-open';
export { default as CalendarCheck } from 'lucide-react-native/icons/calendar-check';
export { default as CalendarDays } from 'lucide-react-native/icons/calendar-days';
export { default as Check } from 'lucide-react-native/icons/check';
export { default as ChevronRight } from 'lucide-react-native/icons/chevron-right';
export { default as ExternalLink } from 'lucide-react-native/icons/external-link';
export { default as LogOut } from 'lucide-react-native/icons/log-out';
export { default as Trash2 } from 'lucide-react-native/icons/trash-2';
export { default as Undo2 } from 'lucide-react-native/icons/undo-2';
export { default as User } from 'lucide-react-native/icons/user';
export { default as WifiOff } from 'lucide-react-native/icons/wifi-off';
export { default as X } from 'lucide-react-native/icons/x';

// M1 (food): added up front by the orchestrator so the three screen builds never edit this file at once.
export { default as ArrowLeftRight } from 'lucide-react-native/icons/arrow-left-right';
export { default as Bookmark } from 'lucide-react-native/icons/bookmark';
export { default as CalendarPlus } from 'lucide-react-native/icons/calendar-plus';
export { default as ChevronLeft } from 'lucide-react-native/icons/chevron-left';
export { default as Circle } from 'lucide-react-native/icons/circle';
export { default as CircleCheck } from 'lucide-react-native/icons/circle-check';
export { default as CircleMinus } from 'lucide-react-native/icons/circle-minus';
export { default as Clock } from 'lucide-react-native/icons/clock';
export { default as Copy } from 'lucide-react-native/icons/copy';
export { default as Ellipsis } from 'lucide-react-native/icons/ellipsis';
export { default as LayoutTemplate } from 'lucide-react-native/icons/layout-template';
export { default as ListPlus } from 'lucide-react-native/icons/list-plus';
export { default as Minus } from 'lucide-react-native/icons/minus';
export { default as Pencil } from 'lucide-react-native/icons/pencil';
export { default as Plus } from 'lucide-react-native/icons/plus';
export { default as Repeat } from 'lucide-react-native/icons/repeat';
export { default as RotateCcw } from 'lucide-react-native/icons/rotate-ccw';
export { default as Search } from 'lucide-react-native/icons/search';
export { default as Star } from 'lucide-react-native/icons/star';
export { default as StickyNote } from 'lucide-react-native/icons/sticky-note';
export { default as Utensils } from 'lucide-react-native/icons/utensils';

// M2 (exercise): added up front by the orchestrator, as for M1.
export { default as Activity } from 'lucide-react-native/icons/activity';
export { default as ArrowDown } from 'lucide-react-native/icons/arrow-down';
export { default as ArrowUp } from 'lucide-react-native/icons/arrow-up';
export { default as CircleDashed } from 'lucide-react-native/icons/circle-dashed';
export { default as Dumbbell } from 'lucide-react-native/icons/dumbbell';
export { default as Flag } from 'lucide-react-native/icons/flag';
export { default as Footprints } from 'lucide-react-native/icons/footprints';
export { default as History } from 'lucide-react-native/icons/history';
export { default as Play } from 'lucide-react-native/icons/play';
export { default as Timer } from 'lucide-react-native/icons/timer';
// M3: progress and reminders
export { default as Bell } from 'lucide-react-native/icons/bell';
export { default as BellOff } from 'lucide-react-native/icons/bell-off';
export { default as ChartColumn } from 'lucide-react-native/icons/chart-column';
export { default as Flame } from 'lucide-react-native/icons/flame';
// M5: body weight and water
export { default as Droplet } from 'lucide-react-native/icons/droplet';
export { default as Scale } from 'lucide-react-native/icons/scale';
