/** "13:30" or "13:30:00" as "1:30 pm". */
export function formatClock(time: string): string {
    const [h, m] = time.split(':').map(Number);
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
}
