import { decode, encode, key, type Step } from './steps';

export type Entry = {id: string; steps: Step[]};
export const pathId = (steps: Step[]) => key + '.' + steps.join('.');
const recent = 'stepora.recent';

// Each distinct path has its own key so saving a second tab's guide cannot overwrite the first.
export async function library(): Promise<Entry[]> {
  const data = await chrome.storage.local.get(null);
  const entries: Entry[] = [];
  for (const [id, value] of Object.entries(data)) {
    if (id !== key && !id.startsWith(key + '.')) continue;
    const steps = decode(value);
    if (steps && (id === key || id === pathId(steps))) entries.push({id, steps});
  }
  // Old installations store one valid guide directly under the v1 key.
  const last = data[recent];
  return entries.sort((a,b) => Number(b.id === last) - Number(a.id === last));
}

export async function storeGuide(steps: Step[]): Promise<Entry[]> {
  if (!decode(encode(steps))) throw Error('Invalid guide');
  const id = (await library()).find(e => pathId(e.steps) === pathId(steps))?.id ?? pathId(steps);
  await chrome.storage.local.set({[id]:encode(steps), [recent]:id});
  return library();
}

export async function removeGuide(id: string) {
  const data = await chrome.storage.local.get(recent);
  await chrome.storage.local.remove(id);
  if (data[recent] === id) await chrome.storage.local.remove(recent);
  return library();
}
