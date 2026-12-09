/** Coco's age and birthday, computed in the visitor's local time. */
import { cocoBirthday as b } from '../data/about';

export function cocoAge(now = new Date()): { years: number; months: number; days: number } {
  let years = now.getFullYear() - b.year;
  let months = now.getMonth() + 1 - b.month;
  let days = now.getDate() - b.day;
  if (days < 0) {
    months -= 1;
    // Days in the month before `now`.
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

export function isCocoBirthday(now = new Date()): boolean {
  return now.getMonth() + 1 === b.month && now.getDate() === b.day;
}
