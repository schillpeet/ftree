# Contributing to ftree

Thanks for helping! This guide covers how to get the project running and how changes reach `main`.

## Get started

Contributors work in a fork: fork [schillpeet/ftree](https://github.com/schillpeet/ftree) on GitHub, then clone your fork and add this repository as `upstream`.

```bash
git clone git@github.com:<your-user>/ftree.git
cd ftree
git remote add upstream git@github.com:schillpeet/ftree.git
./setup.sh      # checks Node, pnpm, Docker, Java and tells you how to install what is missing
./start.sh      # PostgreSQL, Swagger UI, backend, UI
```

Open [http://localhost:3000](http://localhost:3000). The [README](README.md) explains the layout and the individual commands, and [`docs/project-overview.md`](docs/project-overview.md) describes what is implemented and what is planned.
Read the overview before changing product behavior, data, or architecture, and keep it accurate when you do.

## Branches and commits

1. Never commit to `main`. Start every branch from the latest `main` of this repository:

   ```bash
   git fetch upstream
   git switch -c <type>/<scope>-<message-in-kebab-case> upstream/main
   ```

   For example `feat/ui-add-person-detail-panel`.

2. Write commit messages as `<type>(<scope>): <message>`, entirely lowercase, in English, in the imperative mood, for example `feat(ui): add person detail panel`. `./setup.sh` enables the `.githooks/commit-msg` hook that rejects other messages, and the PR-title workflow checks the pull request title and its commit override lines with the same script.

   | Type       | Use for                                                    |
   | ---------- | ---------------------------------------------------------- |
   | `feat`     | new user-facing or developer-facing functionality          |
   | `fix`      | bug fixes                                                  |
   | `docs`     | documentation-only changes                                 |
   | `refactor` | code restructuring without behavior changes                |
   | `test`     | adding or changing tests                                   |
   | `chore`    | maintenance that adds no functionality                     |
   | `build`    | build system or external dependency changes                |
   | `ci`       | CI configuration changes                                   |
   | `deps`     | dependency updates, reserved for Dependabot                |

   Scopes are `ui`, `bff`, `db`, and `repo`. Mark breaking changes with `!`, for example `feat(bff)!: rename member fields`.
   Choose the type by meaning: anything that introduces new functionality is `feat`, even if it only touches scripts or configuration.

3. Do not edit generated API code. Change [`api/openapi.yaml`](api/openapi.yaml) and regenerate (`(cd ui && pnpm api:generate)`; the backend regenerates on build).

4. Never add personal data of real people, not even in tests; see [Keep personal data out](#keep-personal-data-out).

5. Family relationships and identifying information are sensitive. Do not assume public access, and define authorization and sharing rules before implementing anything that shares data.

## Keep personal data out

This repository is public, and what is pushed once stays in its history, in forks, and in clones. To protect your own privacy and that of your family and friends, no data of real people belongs here: not in code, tests, docs, screenshots, commit messages, or pull requests.

- Use invented names, for example the fictional family "Linde" with the slug `fam-linde`, and repository-relative paths instead of `/Users/<name>/…`. [`AGENTS.md`](AGENTS.md) gives coding agents the same rule.
- `./setup.sh` enables git hooks that stop a commit with an absolute local path or a name from your own list. The list is optional but recommended if you try ftree with your real family: put the names into `~/.config/ftree/private-names.txt`, outside the repository, and never commit it.

  ```text
  # one name per line, whole words, upper and lower case are the same
  Firstname
  Firstname Lastname
  # a * at the end also matches longer words
  Lastname*
  ```

- The hooks and the `validate` check run [`check-private-data.mjs`](.github/scripts/check-private-data.mjs), which reports the file and line of a finding but never the text. On pull requests from forks the check knows no names and only finds local paths, so your own list is what protects you.
- If personal data was pushed anyway, do not just delete it in a new commit and do not open a public issue; report it as described in [`SECURITY.md`](SECURITY.md#personal-data-in-the-repository).

## Check your change

New functionality and bug fixes come with automated tests: backend changes with JUnit tests under `bff/src/test`, UI logic with a `ui/app/*.check.mjs` self-check that CI runs.
A pull request without tests for new behavior is not merged.

Run what CI runs before you push. Run pnpm from inside `ui/`: only there it switches to the pnpm version pinned in `ui/package.json`, while `pnpm --dir ui` would use whatever version is installed globally.

```bash
(cd ui && pnpm lint && pnpm typecheck && pnpm build)
(cd bff && ./gradlew build)         # needs the database running (./start.sh)
```

Then bring your branch up to date and re-run the checks if anything came in:

```bash
git fetch upstream && git rebase upstream/main
```

## Open a pull request

1. Push your branch to your fork (`git push -u origin HEAD`; after a rebase `git push --force-with-lease`).
2. Open a pull request from your fork against `main` of this repository. The PR title uses the same lowercase `<type>(<scope>): <message>` format; the `validate` check fails otherwise.
3. Wait for the required checks (`validate`, `ci-ok`) to pass. For first-time contributors a maintainer approves the workflow runs first; workflows from forks get no secrets.
4. A maintainer reviews every pull request from a fork and merges it once the checks pass.

Release notes and version bumps are generated by release-please from the commit types. Never set versions or create tags by hand.
The maintainer works in this repository directly, so for them `upstream` is `origin`.
Pull requests are squash-merged. One that contains several independently releasable features or fixes lists them in its description, one Conventional Commit line each, so every change gets its own changelog entry:

```
BEGIN_COMMIT_OVERRIDE
fix(bff): bound gedcom import memory (#259)
feat(ui): add empty tree onboarding and feedback link (#259)
END_COMMIT_OVERRIDE
```

## Reporting problems

Open an issue with what you did, what you expected, and what happened. Do not post real family data; use the fictional demo family in [`docs/preview/demo.ged`](docs/preview/demo.ged) instead.
