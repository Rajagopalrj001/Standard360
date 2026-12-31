export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getISOWeekKey(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const dayNum = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getWeekStartDate(weekKey: string): string {
  const [yStr, wStr] = weekKey.split("-W");
  const y = parseInt(yStr, 10);
  const w = parseInt(wStr, 10);
  const simple = new Date(y, 0, 1 + (w - 1) * 7);
  const dow = simple.getDay();
  const monday = new Date(simple);
  if (dow <= 4) monday.setDate(simple.getDate() - simple.getDay() + 1);
  else monday.setDate(simple.getDate() + 8 - simple.getDay());
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
}

export function shiftWeekKey(weekKey: string, deltaWeeks: number): string {
  const mon = getWeekStartDate(weekKey);
  return getISOWeekKey(addDays(mon, deltaWeeks * 7));
}

export function getMonthKey(dateStr?: string | null): string {
  return dateStr && dateStr.length >= 7 ? dateStr.slice(0, 7) : todayStr().slice(0, 7);
}
