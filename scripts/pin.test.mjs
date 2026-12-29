import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { commitOf, pinIn, readPin } from './pin.mjs';

const [a, b] = ['a'.repeat(40), 'b'.repeat(40)];
const line = (ref) => `      - uses: NederlandseDigitaleDienst/design-system/upgrade@${ref}\n`;

describe('the action the fleet runs', () => {
	it('is one whole commit with its release behind it, and no tag or branch, which can move', () => {
		assert.deepEqual(pinIn(line(`${a} # v0.35.0`)), { commit: a, release: 'v0.35.0' });
		assert.equal(pinIn(line(`${a} # unreleased`)).release, 'unreleased');
		for (const wrong of [line('v0.35.0 # v0.35.0'), line('main # v0.35.0'), line('abc123 # v0.35.0'), line(a), line(`${a} # main`), line(`${a} # v0.35.0`) + line(`${b} # v0.35.0`), '']) assert.throws(() => pinIn(wrong));
	});

	it('is that in the workflow', () => {
		assert.ok(readPin().commit);
	});

	it('is held against the commit of the tag, also of a tag with a message', () => {
		assert.equal(commitOf(`${a}\trefs/tags/v0.35.0\n`, 'v0.35.0'), a);
		assert.equal(commitOf(`${a}\trefs/tags/v0.35.0\n${b}\trefs/tags/v0.35.0^{}\n`, 'v0.35.0'), b);
		assert.equal(commitOf('', 'v0.35.0'), undefined);
	});
});
