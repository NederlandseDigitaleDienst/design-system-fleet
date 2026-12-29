/**
 * Puts the upgrade action in design-system/, at the commit upgrade.yml runs it from. The job that files
 * the findings reads two of its files: what a finding is, and the marker an issue carries for one, is
 * for the action to say.
 *
 *   node scripts/fetch-action.mjs
 */

import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { DESIGN_SYSTEM, readPin } from './pin.mjs';

const root = join(import.meta.dirname, '..');

if (import.meta.main) {
	const { commit } = readPin();
	const target = join(root, 'design-system');
	const git = (...args) => execFileSync('git', ['-C', target, ...args], { stdio: 'inherit' });
	rmSync(target, { recursive: true, force: true });
	execFileSync('git', ['init', '--quiet', target], { stdio: 'inherit' });
	git('fetch', '--quiet', '--depth', '1', DESIGN_SYSTEM, commit);
	git('checkout', '--quiet', 'FETCH_HEAD', '--', 'upgrade');
	console.log(`The action of ${commit}.`);
}
