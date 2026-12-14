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
