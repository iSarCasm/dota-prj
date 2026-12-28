.PHONY: ci ci-go ci-rails integration ci-full ci-security ci-rails-security ci-rubocop ci-semgrep ci-rails-test brakeman gem-audit ci-go-lint ci-go-test

ci: ci-go ci-rails ci-semgrep

ci-go: ci-go-test ci-go-lint

ci-go-lint:
	golangci-lint run ./parser/...

ci-go-test:
	@files=$$(gofmt -l parser) || exit 1; if test -n "$$files"; then echo "Run gofmt -w on:"; echo "$$files"; exit 1; fi
	go vet ./parser/...
	go test -short ./parser/...
	go build ./parser/...

ci-security: ci-rails-security ci-semgrep

ci-semgrep:
	semgrep scan --config p/default --metrics=off --error parser dota-web .github

ci-rails-security:
	$(MAKE) -k brakeman gem-audit

brakeman:
	cd dota-web && bin/brakeman --quiet --no-pager --exit-on-warn --exit-on-error

gem-audit:
	cd dota-web && bin/bundler-audit check --update

ci-rails: ci-rubocop ci-rails-test ci-rails-security

ci-rubocop:
	cd dota-web && RUBOCOP_CACHE_ROOT=tmp/rubocop bin/rubocop

ci-rails-test:
	cd dota-web && RAILS_ENV=test bin/rails db:prepare test

integration:
	go test -count=1 -v -run '^TestReplay' ./parser/...

ci-full: ci integration
