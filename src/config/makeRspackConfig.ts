import autoprefixer from 'autoprefixer'

import escapeRegex from 'escape-string-regexp'
import type { Entry, Configuration } from '@rspack/core'
import rspack from '@rspack/core'
import { createRequire } from 'node:module'
import path from 'node:path'

import OxcJsMinimizerRspackPlugin from './OxcJsMinimizerRspackPlugin.js'
import {
  browserImportConditions,
  packageMainFields,
  packageExtensions,
} from './packageResolution.js'

const require = createRequire(import.meta.url)

import type { Externals } from '../common.types.js'

const DEFAULT_BROWSERSLIST = [
  'last 5 Chrome versions',
  'last 5 Firefox versions',
  'last 2 Safari versions',
]

type LessPluginManager = {
  Loader: {
    loadPlugin: () => Promise<never>
    loadPluginSync: () => never
    evalPlugin: () => never
    tryAppendExtension: () => string
  }
}

const disableLessPluginsPlugin = {
  install(_less: unknown, pluginManager: LessPluginManager) {
    const unsupportedPluginError = () =>
      new Error('@plugin directives are not supported')
    pluginManager.Loader = {
      loadPlugin: () => Promise.reject(unsupportedPluginError()),
      loadPluginSync: () => {
        throw unsupportedPluginError()
      },
      evalPlugin: () => {
        throw unsupportedPluginError()
      },
      tryAppendExtension: () => '',
    }
  },
}

type MakeRspackConfigOptions = {
  packageName: string
  externals: Externals
  debug?: boolean
  minify?: boolean
  entry: Entry
  dependencyPath?: string
  outputPath: string
}

