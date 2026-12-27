# Releasing

A tag `vX.Y.Z` starts `.github/workflows/release.yml`. It checks that the tag matches the version in `package.json`, that `CHANGELOG.md` has a `## X.Y.Z` heading and that the tagged commit is on `main`, runs `make ci` on Ubuntu and keeps the VSIX. A second job then publishes exactly that file, after a person approves it. A manual run (`gh workflow run release.yml`) builds and checks, and cannot publish.

## State

Checked on 2026-12-27:

- Version 0.1.0 is on the [Marketplace](https://marketplace.visualstudio.com/items?itemName=mueller-schoebel.pdf-presenter-view).
- The `build` job of this workflow built the VSIX for tag `v0.1.0`. That file was uploaded by hand, and the `publish` job was rejected.
- **Not tested yet:** publishing with OIDC.

## How publishing signs in

Checked on 2026-12-27:

- Marketplace Trusted Publishing: GitHub Actions gets a short-lived credential through OIDC (`vsce publish --oidc`). No Personal Access Token is stored. See [Publishing Extensions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension), the [announcement](https://developer.microsoft.com/blog/trusted-publishing-visual-studio-marketplace/) and the [vsce README](https://github.com/microsoft/vscode-vsce#trusted-publishing).
- The same VS Code page says that global Personal Access Tokens in Azure DevOps are retired on 2027-01-27.
- `vsce` is pinned to 4.1.1. It needs Node.js 22, and `vsce publish --help` lists `--oidc`.

## Once, before the first publish with OIDC

Only a person can do this.

The publisher `mueller-schoebel` exists. So does the GitHub environment `marketplace`: the maintainer account is the required reviewer, and only `v*` tags may deploy. Change the reviewer under **Settings > Environments** if someone else should approve. Check: `gh api repos/mueller-schoebel/pdf-presenter-view/environments/marketplace --jq '[.protection_rules[].type]'` lists `required_reviewers` and `branch_policy`.

Publishing also needs a trusted publishing policy. Open <https://marketplace.visualstudio.com/manage>, select the publisher, then **Trusted Publishing**, and create the policy if it is not there:

| Field | Value |
| --- | --- |
| Policy name | `Release workflow` |
| Repository owner | `mueller-schoebel` |
| Repository | `pdf-presenter-view` |
| Workflow | `release.yml` |
| Environment | `marketplace` |

Check: the Trusted Publishing page lists the policy with these values. Its last use stays empty until the first publish with OIDC.

## Each release

### 1. Prepare

In a pull request set the new version with `npm version X.Y.Z --no-git-tag-version` and add `## X.Y.Z` to `CHANGELOG.md`, if it is not there yet. Merge it when CI is green.

Check: `node scripts/check-release.js` prints that the checks passed for the new version.

### 2. Test by hand

Automated tests do not cover real screens or devices. Use the VSIX from `make package`.

1. Run `code --install-extension pdf-presenter-view-<version>.vsix` in a WSL window first (the authors' own setup, which CI never covers), then in a local window, and restart VS Code. Check: `code --list-extensions --show-versions` shows `mueller-schoebel.pdf-presenter-view` with this version.
2. Connect a projector or second screen in extended mode. Open `demo/demo.pdf` and press F5. Expected: the main window shows slide 1, its note, the next slide and the timer. A second window shows slide 1 only.
3. Drag the second window to the projector and make it full screen. Expected: the slide fills it, scaled to fit and sharp. No note is visible there.
4. Click into the presenter view. Press forward and back on the clicker. Expected: both windows change together.
5. Click into the audience window and do the same. Expected: the same.
6. Press the black screen button of the clicker twice. Expected: the audience goes black, then shows the slide again.
7. Press L, hold the mouse button on the presenter slide and draw. Expected: a red trail on both screens. Press L again.
8. Press Esc in the presenter window. Expected: both views close.
9. Start again with the play button in the editor title. Click into the audience window and press Esc. Expected: both views close.
10. Write down the date, the operating system, the VS Code version, the clicker and the screen, and whether the folder was local or remote (WSL, SSH). Only then may the README name them as tested.

Check: every "Expected" happened. Otherwise open an issue and do not tag.

### 3. Tag

With `main` green in CI:

```bash
git switch main && git pull
git tag vX.Y.Z
git push origin vX.Y.Z
```

Check: `gh run list --workflow release.yml` lists a run for the tag, and its `build` job is green.

### 4. Approve the deployment

Open the run, choose **Review deployments**, select `marketplace` and **Approve and deploy**.

Check: the `publish` job is green, the Marketplace page shows the new version (this can take some minutes) and the policy shows a last use.

### If publishing with OIDC fails: upload by hand

1. `gh run list --workflow release.yml` shows the run ID.
2. `gh run download <run-id> -n vsix` fetches the VSIX that was built.
3. On the management page upload that file with **Update**.
4. Open an issue. If the run still waits for approval, reject it. The run then shows as failed, which is expected.

Check: the Marketplace page shows the new version, and `code --install-extension mueller-schoebel.pdf-presenter-view` installs it.

## Open VSX

**Decision (2026-12-27):** publishing to [Open VSX](https://open-vsx.org) is not automated. It would need a stored token, and the extension is not tested in any editor that uses Open VSX.

To do it by hand (optional, not tried), following [Publishing Extensions](https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions):

1. Create an Eclipse account with your GitHub username. Check: you can sign in.
2. Sign in to open-vsx.org with GitHub, connect the Eclipse account and accept the Publisher Agreement. Check: your profile shows it as signed.
3. Create an access token there. Do not put it in the repository. Check: it appears in your token list.
4. `npx ovsx create-namespace mueller-schoebel -p <token>`. Check: the command succeeds.
5. `npx ovsx publish <vsix> -p <token>`. Check: the extension appears on open-vsx.org.
