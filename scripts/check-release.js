// Refuses a release whose tag, package version and CHANGELOG do not agree, or whose tagged
// commit is not on main.
// The tag comes from RELEASE_TAG. A manual run has none.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

function releaseProblems({ tag, version, changelog }) {
  const problems = [];
  if (tag && tag !== `v${version}`) problems.push(`The tag ${tag} does not match the version ${version} in package.json.`);
  const listed = changelog.split(/\r?\n/).some((line) => line === `## ${version}` || line.startsWith(`## ${version} `));
  if (!listed) problems.push(`CHANGELOG.md has no heading "## ${version}".`);
  return problems;
}

// Only for a tag. Needs the full history: origin/main must be known.
function mainProblems({ tag, cwd }) {
  if (!tag) return [];
  const args = ['merge-base', '--is-ancestor', 'HEAD', 'refs/remotes/origin/main'];
  const { status, stderr, error } = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (status === 0) return [];
  if (status === 1) return [`The commit of the tag ${tag} is not on main.`];
  return [`Could not check that the tag ${tag} is on main: ${error?.message ?? stderr.trim()}`];
}

if (require.main === module) {
  const { version } = require('../package.json');
  const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');
  const tag = process.env.RELEASE_TAG;
  const problems = [...releaseProblems({ tag, version, changelog }), ...mainProblems({ tag })];
  problems.forEach((problem) => console.error(problem));
  if (problems.length) process.exit(1);
  console.log(`Release checks passed for version ${version}.`);
}

module.exports = { releaseProblems, mainProblems };
