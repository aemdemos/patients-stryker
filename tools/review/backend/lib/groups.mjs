/*
 * What each group of pages consists of (30 Nov 2026): a short description per group id
 * (threads.js GROUP_ID, e.g. product-detail-g3), written by whoever defines the group, the AOE
 * team or a reviewer, so colleagues and the other side know what it holds.
 * <space>/groups.json { at, groups: { <id>: { description, by, at } } } (std: groups.json)
 */
import { GROUP_ID } from '../../threads.js';

const fileOf = (space) => `${space === 'std' ? '' : `${space}/`}groups.json`;
export const MAX_DESCRIPTION = 400;

/** every group's description ({ groups: {} } when none yet) */
export async function readGroups(files, space) {
  try {
    const data = JSON.parse((await files.read(fileOf(space))).toString());
    return data && typeof data.groups === 'object' ? data : { groups: {} };
  } catch (e) {
    return { groups: {} };
  }
}

/** what is wrong with a description change, or null */
export function groupInfoProblem(id, description) {
  if (typeof id !== 'string' || !GROUP_ID.test(id)) return 'id: a group id like product-detail-g3';
  if (typeof description !== 'string' || description.length > MAX_DESCRIPTION) return `description: text, up to ${MAX_DESCRIPTION} characters`;
  return null;
}

/** a group's description set (empty: removed) → its entry, or null when removed */
export async function writeGroupInfo(files, space, id, description, by) {
  const data = await readGroups(files, space);
  const text = description.trim().replace(/\s+/g, ' ');
  const at = new Date().toISOString();
  if (text) data.groups[id] = { description: text, by, at };
  else delete data.groups[id];
  await files.write(fileOf(space), JSON.stringify({ at, groups: data.groups }));
  return data.groups[id] || null;
}
