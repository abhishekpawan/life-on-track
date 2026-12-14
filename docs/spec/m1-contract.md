# M1 (food): build contract

**Last updated:** 2026-12-14. Fixed by the orchestrator before the build; agents build against it and report any change they
need instead of making it. Scope and screens: `product-spec.md`. Database: `data-model.md`. Types: `src/types/domain.ts`.

## 1. Stage A: data layer and shell (one agent, first)

### Dates: `src/utils/date.ts`
```ts
toDay(d: Date): Day                        // local date, 'YYYY-MM-DD'
parseDay(day: Day): Date                   // local midnight
addDays(day: Day, n: number): Day
mondayOf(day: Day): Day                    // weeks start on Monday
weekDays(monday: Day): Day[]               // 7 days
isPast(day: Day, today: Day): boolean      // strictly before today
formatDayLong(day: Day): string            // "Monday, 15 December"
formatDayShort(day: Day): string           // "Mon 15"
formatWeekRange(monday: Day): string       // "15 – 21 Dec" / "29 Dec – 4 Jan"
currentSlot(settings: UserSettings, now: Date): FoodSlot   // enabled slot whose time is nearest before now (else the first)
```
`src/hooks/useToday.ts`: `useToday(): Day`, re-renders at local midnight and when the app returns to the foreground.

### Services: `src/services/*.ts` (plain async functions, Supabase client, throw `codedError` / the Postgres error; no UI)
| File | Functions |
|---|---|
| `settings.ts` | `getSettings(): Promise<UserSettings>` (select; if no row, insert defaults and return it), `updateSettings(patch: SettingsPatch): Promise<UserSettings>` |
| `foodItems.ts` | `listFoodItems(): Promise<FoodItem[]>` (all, removed included, ordered by name), `createFoodItem(input: FoodItemInput): Promise<FoodItem>`, `updateFoodItem(id, input: FoodItemInput): Promise<FoodItem>`, `setFoodFavourite(id, on: boolean)`, `removeFoodItem(id)` (sets `deleted_at`) |
| `meals.ts` | `listMeals(): Promise<Meal[]>` (all, removed included, with `meal_items` mapped to `items` sorted by position), `saveMeal(id: string \| null, input: MealInput): Promise<string>` (RPC `save_meal`), `setMealFavourite(id, on)`, `removeMeal(id)` |
| `plan.ts` | `listWeekPlan(monday: Day): Promise<PlanEntry[]>` (7 days, ordered day, slot, position), `addPlanEntry(day, slot: PlanSlot, choice: FoodChoice): Promise<PlanEntry>` (position = next in that slot), `updatePlanServings(id, servings)`, `removePlanEntry(id)`, `copyDay(from: Day, to: Day[], mode)`, `copyWeek(fromMonday, toMonday, mode)`, `clearDays(from, to)`: each returns the count; `listTemplates(): Promise<WeekTemplate[]>`, `saveWeekAsTemplate(monday, name): Promise<string>`, `applyTemplate(id, monday, mode): Promise<number>`, `deleteTemplate(id)` |
| `checks.ts` | `listWeekChecks(monday): Promise<{ checks: SlotCheck[]; eaten: EatenEntry[] }>`, `setSlotCheck(day, slot: FoodSlot, status: CheckStatus \| null, swap: FoodChoice[])` (RPC `set_slot_check`), `addExtra(day, slot, choice: FoodChoice): Promise<EatenEntry>`, `removeExtra(id)` |

### Query keys (react-query; all persisted, roots already in `PERSISTED_QUERY_ROOTS`)
`['settings', uid]`, `['food-items', uid]`, `['meals', uid]`, `['plan', uid, monday]`, `['checks', uid, monday]`,
`['templates', uid]`. `staleTime` 60 s. Bump `PERSIST_SHAPE_VERSION` once.

