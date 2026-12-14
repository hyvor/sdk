## PHP (`php/`)

`php/` is a monorepo of Composer packages, one per publishable unit: `packages/core`
(`hyvor/sdk-core`, shared infra, not installed directly by consumers), and one per product:
`packages/talk` (`hyvor/sdk-talk`), `packages/post` (`hyvor/sdk-post`), `packages/relay`
(`hyvor/sdk-relay`), and `packages/blogs` (`hyvor/sdk-blogs`). The root `php/composer.json` is a
dev-only aggregator that installs all of them from disk (via Composer path repositories) so the
whole suite can be built and tested in one command:

```bash
cd php

# first, run the container
docker compose up -d --build

# run tests (across all packages)
docker compose run --rm php ./vendor/bin/phpunit

# run phpstan (across all packages)
docker compose run --rm php ./vendor/bin/phpstan
```

To verify a single product package installs and tests standalone (with no dependency on the
other product package or the aggregator):

```bash
docker compose exec php sh -c "cd packages/talk && composer install && vendor/bin/phpunit"
docker compose exec php sh -c "cd packages/post && composer install && vendor/bin/phpunit"
docker compose exec php sh -c "cd packages/relay && composer install && vendor/bin/phpunit"
docker compose exec php sh -c "cd packages/blogs && composer install && vendor/bin/phpunit"
```

## JavaScript/TypeScript (`js/`)

`js/` is an npm workspaces monorepo, one package per publishable unit: `packages/core`
(`@hyvor/sdk-core`, shared infra, not installed directly by consumers), and one per product:
`packages/talk` (`@hyvor/sdk-talk`), `packages/post` (`@hyvor/sdk-post`), `packages/relay`
(`@hyvor/sdk-relay`), and `packages/blogs` (`@hyvor/sdk-blogs`). The root `js/package.json` is a
dev-only aggregator (`"private": true`, no version) that links all of them from disk (via npm
workspaces) so the whole suite can be built and tested in one command:

```bash
cd js

# first, run the container
docker compose up -d --build

# build (typecheck + emit) every package
docker compose exec node npm run build

# run tests (across all packages)
docker compose exec node npm run test

# typecheck src and tests, no emit
docker compose exec node npm run typecheck
```

To verify a single product package installs and tests standalone (with no dependency on the
other product package or the aggregator):

```bash
docker compose exec node sh -c "cd packages/talk && npm install && npm test"
docker compose exec node sh -c "cd packages/post && npm install && npm test"
docker compose exec node sh -c "cd packages/relay && npm install && npm test"
docker compose exec node sh -c "cd packages/blogs && npm install && npm test"
```

## Go (`go/`)

`go/` is a single Go module (`github.com/hyvor/sdk-go`), one package per product: `core`
(shared options, transport, auth and errors - hand-written), `core/coretest` (a fake HTTP client
for tests - hand-written), and `talk`, `post`, `relay`, `blogs` (generated, except their
`helpers_test.go` and `{resource}_test.go`). Being one module, there's no aggregator or per-package
install step:

```bash
cd go

# first, run the container
docker compose up -d --build

# run tests (across all packages)
docker compose exec go go test ./...

# vet / check formatting
docker compose exec go go vet ./...
docker compose exec go gofmt -l .
```

Or, with Go >= 1.24 installed locally, just `go test ./...` from `go/`.

The module is declared as `github.com/hyvor/sdk-go` even though it lives in `go/` here: the
`Go SDK Publish` workflow syncs `go/` to the standalone, read-only
[hyvor/sdk-go](https://github.com/hyvor/sdk-go) repo (one repo for every product, since they're one
module) and creates a `vX.Y.Z` release there, which the Go module proxy picks up - there's no
registry to upload to. See [Releasing](#releasing).

A published Go version is immutable: once the module proxy has fetched a tag, deleting or moving it
changes nothing for consumers, so the workflow refuses to republish an existing version. Fix a bad
release with a new version (plus a `retract` directive in `go.mod`). A major version >= 2 would
need the module path changed to `github.com/hyvor/sdk-go/v2` (the workflow refuses it until then).

## Generator (`generator/`)

The PHP, JS and Go SDKs' product packages (everything under `Dto/`, `Org/`, `{Resource}/`, plus
the resource/product client classes; for Go, every file in `go/{product}/` starting with
`// Code generated`) are generated from `openapi/*.json` by `generator/`, not hand-written - see
`generator.md`/`tmp/generator.md` for how it was built. Hand-written code (`php/packages/core`,
`js/packages/core`, `go/core`, and the product client's own doc comment/constructor shape) is never
touched by the generator.

The generator also writes each product's endpoint tests -
`php/packages/{product}/tests/{Product}/EndpointsTest.php`,
`js/packages/{product}/tests/Endpoints.test.ts` and `go/{product}/endpoints_test.go` - which call
every endpoint against a mock response. The rest of the tests are hand-written: the shared core
checklist in `packages/core/tests` (`go/core` for Go), and per product, the same five checks (where the resource ID goes,
resource headers, org endpoints, resource API key override, decoding a nested response).

```bash
cd generator
npm install

# usage: tsx generate.ts <php|ts|go|all> [product,product,...] [--tmp]

npm run generate:php            # regenerate every PHP product, in place (../php/packages/*/src)
npm run generate:php -- talk    # ...just Talk
npm run generate:php -- --tmp   # preview instead, under tmp/php/{Talk,Post,Relay,Blogs}

npm run generate:ts             # same, for TS (../js/packages/*/src, or tmp/js/{Talk,Post,Relay,Blogs} with --tmp)

npm run generate:go             # same, for Go (../go/{product}, or tmp/go/{product} with --tmp)

npm run generate:all            # every language, every product, in place
```

Output only ever goes to one of two places - there's no arbitrary output path: straight into the
real package's `src/` (default; `go/{product}/` for Go), or `generator/tmp/{php,js,go}` (with `--tmp`, to review before
touching a real package). Regenerating a package's `src/` overwrites it entirely (the generator
`rm -rf`s the product's output directory first; for Go it removes only the files carrying the
`Code generated` marker, then runs `gofmt` on the output, so `gofmt` must be on `PATH`) - re-run it and commit the diff rather than
hand-editing generated files.

## Releasing

1. Run the `Prepare Release` workflow with the new version (ex: `0.2.0`). It opens a PR that bumps every version.
2. Merge the PR. This runs `release.yml`, which publishes PHP, JS and Go and tags this repo.

Each `@hyvor/sdk-*` npm package needs `release.yml` added as a trusted publisher.
