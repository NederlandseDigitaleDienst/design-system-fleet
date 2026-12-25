/**
 * The commit of the design system upgrade.yml runs the action from, and the release it is.
 *
 *   node scripts/pin.mjs [--released]
 *
 * Dependabot raises a commit only where it is that of a tag, and shows the version in the comment behind
 * it. So this fails when the two do not agree. `# unreleased` is for the time before the first release
 * that has the action: it warns, and with --released it fails.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const DESIGN_SYSTEM = 'https://github.com/NederlandseDigitaleDienst/design-system';

/** The line `uses: NederlandseDigitaleDienst/design-system/upgrade@<commit> # v<version>`. Only a commit: a tag can move. */
export function pinIn(workflow) {
	const pins = [...workflow.matchAll(/^\s*- uses: NederlandseDigitaleDienst\/design-system\/upgrade@(\S+)(?: # (\S+))?$/gm)];
	const [, commit, release] = pins[0] ?? [];
	if (pins.length !== 1 || !/^[0-9a-f]{40}$/.test(commit) || !/^(v\d+\.\d+\.\d+|unreleased)$/.test(release)) {
		throw new Error('upgrade.yml runs the action of the design system once, from a whole commit, with its release behind it: `@<commit> # v<version>`.');
	}
	return { commit, release };
}

/** The commit of a tag in what `git ls-remote` prints. A tag with a message has a second line, with the commit it is of. */
export function commitOf(listed, tag) {
	const refs = new Map(listed.split('\n').map((line) => line.split('\t').reverse()));
	return refs.get(`refs/tags/${tag}^{}`) ?? refs.get(`refs/tags/${tag}`);
}

export const readPin = () => pinIn(readFileSync(join(import.meta.dirname, '..', '.github', 'workflows', 'upgrade.yml'), 'utf8'));

if (import.meta.main) {
	const { commit, release } = readPin();
	if (release === 'unreleased') {
		const isError = process.argv.includes('--released');
		console.log(`::${isError ? 'error' : 'warning'}::The action is pinned to ${commit}, which is no release. Pin it to the commit of a tag, with the version behind it.`);
		process.exitCode = isError ? 1 : 0;
	} else {
		const tagged = commitOf(execFileSync('git', ['ls-remote', DESIGN_SYSTEM, `refs/tags/${release}`, `refs/tags/${release}^{}`], { encoding: 'utf8' }), release);
		if (tagged !== commit) throw new Error(`${release} of the design system is ${tagged ?? 'no tag'}, and upgrade.yml has ${commit}.`);
		console.log(`The action of ${release}.`);
	}
}
