import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import rspack from '@rspack/core'
import { describe, expect, test } from 'vitest'

import makeRspackConfig from '../../src/config/makeRspackConfig.js'

async function compileFixture(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pbs-rspack-config-'))
  const marker = path.join(dir, 'marker.txt')
  try {
    for (const [rel, content] of Object.entries(files)) {
      const full = path.join(dir, rel)
      fs.mkdirSync(path.dirname(full), { recursive: true })
      fs.writeFileSync(full, content.replaceAll('__MARKER__', marker))
    }

    const config = makeRspackConfig({
      packageName: 'fixture',
      entry: { main: path.join(dir, 'index.js') },
      externals: {
        externalPackages: [],
        externalBuiltIns: [],
      },
      outputPath: path.join(dir, 'dist'),
    })

    const result = await new Promise<{
      err: Error | null | undefined
      hasErrors: boolean
    }>(resolve => {
      const compiler = rspack(config)
      compiler.run((err, stats) => {
        compiler.close(() => {
          resolve({ err, hasErrors: Boolean(stats?.hasErrors()) })
        })
      })
    })

    return {
      ...result,
      markerCreated: fs.existsSync(marker),
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

describe('makeRspackConfig', () => {
  test('uses the bundle filename convention for emitted assets', () => {
    const config = makeRspackConfig({
      packageName: 'fixture',
      entry: '/tmp/index.js',
      externals: {
        externalPackages: [],
        externalBuiltIns: [],
      },
      outputPath: '/tmp/output',
    })

    expect(config.output?.assetModuleFilename).toBe('[name].bundle.[ext]')
    expect(config.output?.webassemblyModuleFilename).toBe('[name].bundle.wasm')
  })

  test('ignores package-local postcss and browserslist config files for scss', async () => {
    const result = await compileFixture({
      'index.js': 'import "./style.scss";',
      'style.scss': '$color: red; .box { color: $color; display: flex; }',
      'postcss.config.js':
        'require("node:fs").writeFileSync("__MARKER__", "loaded"); module.exports = {};',
      'package.json': JSON.stringify({
        name: 'fixture',
        browserslist: ['extends browserslist-config-fixture'],
      }),
      'node_modules/browserslist-config-fixture/index.js':
        'require("node:fs").writeFileSync("__MARKER__", "loaded"); module.exports = ["defaults"];',
    })

    expect(result.err).toBeFalsy()
    expect(result.hasErrors).toBe(false)
    expect(result.markerCreated).toBe(false)
  })

  test('ignores package-local postcss config for less and compiles standard less', async () => {
    const result = await compileFixture({
      'index.js': 'import "./style.less";',
      'style.less': '@color: blue; .box { color: @color; display: flex; }',
      'postcss.config.js':
        'require("node:fs").writeFileSync("__MARKER__", "loaded"); module.exports = {};',
    })

    expect(result.err).toBeFalsy()
    expect(result.hasErrors).toBe(false)
    expect(result.markerCreated).toBe(false)
  })

  test('rejects inline javascript and @plugin directives in root and imported less files', async () => {
    const inlineJs = await compileFixture({
      'index.js': 'import "./style.less";',
      'style.less':
        '@x: `globalThis.process.getBuiltinModule("fs").writeFileSync("__MARKER__", "ran")`; .box { width: @x; }',
    })
    expect(inlineJs.markerCreated).toBe(false)

    const rootPlugin = await compileFixture({
      'index.js': 'import "./style.less";',
      'style.less': '@plugin "./custom.js"; .box { color: red; }',
      'custom.js':
        'require("node:fs").writeFileSync("__MARKER__", "ran"); module.exports = {};',
    })
    expect(rootPlugin.markerCreated).toBe(false)
    expect(rootPlugin.hasErrors).toBe(true)

    const importedPlugin = await compileFixture({
      'index.js': 'import "./style.less";',
      'style.less': '@import "./nested.less";',
      'nested.less': '@plugin "./custom.js"; .box { color: red; }',
      'custom.js':
        'require("node:fs").writeFileSync("__MARKER__", "ran"); module.exports = {};',
    })
    expect(importedPlugin.markerCreated).toBe(false)
    expect(importedPlugin.hasErrors).toBe(true)
  })
})
