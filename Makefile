.PHONY: setup test package ci

setup:
	npm ci

test:
	npm test

package:
	npm run package

ci: setup test package
