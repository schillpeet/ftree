// Run with `node .github/scripts/check-private-data.check.mjs`: private names and local paths are found, never printed.
import assert from 'node:assert/strict';
import { addedLines, checkDiff, checkMessage, parseNames, problemIn } from './check-private-data.mjs';

const names = parseNames('# comment\n\nZyxwert\nQuorbin*  # with longer words\nÄnnix Vörl\n*\n');
assert.equal(names.length, 3);

for (const text of ['Zyxwert', 'the zyxwert case', 'fam-zyxwert', 'zyxwert_2', "'Zyxwert',", 'quorbinFamily', 'ÄNNIX  vörl', 'A\u0308nnix Vo\u0308rl'])
  assert.equal(problemIn(text, names), 'private name', text);
for (const text of ['zyxwerts', 'azyxwert', 'ännix', 'Linde', '']) assert.equal(problemIn(text, names), null, text);

// Split, so that this file passes its own check.
const mac = ['', 'Users', 'someone', 'code'].join('/');
const windows = ['C:', 'Users', 'someone'].join('\\');
assert.equal(problemIn(`see ${mac}`, []), 'local path');
assert.equal(problemIn(windows, []), 'local path');
assert.equal(problemIn(windows.replaceAll('\\', '\\\\'), []), 'local path');
for (const text of ['/Users/<name>/', '/home/how', '$HOME/code', '/api/users/7']) assert.equal(problemIn(text, []), null, text);

const diff = `diff --git a/a.md b/a.md
--- a/a.md
+++ b/a.md
@@ -3 +3,2 @@ Zyxwert in the context
-Zyxwert is removed
+fine
+Zyxwert is added
@@ -9,0 +11 @@
+++ zyxwert looks like a header
diff --git a/new.txt b/new.txt
--- /dev/null
+++ b/new.txt
@@ -0,0 +1 @@
+${mac}
\\ No newline at end of file
`;
assert.deepEqual(addedLines(diff).map(({ file, line }) => `${file}:${line}`), ['a.md:3', 'a.md:4', 'a.md:11', 'new.txt:1']);
assert.deepEqual(checkDiff(diff, ['a.md', 'new.txt'], names), [
  'private name in a.md:4',
  'private name in a.md:11',
  'local path in new.txt:1',
]);

const secretFile = checkDiff('--- /dev/null\n+++ b/zyxwert.md\n@@ -0,0 +1 @@\n+Zyxwert\n', ['zyxwert.md'], names);
assert.equal(secretFile.length, 2);
assert.doesNotMatch(secretFile.join('\n'), /zyxwert/i);

assert.deepEqual(checkMessage('fix(ui): x\n\nfor Zyxwert\n', names), ['private name in line 3 of the message']);
assert.deepEqual(checkMessage('fix(ui): x\n# ------------------------ >8 ------------------------\n-Zyxwert\n', names), []);

console.log('check private data ok');
