/**
 * Whether the daily run starts a round: at once for a release that may break something, and on Monday
 * for whatever came out. Under 1.0 a minor is what may break, so a patch waits for Monday.
 *
 *   npm view @nldd/design-system time --json | node scripts/new-release.mjs <since> <day>
 *
 * `since` is when the run before this one started, and not a day ago: GitHub can start a scheduled run
 * late, or skip one. `day` is that of the week, 1 for Monday. Prints the reason to start, or nothing.
 */

import { readFileSync } from 'node:fs';

const RELEASE = /^\d+\.\d+\.\d+$/;

const compare = (a, b) => {
	const [x, y] = [a, b].map((version) => version.split('.').map(Number));
	return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
const minorOf = (version) => version.slice(0, version.lastIndexOf('.'));

/**
 * @param {Record<string, string>} times - when each version came out, as npm gives it
 * @param {string} since - an ISO time
 * @param {number} day - of the week, 1 for Monday
 * @returns {string} why a round starts now; empty when it does not
 */
export function reasonToStart(times, since, day) {
	const from = Date.parse(since);
	if (Number.isNaN(from)) throw new Error(`${since} is no time.`);
	if (day === 1) return 'It is Monday: the releases of the week go out.';
	const versions = Object.keys(times).filter((version) => RELEASE.test(version)).sort(compare);
	// Against the highest one below it, and not the one published before: a patch on an older minor can come later.
	const breaking = versions.filter((version, at) => Date.parse(times[version]) > from && at > 0 && minorOf(versions[at - 1]) !== minorOf(version));
	return breaking.length > 0 ? `${breaking.at(-1)} may break something: it goes out at once.` : '';
}

if (import.meta.main) {
	const [since, day] = process.argv.slice(2);
	console.log(reasonToStart(JSON.parse(readFileSync(0, 'utf8')), since, Number(day)));
}
