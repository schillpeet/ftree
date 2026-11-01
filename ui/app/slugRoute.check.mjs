// Run with `node app/slugRoute.check.mjs`: which tree a URL opens, where `/` leads, and the switcher's entries.
import assert from 'node:assert/strict';
import { RESERVED_SLUGS, emptyTreeOf, familyOfSlug, firstFamily, homePath, isTreeSlug, pathOf, switcherEntries } from './slugRoute.ts';

const ahorn = { id: 'm', name: 'Ahorn', slug: 'ahorn' };
const other = { id: 'o', name: 'Linde', slug: 'linde-2' };
const fallback = { id: 'd', name: 'Default', slug: 'default' };

// A slug opens the visible family with exactly that slug.
assert.equal(familyOfSlug([ahorn, other], 'ahorn'), ahorn);
assert.equal(familyOfSlug([ahorn, other], 'linde-2'), other);
// Unknown or invisible (not listed by the BFF), malformed, or no slug at all: no family.
assert.equal(familyOfSlug([ahorn], 'linde-2'), null);
assert.equal(familyOfSlug([ahorn], 'Ahorn'), null);
assert.equal(familyOfSlug([ahorn], 'ahorn/'), null);
assert.equal(familyOfSlug([ahorn], ''), null);
assert.equal(familyOfSlug([ahorn], undefined), null);
assert.equal(familyOfSlug([], 'ahorn'), null);

// Reserved routes never name a tree, even when a family carries that slug.
for (const slug of RESERVED_SLUGS) {
  assert.ok(!isTreeSlug(slug));
  assert.equal(familyOfSlug([{ id: 'x', name: slug, slug }], slug), null);
}
assert.ok(isTreeSlug('admin-2'));
assert.ok(isTreeSlug('a1-b2'));
assert.ok(!isTreeSlug('a--b'));
assert.ok(!isTreeSlug('-a'));
assert.ok(!isTreeSlug('ä'));

// `/` leads to the family named "default" (any case), else the first one, else stays.
assert.equal(firstFamily([ahorn, fallback]), fallback);
assert.equal(firstFamily([ahorn, { ...fallback, name: 'DEFAULT' }]).id, 'd');
assert.equal(firstFamily([other, ahorn]), other);
assert.equal(firstFamily([]), null);
assert.equal(homePath([ahorn, fallback]), '/default');
assert.equal(homePath([other]), '/linde-2');
assert.equal(homePath([]), null);
assert.equal(pathOf(ahorn), '/ahorn');
// The last open tree wins while it is visible; a gone, malformed or missing one falls back to the default choice.
assert.equal(homePath([ahorn, fallback], 'ahorn'), '/ahorn');
assert.equal(homePath([ahorn, fallback], 'gone'), '/default');
assert.equal(homePath([other], 'ahorn'), '/linde-2');
assert.equal(homePath([ahorn, fallback], null), '/default');
assert.equal(homePath([ahorn, fallback], 'admin'), '/default');
assert.equal(homePath([], 'ahorn'), null);

// The switcher lists every family by name and marks the open one.
assert.deepEqual(switcherEntries([other, ahorn], 'o'), [
  { id: 'm', name: 'Ahorn', href: '/ahorn', active: false },
  { id: 'o', name: 'Linde', href: '/linde-2', active: true },
]);
assert.deepEqual(
  switcherEntries([ahorn], null).map((entry) => entry.active),
  [false],
);

// The empty state: no tree at `/`, or an open tree without people; nothing while loading or when people exist.
assert.equal(emptyTreeOf([], undefined, null, null), 'noTree');
assert.equal(emptyTreeOf(null, undefined, null, null), null);
assert.equal(emptyTreeOf([], 'ahorn', null, null), null);
assert.equal(emptyTreeOf([ahorn], undefined, null, null), null);
assert.equal(emptyTreeOf([ahorn], 'ahorn', ahorn, []), 'noPeople');
assert.equal(emptyTreeOf([ahorn], 'ahorn', ahorn, null), null);
assert.equal(emptyTreeOf([ahorn], 'ahorn', ahorn, [{ id: 'p' }]), null);
