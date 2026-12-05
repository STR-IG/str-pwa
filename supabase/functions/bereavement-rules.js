export const BEREAVEMENT_REFORM_DATE = '2026-11-26';

const closeFamily = new Set(['Cónyuge', 'Pareja de hecho', 'Padre', 'Madre', 'Hijo', 'Hija']);

export function bereavementDuration(relationship, scope, deathDate, travel) {
  if (!relationship || !deathDate || scope !== 'eligible') return null;
  if (deathDate >= BEREAVEMENT_REFORM_DATE) {
    if (closeFamily.has(relationship)) return 10;
    return travel === 'yes' ? 5 : 3;
  }
  return travel === 'yes' ? 4 : 2;
}

export function latestBereavementStart(deathDate) {
  if (!deathDate || deathDate < BEREAVEMENT_REFORM_DATE) return null;
  const date = new Date(`${deathDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + 28);
  return date.toISOString().slice(0, 10);
}
