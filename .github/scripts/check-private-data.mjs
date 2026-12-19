// Fails when a change adds a private name or an absolute path of someone's computer, and never prints what it found.
// The names live outside the repository, because a committed list would publish them: in the PRIVATE_NAMES secret in CI,
// locally in ~/.config/ftree/private-names.txt. One name per line, whole words, any case; `name*` also matches longer
// words, `#` starts a comment. Without a list only the paths are checked.
//
// Usage: check-private-data.mjs --staged | --range <base> <head> | --message <file>
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Not /home/<name> and not /users/<id> in lower case: those are routes.
const LOCAL_PATH = /(?:\/Users\/|[A-Za-z]:\\{1,2}Users\\{1,2})[\p{L}\p{N}._-]+/u;

export function parseNames(list) {
  return list
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*/, '').trim())
    .filter((line) => line.replaceAll('*', ''))
    .map((name) => {
      const words = name.normalize('NFC').replace(/\*+$/, '').trim().split(/\s+/);
      const pattern = words.map((word) => word.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('\\s+');
      return new RegExp(`(?<!\\p{L})${pattern}${name.endsWith('*') ? '' : '(?!\\p{L})'}`, 'iu');
    });
}

/** What is wrong with the text, without repeating the text itself. */
export function problemIn(text, names) {
  const normalized = text.normalize('NFC');
  if (names.some((name) => name.test(normalized))) return 'private name';
  return LOCAL_PATH.test(normalized) ? 'local path' : null;
}

/** The added lines of a `git diff -U0`, with the file and line number they get. */
export function addedLines(diff) {
  const added = [];
  let file = '';
  let line = 0;
  let removedLeft = 0;
  let addedLeft = 0;
  for (const text of diff.split('\n')) {
    if (removedLeft && text.startsWith('-')) removedLeft--;
    else if (addedLeft && text.startsWith('+')) {
      added.push({ file, line: line++, text: text.slice(1) });
      addedLeft--;
    } else if (text.startsWith('+++ ')) file = text.slice(4).replace(/\t$/, '').replace(/^b\//, '');
    else {
      const hunk = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(text);
      if (hunk) [removedLeft, line, addedLeft] = [Number(hunk[1] ?? 1), Number(hunk[2]), Number(hunk[3] ?? 1)];
    }
  }
  return added;
}

export function checkDiff(diff, files, names) {
  const hidden = new Set(files.filter((file) => problemIn(file, names)));
  return [
    ...[...hidden].map((file) => `${problemIn(file, names)} in the name of a changed file`),
    ...addedLines(diff).flatMap(({ file, line, text }) => {
      const problem = problemIn(text, names);
      return problem ? [`${problem} in ${hidden.has(file) ? '(hidden file name)' : file}:${line}`] : [];
    }),
  ];
}

export function checkMessage(message, names) {
  // `git commit --verbose` appends the diff below this line; git drops it from the message.
  return message
    .split(/^# -+ >8 -+$/m)[0]
    .split('\n')
    .flatMap((text, index) => {
      const problem = problemIn(text, names);
      return problem ? [`${problem} in line ${index + 1} of the message`] : [];
    });
}

function git(...args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 1 << 30 });
}

function main([mode, ...args]) {
  const file = join(homedir(), '.config', 'ftree', 'private-names.txt');
  const list = process.env.PRIVATE_NAMES || (!process.env.CI && existsSync(file) ? readFileSync(file, 'utf8') : '');
  const names = parseNames(list);

  let problems;
  if (mode === '--message' && args.length === 1) problems = checkMessage(readFileSync(args[0], 'utf8'), names);
  else if ((mode === '--staged' && !args.length) || (mode === '--range' && args.length === 2)) {
    const range = mode === '--staged' ? ['--cached'] : args;
    const options = ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--diff-filter=d'];
    problems = checkDiff(
      git(...options, '--no-color', '-U0', '--src-prefix=a/', '--dst-prefix=b/', ...range),
      git(...options, '--name-only', '-z', ...range).split('\0').filter(Boolean),
      names,
    );
  } else {
    console.error('Usage: check-private-data.mjs --staged | --range <base> <head> | --message <file>');
    process.exit(2);
  }

  if (!names.length && mode !== '--message') {
    const note = 'No list of private names, so only local paths were checked (see CONTRIBUTING.md).';
    console.error(process.env.CI ? `::warning::${note}` : note);
  }
  if (problems.length) {
    console.error(['Private data found:', ...problems.map((problem) => `  ${problem}`)].join('\n'));
    console.error('Use invented names and repository-relative paths.');
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