### Hooks: `src/hooks/data/*.ts`
```ts
useSettings(): { settings: UserSettings | undefined; enabledSlots: FoodSlot[]; isLoading: boolean }
useFoodItems(): { all: FoodItem[]; live: FoodItem[]; byId: Map<string, FoodItem>; isLoading: boolean }
useMeals():     { all: Meal[]; live: Meal[]; byId: Map<string, Meal>; isLoading: boolean }
useWeekPlan(monday: Day):   { entries: PlanEntry[]; inSlot(day: Day, slot: PlanSlot): PlanEntry[]; isLoading: boolean }
useWeekChecks(monday: Day): { checkOf(day, slot): SlotCheck | undefined; eatenIn(day, slot): EatenEntry[]; isLoading: boolean }
useTemplates(): { templates: WeekTemplate[]; isLoading: boolean }
```
Actions (each: `requireOnline(what)` → `runBusy(service call)` → invalidate the affected query roots and await the refetch →
analytics → return the result; on failure `log.error` with the event below, `showError(message)`, return `null`/`false`):
```ts
useSettingsActions(): { update(patch: SettingsPatch): Promise<boolean> }
useFoodActions():  { save(id: string | null, input: FoodItemInput, from: 'library' | 'picker'): Promise<FoodItem | null>;
                     setFavourite(id, on): Promise<boolean>; remove(id): Promise<boolean> }
useMealActions():  { save(id: string | null, input: MealInput, from: 'library' | 'picker'): Promise<string | null>;
                     setFavourite(id, on): Promise<boolean>; remove(id): Promise<boolean> }
usePlanActions():  { add(day, slot, choice): Promise<boolean>; setServings(id, servings): Promise<boolean>; remove(id): Promise<boolean>;
                     copyDay(from, to: Day[], mode): Promise<number | null>; copyWeek(fromMonday, toMonday, mode): Promise<number | null>;
                     clearDays(from, to): Promise<number | null>; saveTemplate(monday, name): Promise<boolean>;
                     applyTemplate(id, monday, mode): Promise<number | null>; deleteTemplate(id): Promise<boolean> }
useCheckActions(): { set(day, slot, status: CheckStatus | null, swap?: FoodChoice[]): Promise<boolean>;
                     addExtra(day, slot, choice): Promise<boolean>; removeExtra(id): Promise<boolean> }
```
A unique-name clash (Postgres `23505`) is not logged as an error: it returns null after `showError("You already have one called that.")`.

### Helpers
- `src/utils/feedback.ts`: `showError(message: string)` (one `Alert.alert('Something went wrong', message)`; the only place).
- `src/utils/entries.ts`: `choiceTitle(choice, foods, meals): string`; `entryTitle(entry: PlanEntry | EatenEntry, foods: Map, meals: Map): string`
  (meal or food name, "2 × Roti" for servings ≠ 1, the note text; a removed item keeps its name); `isRemoved(entry, foods, meals): boolean`.
- `src/utils/nutrition.ts`: `foodNutrition(item, servings)`, `mealNutrition(meal, foods)`, `entryNutrition(entry, foods, meals)`,
  `sumNutrition(list)`; and `eatenInSlot(planned: PlanEntry[], check: SlotCheck | undefined, eaten: EatenEntry[])` returning
  the entries that count as eaten (data-model "Eaten in a food slot").
- `src/utils/format.ts` (add if missing): `formatServings(n)` ("½", "1", "1½", "2"), `formatKcal(n)`, `formatProtein(n)`.

### Shell change: the tab bar no longer takes layout space
Today a sheet inside a tab stops above the tab bar. Change the layout so sheets and editors cover it:
1. The tab panes container fills the whole screen; `TabBar` is positioned absolutely at the bottom on top of it.
2. Each tab's scroll content gets bottom padding `useTabBarInset()` (`src/components/nav/tabBarInset.ts`: the bar's height
   including the bottom safe-area inset) so nothing hides under the bar.
3. `src/components/nav/OverlayHost.tsx` exports a provider and `useOverlayLayer(open: boolean)`: a counter in context. While it
   is above 0 the panes container is drawn above the tab bar (`zIndex`/`elevation`), so a `BottomSheet` or a full-screen editor
   rendered inside a pane covers the bar. `BottomSheet` itself calls `useOverlayLayer(visible)`, so every sheet gets it for free;
   full-screen editors call it with their `visible`.
Check on the phone: a sheet's backdrop and an editor cover the tab bar; with nothing open the bar is on top and tappable.

