import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { commitIn } from './fetch-action.mjs';

const line = (ref) => `      - uses: NederlandseDigitaleDienst/design-system/upgrade@${ref} # v0.35.0\n`;

describe('the action the fleet runs', () => {
	it('is one whole commit, and no tag or branch, which can move', () => {
		assert.equal(commitIn(line('a'.repeat(40))), 'a'.repeat(40));
		for (const wrong of [line('v0.35.0'), line('main'), line('abc123'), line('a'.repeat(40)) + line('b'.repeat(40)), '']) assert.throws(() => commitIn(wrong));
	});

	it('is that in the workflow', () => {
		assert.ok(commitIn(readFileSync(new URL('../.github/workflows/upgrade.yml', import.meta.url), 'utf8')));
	});
});
