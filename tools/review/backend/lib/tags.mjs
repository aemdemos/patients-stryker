/*
 * The colour tags' names (7 Dec 2026): what each of the 8 colours (threads.js TAG_COLOURS) means,
 * shared by both sides and written by either; a colour without a name is just its colour.
 * <space>/tags.json { at, tags: { <colour>: { name, by, at } } } (std: tags.json)
 */
import { TAG_COLOURS } from '../../threads.js';

const fileOf = (space) => `${space === 'std' ? '' : `${space}/`}tags.json`;
export const MAX_TAG_NAME = 40;

/** every named colour ({ tags: {} } when none yet) */
export async function readTagNames(files, space) {
  try {
    const data = JSON.parse((await files.read(fileOf(space))).toString());
    return data && typeof data.tags === 'object' ? data : { tags: {} };
  } catch (e) {
    return { tags: {} };
  }
}

/** what is wrong with a name change, or null */
export function tagNameProblem(colour, name) {
  if (!TAG_COLOURS.includes(colour)) return `colour: one of ${TAG_COLOURS.join(', ')}`;
  if (typeof name !== 'string' || name.length > MAX_TAG_NAME) return `name: text, up to ${MAX_TAG_NAME} characters`;
  return null;
}

/** a colour's name set (empty: removed, the colour stays) → its entry, or null when removed */
export async function writeTagName(files, space, colour, name, by) {
  const data = await readTagNames(files, space);
  const text = name.trim().replace(/\s+/g, ' ');
  const at = new Date().toISOString();
  if (text) data.tags[colour] = { name: text, by, at };
  else delete data.tags[colour];
  await files.write(fileOf(space), JSON.stringify({ at, tags: data.tags }));
  return data.tags[colour] || null;
}