### Events (stage A adds them all to `src/constants/analyticsEvents.ts`, `docs/analytics/analytics-spec.md` and
`docs/logging/logging-spec.md`; UI agents only call them)
- Log (all `error`): `food.save.failed` (op create/edit), `food.remove.failed`, `meal.save.failed` (op), `meal.remove.failed`,
  `plan.save.failed` (op: add, servings, remove, copy_day, copy_week, clear, template_save, template_apply, template_delete),
  `check.save.failed` (op: set, clear, extra_add, extra_remove), `settings.save.failed` (which: slots, slot_time).
- Analytics: `food_item_saved {op: 'create' | 'edit', has_nutrition: boolean, from: 'library' | 'picker'}`, `food_item_removed`,
  `meal_saved {op, items: number, from}`, `meal_removed`, `favourite_changed {type: 'food' | 'meal', on: boolean}`,
  `plan_entry_added {kind: FoodEntryKind, slot: FoodSlot}`, `plan_entry_removed {slot}`, `day_copied {days: number, mode}`,
  `week_copied {mode, entries: number}`, `days_cleared {days: number, entries: number}`, `template_saved {entries: number}`,
  `template_applied {mode, entries: number}`, `template_deleted`, `slot_checked {slot, status: CheckStatus | 'cleared', when: 'today' | 'past'}`,
  `extra_added {kind, slot}`, `slots_changed {enabled: number}`. Screens unchanged.

## 2. Stage B: three UI agents in parallel (after A), disjoint files

### Shared components (fixed props; the owner builds them, the others import them)
```ts
// Owner: Library agent. Full-screen editors (cover the tab bar via useOverlayLayer), own Back handling, own unsaved-changes ask.
FoodItemEditor({ visible, itemId, initialName, from, onSaved, onClose }:
  { visible: boolean; itemId: string | null; initialName?: string; from: 'library' | 'picker';
    onSaved?: (item: FoodItem) => void; onClose: () => void })
MealEditor({ visible, mealId, initialName, initialSlots, from, onSaved, onClose }:
  { visible: boolean; mealId: string | null; initialName?: string; initialSlots?: FoodSlot[]; from: 'library' | 'picker';
    onSaved?: (mealId: string) => void; onClose: () => void })
// files: src/components/library/FoodItemEditor.tsx, src/components/library/MealEditor.tsx

// Owner: Week agent. The add sheet (a BottomSheet) used by Week (plan), Today (swap, extra, plan it).
FoodPicker({ visible, title, slot, allowNote, onPick, onClose }:
  { visible: boolean; title: string; slot: FoodSlot | null; allowNote: boolean;
    onPick: (choice: FoodChoice) => void; onClose: () => void })
// file: src/components/picker/FoodPicker.tsx. It opens FoodItemEditor / MealEditor for "+ New …" and picks the new one on save.

// Owner: Week agent. One planned/eaten entry as a compact chip.
EntryChip({ title, removed, kind, onPress }: { title: string; removed?: boolean; kind: PlanEntryKind; onPress?: () => void })
// file: src/components/plan/EntryChip.tsx
```

### Ownership
| Agent | Owns (creates/edits only these) |
|---|---|
| Library | `src/components/views/LibraryView.tsx`, `src/components/library/**`, Profile's new "Meal slots" section: `src/components/profile/MealSlotsSection.tsx` + its one-line mount in `ProfileView.tsx` |
| Week | `src/components/views/WeekView.tsx`, `src/components/week/**`, `src/components/picker/**`, `src/components/plan/**` |
| Today | `src/components/views/TodayView.tsx`, `src/components/today/**` |
| Icons | `src/components/ui/icons.ts` is NOT edited by stage-B agents: the M1 set is already there (ArrowLeftRight, Bookmark, CalendarPlus, ChevronLeft/Right, Circle, CircleCheck, CircleMinus, Clock, Copy, Ellipsis, LayoutTemplate, ListPlus, Minus, Pencil, Plus, Repeat, RotateCcw, Search, Star, StickyNote, Utensils, Check, X, Trash2, ...). Missing one: use the closest and report it |

Nobody else edits stage A files; a needed change there is reported, not made.

