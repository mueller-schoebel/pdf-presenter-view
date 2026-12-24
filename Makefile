.PHONY: setup test e2e package ci

setup:
	npm ci

test:
	npm test

# Real VS Code windows; uses xvfb-run on Linux without a display.
e2e:
	npm run e2e

package:
	npm run package

ci: setup test e2e package
