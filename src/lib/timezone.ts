/**
 * "It's 2:14 pm here. Your 9 am is my 6 am." Compares the visitor's clock with
 * Vancouver's using only the browser's own time zone: no location lookup.
 */
const ZONE = 'America/Vancouver';

const fmt = (d: Date, timeZone?: string) =>
  d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).replace(' AM', ' am').replace(' PM', ' pm');

/** Minutes the visitor's wall clock is ahead of Vancouver's. */
function aheadMinutes(now: Date): number {
  const parts = (timeZone?: string) => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(now)
      .reduce<Record<string, number>>((acc, x) => (x.type === 'literal' ? acc : { ...acc, [x.type]: Number(x.value) }), {});
    return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!);
  };
  return Math.round((parts() - parts(ZONE)) / 60000);
}

export function describe(now = new Date()): string {
  const here = fmt(now, ZONE);
  const ahead = aheadMinutes(now);
  if (ahead === 0) return `It's ${here} here, the same time zone as you.`;
  // Your 9 am, expressed in Vancouver time.
  const nine = new Date(now);
  nine.setHours(9, 0, 0, 0);
  const mine = fmt(nine, ZONE).replace(':00', '');
  return `It's ${here} here. Your 9 am is my ${mine}.`;
}

export function initTimezone(): void {
  const el = document.querySelector<HTMLElement>('[data-tz]');
  if (!el) return;
  const update = () => (el.textContent = describe());
  update();
  el.hidden = false;
  // Tick on the minute.
  window.setTimeout(() => {
    update();
    window.setInterval(update, 60_000);
  }, 60_000 - (Date.now() % 60_000));
}
