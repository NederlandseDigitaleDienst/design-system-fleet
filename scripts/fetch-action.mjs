/**
 * Puts the upgrade action in design-system/, at the commit upgrade.yml runs it from. The job that files
 * the findings reads two of its files: what a finding is, and the marker an issue carries for one, is
 * for the action to say.
 *
 *   node scripts/fetch-action.mjs
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

/** The commit in a line `uses: NederlandseDigitaleDienst/design-system/upgrade@<commit>`. Only a commit: a tag can move. */
export function commitIn(workflow) {
	const commits = [...workflow.matchAll(/^\s*- uses: NederlandseDigitaleDienst\/design-system\/upgrade@(\S+)/gm)].map((match) => match[1]);
	if (commits.length !== 1 || !/^[0-9a-f]{40}$/.test(commits[0])) throw new Error('upgrade.yml runs the action of the design system once, from a whole commit.');
	return commits[0];
}

if (import.meta.main) {
	const commit = commitIn(readFileSync(join(root, '.github', 'workflows', 'upgrade.yml'), 'utf8'));
	const target = join(root, 'design-system');
	const git = (...args) => execFileSync('git', ['-C', target, ...args], { stdio: 'inherit' });
	rmSync(target, { recursive: true, force: true });
	execFileSync('git', ['init', '--quiet', target], { stdio: 'inherit' });
	git('fetch', '--quiet', '--depth', '1', 'https://github.com/NederlandseDigitaleDienst/design-system', commit);
	git('checkout', '--quiet', 'FETCH_HEAD', '--', 'upgrade');
	console.log(`The action of ${commit}.`);
}
