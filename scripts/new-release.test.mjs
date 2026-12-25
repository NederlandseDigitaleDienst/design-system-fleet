import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reasonToStart } from './new-release.mjs';

const times = { created: '2026-01-01T00:00:00Z', modified: '2026-12-23T00:00:00Z', '0.33.0': '2026-12-01T10:00:00Z', '0.34.0': '2026-12-22T10:00:00Z', '0.34.1': '2026-12-22T10:05:00Z', '0.33.1': '2026-12-23T10:00:00Z', '0.35.0-beta.1': '2026-12-23T11:00:00Z' };

describe('the daily run', () => {
	it('starts for a minor, also when a patch followed at once', () => {
		assert.match(reasonToStart(times, '2026-12-22T06:00:00Z', 3), /^0\.34\.0 may break/);
	});

	it('does not start for a patch, for one on an older minor, or for a version that is no release', () => {
		assert.equal(reasonToStart(times, '2026-12-22T10:01:00Z', 3), '');
		assert.equal(reasonToStart(times, '2026-12-23T06:00:00Z', 4), '');
	});

	it('still sees a minor when runs were skipped', () => {
		assert.match(reasonToStart(times, '2026-12-19T06:00:00Z', 5), /0\.34\.0/);
	});

	it('starts on Monday', () => {
		assert.match(reasonToStart(times, '2026-12-23T12:00:00Z', 1), /Monday/);
	});

	it('takes nothing for a time that is none', () => {
		assert.throws(() => reasonToStart(times, '', 3), /no time/);
	});
});
