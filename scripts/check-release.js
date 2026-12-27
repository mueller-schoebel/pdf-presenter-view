// Refuses a release whose tag, package version and CHANGELOG do not agree.
// The tag comes from RELEASE_TAG. A manual run has none.
const fs = require('node:fs');

function releaseProblems({ tag, version, changelog }) {
  const problems = [];
  if (tag && tag !== `v${version}`) problems.push(`The tag ${tag} does not match the version ${version} in package.json.`);
  const listed = changelog.split(/\r?\n/).some((line) => line === `## ${version}` || line.startsWith(`## ${version} `));
  if (!listed) problems.push(`CHANGELOG.md has no heading "## ${version}".`);
  return problems;
}

if (require.main === module) {
  const { version } = require('../package.json');
  const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');
  const problems = releaseProblems({ tag: process.env.RELEASE_TAG, version, changelog });
  problems.forEach((problem) => console.error(problem));
  if (problems.length) process.exit(1);
  console.log(`Release checks passed for version ${version}.`);
}

module.exports = { releaseProblems };
