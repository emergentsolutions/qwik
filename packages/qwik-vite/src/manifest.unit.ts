import path from 'node:path';
import type { Rollup } from 'vite';
import { describe, expect, test, vi } from 'vitest';
import { generateManifestFromBundles } from './manifest';
import type { NormalizedQwikPluginOptions } from './plugins/plugin';

const chunk = (outputChunk: Partial<Rollup.OutputChunk>) =>
  ({
    type: 'chunk',
    code: '',
    dynamicImports: [],
    exports: [],
    facadeModuleId: null,
    fileName: '',
    imports: [],
    moduleIds: [],
    modules: {},
    name: '',
    ...outputChunk,
  }) as unknown as Rollup.OutputChunk;

describe('generateManifestFromBundles', () => {
  test('detects Qwik runtime bundles without a project package.json root', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const outputBundles: Rollup.OutputBundle = {
      'build/q-entry.js': chunk({
        code: 'import "./q-core.js"; import "./q-preloader.js"; export const entry = 1;',
        exports: ['entry'],
        facadeModuleId: '/deno/app/src/main.tsx',
        fileName: 'build/q-entry.js',
        imports: ['build/q-core.js', 'build/q-preloader.js'],
        moduleIds: ['/deno/app/src/main.tsx'],
        modules: { '/deno/app/src/main.tsx': {} as any },
        name: 'entry',
      }),
      'build/q-core.js': chunk({
        code: 'export const _chk = 1; export const _run = 1;',
        exports: ['_chk', '_run'],
        facadeModuleId: '/deno/npm/@qwik.dev/core/dist/core.prod.mjs',
        fileName: 'build/q-core.js',
        moduleIds: [
          '/deno/npm/@qwik.dev/core/dist/core.prod.mjs',
          '/deno/npm/@qwik.dev/core/handlers.mjs',
        ],
        modules: {
          '/deno/npm/@qwik.dev/core/dist/core.prod.mjs': {} as any,
          '/deno/npm/@qwik.dev/core/handlers.mjs': {} as any,
        },
        name: 'qwik-core',
      }),
      'build/q-preloader.js': chunk({
        code: 'export const l = () => {};',
        exports: ['l'],
        facadeModuleId: '/deno/npm/@qwik.dev/core/dist/preloader.mjs',
        fileName: 'build/q-preloader.js',
        moduleIds: ['/deno/npm/@qwik.dev/core/dist/preloader.mjs'],
        modules: { '/deno/npm/@qwik.dev/core/dist/preloader.mjs': {} as any },
        name: 'preloader',
      }),
    };

    try {
      const manifest = generateManifestFromBundles(
        path.posix,
        [],
        [],
        outputBundles,
        {
          buildMode: 'production',
          entryStrategy: { type: 'segment' },
          rootDir: '/deno/app',
          target: 'client',
        } as NormalizedQwikPluginOptions,
        () => {},
        (p) => p
      );

      expect(manifest.core).toBe('build/q-core.js');
      expect(manifest.preloader).toBe('build/q-preloader.js');
      expect(manifest.mapping._chk).toBe('build/q-core.js');
      expect(manifest.mapping._run).toBe('build/q-core.js');
      expect(manifest.bundles['build/q-core.js'].origins).toEqual([
        '../npm/@qwik.dev/core/dist/core.prod.mjs',
        '../npm/@qwik.dev/core/handlers.mjs',
      ]);
      expect(consoleError).not.toHaveBeenCalledWith(
        'Qwik core bundle not found, is Qwik actually used in this project?'
      );
    } finally {
      consoleError.mockRestore();
    }
  });
});
