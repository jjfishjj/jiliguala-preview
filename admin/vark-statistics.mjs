import { MODALITIES, isValidScores, dominantModalityKeys } from "../vark/assessment.mjs";

function taipeiDateKey(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(value);
  const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

function recordDate(value) {
  if (value?.toDate) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export function aggregateVarkResults(records, now = new Date()) {
  const today = taipeiDateKey(now);
  const averages = Object.fromEntries(MODALITIES.map(modality => [modality.key, 0]));
  const dominantCounts = Object.fromEntries(MODALITIES.map(modality => [modality.key, 0]));
  const trend = new Map();
  const todayNoon = new Date(`${today}T12:00:00+08:00`);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(todayNoon);
    date.setDate(date.getDate() - (6 - index));
    const key = taipeiDateKey(date);
    trend.set(key, 0);
    return key;
  });
  let total = 0;
  let ties = 0;

  for (const record of records || []) {
    if (!isValidScores(record?.scores)) continue;
    total += 1;
    for (const modality of MODALITIES) averages[modality.key] += record.scores[modality.key];
    const leaders = dominantModalityKeys(record.scores);
    if (leaders.length > 1) ties += 1;
    else dominantCounts[leaders[0]] += 1;
    const key = taipeiDateKey(recordDate(record.createdAt));
    if (key && trend.has(key)) trend.set(key, trend.get(key) + 1);
  }

  if (total) {
    for (const modality of MODALITIES) averages[modality.key] = Number((averages[modality.key] / total).toFixed(2));
  }

  return {
    total,
    ties,
    averages,
    dominantCounts,
    lastSevenDays: days.map(date => ({ date, count: trend.get(date) || 0 }))
  };
}