export default function makeRspackConfig({
  packageName: _packageName,
  entry,
  dependencyPath,
  externals,
  debug: _debug,
  minify = true,
  outputPath,
}: MakeRspackConfigOptions): Configuration {
  const externalsRegex = makeExternalsRegex(externals.externalPackages)
  const isExternalRequest = (request: string) => {
    const isPeerDep = externals.externalPackages.length
      ? externalsRegex.test(request)
      : false
    const isBuiltIn = externals.externalBuiltIns.includes(request)
    return isPeerDep || isBuiltIn
  }
  const productionGlobals = {
    vars: { 'process.env.NODE_ENV': JSON.stringify('production') },
  }
  const hasReactPeerDependency = externals.externalPackages.includes('react')

  const configuration: Configuration = {
    entry: entry,
    mode: 'production',
    devtool: _debug ? 'source-map' : false,
    optimization: {
      // DefinePlugin also replaces assignment targets, producing invalid JS.
      // Let SWC inline production reads while preserving writes instead.
      nodeEnv: false,
      // Use 'multiple' to create a separate runtime chunk per entry point
      // 'single' or { name: 'runtime' } shares one runtime across all entries,
      // which breaks tree-shaking when building many exports simultaneously
      runtimeChunk: 'multiple',
      realContentHash: false,
      minimize: minify,
      minimizer: [
        new OxcJsMinimizerRspackPlugin(),
        new rspack.LightningCssMinimizerRspackPlugin(),
      ],
      // Enable tree-shaking optimizations
      usedExports: true, // Mark unused exports for removal
      sideEffects: true, // Respect package.json sideEffects field
      splitChunks: {
        cacheGroups: {
          styles: {
            name: 'main',
            test: /\.css$/,
            chunks: 'all',
          },
        },
      },
    },
    stats: {
      source: true,
      modules: true,
      nestedModules: true,
      reasons: true,
      depth: true,
      chunkModules: true,
    },
    resolve: {
      modules: dependencyPath
        ? [path.join(dependencyPath, 'node_modules'), 'node_modules']
        : ['node_modules'],
      conditionNames: ['svelte', '...'],
      byDependency: {
        esm: { conditionNames: browserImportConditions },
      },
      extensions: packageExtensions,
      mainFields: packageMainFields,
    },
    resolveLoader: {
      alias: {
        'svelte-loader': require.resolve('svelte-loader'),
      },
    },
    module: {
      rules: [
        {
          test: /\.[cm]?js$/,
          use: {
            loader: 'builtin:swc-loader',
            // React packages can use JSX in .js files. Other packages only
            // need SWC when they reference the production environment value.
            ...(hasReactPeerDependency
              ? {}
              : { codeFilter: 'process.env.NODE_ENV' }),
            options: {
              jsc: {
                parser: {
                  syntax: 'ecmascript',
                  jsx: hasReactPeerDependency,
                  allowReturnOutsideFunction: true,
                },
                target: 'esnext',
                transform: {
                  optimizer: { globals: productionGlobals },
                  ...(hasReactPeerDependency
                    ? { react: { runtime: 'automatic' as const } }
                    : {}),
                },
              },
            },
          },
        },
        {
          test: /\.(jsx|[cm]?ts|tsx)$/,
          loader: 'builtin:swc-loader',
          options: {
            detectSyntax: 'auto',
            jsc: {
              transform: { optimizer: { globals: productionGlobals } },
            },
          },
          type: 'javascript/auto',
        },
        {
          type: 'javascript/auto',
          test: /\.mjs$/,
          use: [],
        },
        {
          test: /\.css$/,
          type: 'javascript/auto',
          use: [
            rspack.CssExtractRspackPlugin.loader,
            require.resolve('css-loader'),
          ],
        },
        {
          test: /\.(html|svelte)$/,
          use: {
            loader: require.resolve('svelte-loader'),
            options: {
              emitCss: true,
            },
          },
        },
        // {
        //   test: /\.vue$/,
        //   loader: require.resolve('vue-loader'),
        // },
        {
          test: /\.(scss|sass)$/,
          type: 'javascript/auto',
          use: [
            rspack.CssExtractRspackPlugin.loader,
            require.resolve('css-loader'),
            {
              loader: require.resolve('postcss-loader'),
              options: {
                postcssOptions: {
                  config: false,
                  plugins: [
                    autoprefixer({
                      overrideBrowserslist: DEFAULT_BROWSERSLIST,
                    }),
                  ],
                },
              },
            },
            require.resolve('sass-loader'),
          ],
        },
        {
          test: /\.(node|exe|dll|so|dylib)$/,
          type: 'asset/resource',
        },
        {
          test: /\.wasm$/,
          type: 'asset/resource',
        },
        {
          test: /\.less$/,
          type: 'javascript/auto',
          use: [
            rspack.CssExtractRspackPlugin.loader,
            require.resolve('css-loader'),
            {
              loader: require.resolve('postcss-loader'),
              options: {
                postcssOptions: {
                  config: false,
                  plugins: [
                    autoprefixer({
                      overrideBrowserslist: DEFAULT_BROWSERSLIST,
                    }),
                  ],
                },
              },
            },
            {
              loader: require.resolve('less-loader'),
              options: {
                lessOptions: {
                  javascriptEnabled: false,
                  disablePluginRule: true,
                  plugins: [disableLessPluginsPlugin],
                },
              },
            },
          ],
        },
      ],
    },
    plugins: [
      new rspack.CssExtractRspackPlugin({
        filename: '[name].bundle.css',
      }),
    ],

    node: {
      global: false,
    },
    output: {
      filename: '[name].bundle.js',
      assetModuleFilename: '[name].bundle.[ext]',
      webassemblyModuleFilename: '[name].bundle.wasm',
      path: outputPath,
    },
    externals: ({ request }, callback) =>
      isExternalRequest(request || '')
        ? callback(undefined, 'commonjs ' + request)
        : callback(undefined),
  }

  return configuration
}

function makeExternalsRegex(externals: string[]) {
  let externalsRegex = externals
    .map(dep => `^${escapeRegex(dep)}$|^${escapeRegex(dep)}\\/`)
    .join('|')

  externalsRegex = `(${externalsRegex})`

  return new RegExp(externalsRegex)
}
