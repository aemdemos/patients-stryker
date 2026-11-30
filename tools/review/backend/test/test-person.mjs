/*
 * A test person for the browser tests (30 Nov 2026, the DA sign-in), in place of the test
 * invitations they used before: added to the review's people list with a review session, and
 * shaped like an invitation ({ token, id, email, name }) so the tests change little:
 * - token: the session, in the tool's address as `#session=` (kept in the browser, so other tabs
 *   of the same browser have it too) or in the x-review-invite header of a backend request;
 * - id: what admin purge-invite removes the person's entries with (`p:<email>`);
 * - email: what admin person-forget removes the person with (in `where`: the person's space).
 * usage: const rev = await testPerson(admin, { name, role, paths, space });
 */
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function testPerson(admin, {
  name, role = 'reviewer', paths = ['/'], days, ...rest
}) {
  const email = `zz-${slug(name)}@example.com`;
  const put = await admin({
    op: 'person-put', email, name, role, paths, ...rest,
  });
  if (put?.error) throw new Error(`test person ${email}: ${JSON.stringify(put.error)}`);
  const { session } = await admin({ op: 'test-session', email, ...rest });
  if (!session) throw new Error(`no review session for the test person ${email}`);
  // (where: the space the person was added in, for the clean-up's admin calls)
  return {
    token: session, id: `p:${email}`, email, name, days, where: rest.space ? { space: rest.space } : {},
  };
}

/** the test person gone: their entries (purge-invite) and the person (person-forget) */
export async function dropPerson(admin, person, extra = {}) {
  if (!person) return null;
  const purged = await admin({
    op: 'purge-invite', id: person.id, ...person.where, ...extra,
  });
  await admin({
    op: 'person-forget', email: person.email, ...person.where, ...extra,
  });
  return purged;
}
