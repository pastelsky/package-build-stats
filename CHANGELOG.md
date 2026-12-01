# package-build-stats

## 9.6.2

### Patch Changes

- 7a7c28e: Use explicit PostCSS and Browserslist options and disable Less runtime plugins and inline JS in stylesheet loader rules so package-local config files do not interfere with builds.

## 9.6.1

### Patch Changes

- e59ed41: Use async `zlib.gzip` in `buildPackage` and async `oxc-parser` `parse()` in `getExportsTree` to avoid blocking the Node.js event loop.
- ae5e778: Remove unused `dependentModules`, `runtimeModules`, `depth`, and `modulesSort` fields from `DEPENDENCY_STATS_OPTIONS` in `buildPackage`.
- 7db2f62: Short-circuit `PackageNotFoundError` during installation instead of retrying with fallback package managers like `npm`.

## 9.6.0

### Minor Changes

- 7b70dc6: Add a lightweight `package-build-stats/preflight` subpath export (`screenPackageManifest`) backed by `npm-install-checks` and `resolve.exports` to reject spec-guaranteed platform (`os`/`cpu`/`libc`) and `package.json` `"exports"` failures without loading Rspack or bundler dependencies.

## 9.5.10

### Patch Changes

- ed91f7c: Throw `CLIBuildError` instead of `EntryPointError` when an unresolvable package defines executable `bin` scripts.

## 9.5.9

### Patch Changes

- 265b2bd: Preserve assignments to process.env.NODE_ENV while inlining production reads, and transform JSX in JavaScript files when needed without running SWC on every file.

## 9.5.8

### Patch Changes

- b31f3fe: Upgrade Rspack, Rsdoctor's Rspack plugin, and Oxc compiler dependencies.
- f6b25ab: Report Bun platform skips as UnsupportedPackageError without retrying another installer.

## 9.5.7

### Patch Changes

- 098711b: Reduce export compilation batches from 100 to 20 at 75% of a configurable per-worker `memoryLimitBytes` budget (1 GiB by default), retaining larger batches for low-memory analyses and preserving every export measurement.
- 6b9c96c: Limit generated-asset reads and gzip measurements to four concurrent tasks across overlapping analyses to reduce peak buffer memory.

## 9.5.6

### Patch Changes

- a8d086b: Fix export-size analysis for namespace exports and reserved or non-identifier export names. Exclude defaults from star re-exports, preserve explicit exports, and keep generated build filenames separate from public export names. Scan shared and cyclic export graphs without repeatedly expanding their branches.

## 9.5.5

### Patch Changes

- 4623397: Run Linux workspace deletion with idle CPU scheduling as well as idle I/O priority, so cleanup yields to builds and installs.

## 9.5.4

### Patch Changes

- 528202f: Report actual package analysis duration instead of process uptime on success and failure.

## 9.5.3

### Patch Changes

- e20bfa5: Run Linux workspace deletion at idle I/O priority when ionice is available, keeping active builds and installs at their normal priority. Preserve portable cleanup on other hosts.

## 9.5.2

### Patch Changes

- 7ae6688: Stop package-manager fallback on ENOSPC or no-space-left errors. Trying another installer cannot recover exhausted disk space or inodes.
- affbab2: Omit optional dependencies when installing packages with Bun, matching the existing npm, Yarn and pnpm installation policy.

## 9.5.1

### Patch Changes

- bb4a38b: Keep isolated build output under the existing packages workspace tree so host cleanup can reclaim directories abandoned by terminated workers.

  Allow `BUILD_TMP_DIR` to select the scratch root for isolated environments and host cleanup verification.

## 9.5.0

### Minor Changes

- f5d0b50: Add `getPackageEntryPoints` to discover concrete public browser entry points without building bundles, including wildcard expansion, exclusions, and legacy deep imports. Support an `entryPoint` option for package sizes, named exports, and export sizes. Resolve public export maps with browser ESM conditions consistently, and reject missing entry points rather than treating them as optional dependencies.

## 9.4.0

### Minor Changes

- 0a48130: Upgrade Rspack, OXC minification, Rsdoctor, and the CSS/Sass/Less/Svelte loader stack. Rspack's bundled CSS plugins and native binding upgrade together with core. Require Node 22.12 or newer to match the toolchain's supported runtime.

## 9.3.0

### Minor Changes

- 126d498: Allow analysis functions to acquire and release installations through an optional
  provider. Standalone usage still installs locally; provider failures propagate
  instead of silently starting another installation.

## 9.2.3

### Patch Changes

- 3407bd8: Map platform architecture mismatches (`EBADPLATFORM`, `Unsupported platform`) and private Git SSH authentication failures (`Permission denied (publickey)`) to `UnsupportedPackageError` (HTTP 422) instead of generic `InstallError` (HTTP 500).
- a37efea: Add native binary addon asset rules (`.node`, `.exe`, `.dll`, `.so`, `.dylib`, `.wasm`) to Rspack loader configuration. Prevents JavaScript syntax parse errors (`Unexpected character '\u{7f}'` / `Unexpected character '\0'`) when packages ship compiled native binaries.

## 9.2.2

### Patch Changes

- 7864791: Safely parse missing module errors across Rspack, Webpack, Node, esbuild, and Vite error patterns, throwing BuildError for non-missing-module compilation failures instead of UnexpectedBuildError. Include JSX support in SWC loader rules.
- 5c6924e: Map "package / version not found" errors from npm, yarn (classic + berry), pnpm, and bun to `PackageNotFoundError` (HTTP 404) instead of the generic `InstallError`. Previously only npm `E404` was handled; `ETARGET`, yarn `YN0035`, pnpm `ERR_PNPM_NO_MATCHING_VERSION`/`ERR_PNPM_FETCH_404`, and bun "package not found" errors were all misclassified.

## 9.2.1

### Patch Changes

- b80df42: Support packages that emit auxiliary assets such as WebAssembly files.
- 1ac5bff: Support packages that emit asset modules such as JSON, fonts, and images.

## 9.2.0

### Minor Changes

- b26393f: Add AbortSignal support so callers can cancel package installers and stop package analysis between build phases.

## 9.1.1

### Patch Changes

- de899ec: Build packages that publish TypeScript source files.

## 9.1.0

### Minor Changes

- 2fce8b3: Use Oxc with bounded concurrency to minify Rspack JavaScript bundles.

### Patch Changes

- 319c8e0: Always close the Rspack compiler when compilation fails without producing stats.
- 08cdf8b: Resolve package entry points exposed through the `svelte` export condition.

## 9.0.0

### Major Changes

- 7b90e66: Require Node.js 22 or newer and validate compatibility on Node.js 22 and 24.
  Also harden package installation, errors, CLI compatibility, build isolation,
  and server shutdown.

## 8.4.1

### Patch Changes

- 66b540c: Upgrade the TypeScript, Vitest, Rspack, Prettier, and Oxlint toolchain while preserving package module resolution behavior.
- d91376e: Reduce peak build memory by serializing only the Rspack stats used for package and dependency sizes, and skip source serialization for failed compilations.
- c2ed23f: Skip Rspack module and source serialization when dependency sizes are not requested.

## 8.4.0

### Minor Changes

- 8694d28: Use Oxc with bounded concurrency for faster, lower-memory dependency size minification.

## 8.3.0

### Minor Changes

- de28dfb: Improve package export analysis by handling multi-output chunks and surfacing invalid exports clearly.