## 3. Screens (the look: product-spec "Look"; minimal, modern, B&W, generous spacing, pleasant)

**Library.** Header "Library" + a `+` button (ink circle). Chips row: **Foods** | **Meals** (M2 adds two more; build the chip
row so adding is one line). Search field (filters by name, case-insensitive). List of live items, favourites first then A–Z,
`FlatList` with a fixed row height: name, a muted second line (food: serving · kcal · protein when set; meal: "3 items · 520
kcal"), a star toggle (favourite). Tap → editor. Empty states per chip with the yin-yang `EmptyState` and a "Add your first
food" / "Make your first meal" button. Editors: full screen, header with Back and Save, fields with labels and counters at
the limits (`limits.ts`), numeric fields with a numeric keyboard, favourite switch, notes. Meal editor: name, "Good for"
slot chips (multi-select), items list (name, servings stepper with ½ steps from `SERVINGS_STEP`, remove), "+ Add food"
(a simple searchable list of live food items inside the editor, with "+ New food item" opening `FoodItemEditor`), live kcal /
protein total. Delete at the bottom (soft delete) with a confirm sheet; a food item used in live meals says
"Used in N meals. They keep it, marked as removed." Unsaved changes: Back asks "Discard changes?".
Profile "Meal slots": four rows (Breakfast, Lunch, Snacks, Dinner) with a switch and a time (tap → the time picker);
at least one stays on (the last switch is disabled).

**Week.** Header: week range with ‹ › arrows; "This week" pill when not on the current week; ⋯ week menu. Seven day cards
(today's card outlined in ink, past days slightly muted): day name + date, then a row per **enabled** slot: slot label, its
entries as `EntryChip`s that wrap, and a small `+`. Tap `+` → `FoodPicker` (title "Lunch · Tue 16", note allowed) → add.
Tap a chip → a small sheet: title, servings stepper for a food entry, Remove. Day ⋯ → sheet: **Copy day to…** (a 14-day grid
of this and next week, multi-select, then Fill empty / Replace), **Clear day** (confirm). Week ⋯ → sheet: **Copy last week**
(Fill empty slots / Replace this week), **Save week as template** (name field), **Apply template…** (list, then Fill / Replace;
long-press or a trash icon deletes a template with confirm), **Clear week** (confirm). After a copy/apply, a one-line result
("Added 9 items") via the existing `UndoBar` styling is fine without Undo, or a short toast; keep it simple.

**Today.** Header "Today" + `formatDayLong(today)` + the profile button. A **day balance** card at the top: a small
yin-yang with a circular progress ring around it (checked slots / enabled slots; ring in `success` when all done), and
"2 of 3 meals tracked". One card per enabled slot, in order: slot label and time, the planned entries (EntryChip), and a
round check control on the right showing the state (empty circle; ✓ as planned in `success`; swap icon for swapped; a
dash for skipped). Tap the control → sheet: **As planned** (disabled when nothing is planned), **Swapped…** (FoodPicker,
then saves the swap), **Skipped**, and **Clear** when checked. A swapped slot shows what was eaten (the swap entries) with
the plan struck through or muted. Extras ("also ate") show under the slot with a small remove. Empty slot: "Nothing
planned" with **Plan it** (FoodPicker → plan entry for today) and **Log what I ate** (FoodPicker → extra).
**+ Add something I ate** at the bottom (FoodPicker, slot defaults to `currentSlot`, a slot selector in the sheet title row
or a first step). A quiet nutrition line when any eaten food has values ("Today: 1,240 kcal · 62 g protein", "+" suffix when
partial). Pull to refresh. Today uses `useToday()` (fixes the stale date).

## 4. Checks every agent passes
`npx tsc --noEmit` (errors only in files owned by another stage-B agent still being built are allowed, listed in the
report); `./scripts/check-logging.sh`, `./scripts/check-analytics.sh`, `./scripts/check-icons.sh` (with a temporary
`GIT_INDEX_FILE` if files are untracked); no file over 300 lines; React Compiler rules; `SpringPressable` with
`delayMs={0}` for actions; `BottomSheet` for every sheet; colours from `useTheme()` / `gray-*` classes; no hard-coded hex.
