.PHONY: setup test e2e package ci

setup:
	npm ci

test:
	npm test

# Real VS Code windows; on Linux on a virtual display (xvfb) unless E2E_SHOW=1.
# Needs the VSIX file: one run installs it.
e2e: package
	npm run e2e

package:
	npm run package

ci: setup test package e2e
