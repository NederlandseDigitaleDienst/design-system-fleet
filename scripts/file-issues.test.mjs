import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { appToken, commentBody, gather, issueBody, knownIssues, plan, pullComment, targetOf } from './file-issues.mjs';
import { fingerprintOf, marker } from '../design-system/upgrade/findings.mjs';

const finding = (title, blocking = false, sources = []) => ({ fingerprint: fingerprintOf(title), title, body: `Wat ${title} doet.`, blocking, sources });

describe('the job that files the findings of the fleet', () => {
	it('gathers one entry per fingerprint, blocking when one repository found it blocking, with the pull requests', () => {
		const dir = mkdtempSync(join(tmpdir(), 'nldd-findings-'));
		const same = finding('nldd-table scrolt niet');
		for (const [run, blocking, number] of [['a', false, 4], ['b', true, 9]]) {
			mkdirSync(join(dir, run));
			writeFileSync(join(dir, run, `${same.fingerprint}.json`), JSON.stringify({ ...same, blocking, seen: blocking ? '2026-11-20T00:00:00.000Z' : '2026-11-10T00:00:00.000Z' }));
			writeFileSync(join(dir, run, 'source.json'), JSON.stringify({ repository: `team/${run}`, number }));
		}
		const [gathered] = gather(dir);
		assert.equal(gathered.blocking, true);
		assert.equal(gathered.seen, '2026-11-20T00:00:00.000Z', 'the newest version it was found in');
		assert.deepEqual(gathered.sources, [{ repository: 'team/a', number: 4 }, { repository: 'team/b', number: 9 }]);
	});

	it('knows an issue by the marker in its text or a comment, and by what a model decided', () => {
		const a = finding('A');
		const b = finding('B');
		const known = knownIssues([{ number: 12, text: `Iets\n${marker(a.fingerprint)}` }], { [b.fingerprint]: 30, nonsense: 'new' });
		assert.deepEqual([...known], [[a.fingerprint, 12], [b.fingerprint, 30]]);
	});

	it('adds to what is known, files the rest up to the limit, what blocks first and then what most apps have', () => {
		const findings = [finding('wens', false, [{}]), finding('vaak', false, [{}, {}, {}]), finding('blokkeert', true, [{}]), finding('bekend', true, [{}])];
		const known = new Map([[findings[3].fingerprint, 7]]);
		const steps = plan(findings, known, 2).map(({ finding: { title }, action, issue }) => [title, action, issue]);
		assert.deepEqual(steps, [['blokkeert', 'file', undefined], ['bekend', 'comment', 7], ['vaak', 'file', undefined], ['wens', 'wait', undefined]]);
	});

	it('opens an issue again that was closed as done before the version the finding is in, and follows a duplicate', () => {
		const seen = '2026-11-20T00:00:00.000Z';
		const done = { number: 31, state: 'CLOSED', stateReason: 'COMPLETED', closedAt: '2026-11-19T00:00:00Z' };
		assert.deepEqual(targetOf(done, seen), { number: 31, opens: true });
		assert.deepEqual(targetOf({ ...done, closedAt: '2026-11-21T00:00:00Z' }, seen), { number: 31, opens: false }, 'solved since, and not in a release yet');
		assert.deepEqual(targetOf({ ...done, stateReason: 'NOT_PLANNED' }, seen), { number: 31, opens: false }, 'what the design system decided stands');
		assert.deepEqual(targetOf({ number: 31, state: 'OPEN' }, seen), { number: 31, opens: false });
		assert.deepEqual(targetOf({ number: 40, state: 'CLOSED', stateReason: 'DUPLICATE', closedAt: done.closedAt, duplicateOf: done }, seen), { number: 31, opens: true });
		assert.match(commentBody(finding('a', true), '0.29.0', true), /^Dit issue gaat weer open, want het probleem is er nog\. Gevonden bij de upgrade naar 0\.29\.0/);
	});

	it('leaves no hidden marker and calls no one by name in a comment on a pull request', () => {
		assert.doesNotMatch(pullComment(finding('nldd-table voor @iemand <!-- x -->'), 3), /@iemand|<!--/);
	});

	it('writes the issue, the comment and the note on a pull request, with the marker and no app', () => {
		const blocking = finding('nldd-table scrolt niet', true, [{ repository: 'team/a', number: 4 }, { repository: 'team/b', number: 9 }]);
		assert.match(issueBody(blocking, '0.29.0'), /bij 2 apps\. Het blokkeert die upgrade[^]*<!-- nldd-finding [0-9a-f]{12} -->\n$/);
		assert.doesNotMatch(issueBody(blocking, '0.29.0'), /team\//);
		assert.match(commentBody(blocking, '0.29.0'), /^Ook gevonden bij de upgrade naar 0\.29\.0, bij 2 apps\. Het blokkeert die upgrade\./);
		assert.equal(pullComment(blocking, 31), 'Deze pull request wacht op NederlandseDigitaleDienst/design-system#31: nldd-table scrolt niet. Hij blijft op concept tot een release dat oplost; de eerste run daarna zet hem op klaar.');
	});

	it('gives its JWT to GitHub as Bearer, the only way it is taken, and says when GitHub refuses', async (t) => {
		const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
		const calls = [];
		t.mock.method(globalThis, 'fetch', async (url, { method, headers, body }) => {
			calls.push([method, new URL(url).pathname, headers.Authorization.split(' ')[0], body && JSON.parse(body)]);
			return Response.json(method === 'GET' ? { id: 5 } : { token: 'geheim' });
		});
		assert.equal(await appToken('team/a', { id: '12', key: privateKey }), 'geheim');
		assert.deepEqual(calls, [
			['GET', '/repos/team/a/installation', 'Bearer', undefined],
			['POST', '/app/installations/5/access_tokens', 'Bearer', { repositories: ['a'], permissions: { pull_requests: 'write' } }],
		]);
		t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 401 }));
		await assert.rejects(appToken('team/a', { id: '12', key: privateKey }), /401/);
	});
});
