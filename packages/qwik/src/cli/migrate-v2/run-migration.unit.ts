import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { replaceIdentifierInFiles, replaceImportInFiles } from './rename-import';
import { replacePackage } from './replace-package';

describe('migrate-v2 utilities', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = mkdtempSync(join(tmpdir(), 'qwik-migrate-v2-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('renames router mock imports and serverData.qwikcity identifiers', async () => {
    writeFileSync(
      'entry.tsx',
      [
        "import { QwikCityMockProvider, QwikCityMockProps, qwikCity } from '@builder.io/qwik-city';",
        '',
        'export type MockProps = QwikCityMockProps;',
        'export const Provider = QwikCityMockProvider;',
        'export const plugin = qwikCity();',
        'export const opts = { serverData: { qwikcity: { url: "/" } } };',
        'export const city = opts.serverData.qwikcity;',
        '',
      ].join('\n')
    );

    await replaceImportInFiles(
      [
        ['QwikCityMockProvider', 'QwikRouterMockProvider'],
        ['QwikCityMockProps', 'QwikRouterMockProps'],
        ['qwikCity', 'qwikRouter'],
      ],
      '@builder.io/qwik-city'
    );
    await replaceIdentifierInFiles([['qwikcity', 'qwikrouter']]);

    const contents = readFileSync('entry.tsx', 'utf-8');
    expect(contents).toContain('QwikRouterMockProvider');
    expect(contents).toContain('QwikRouterMockProps');
    expect(contents).toContain('qwikRouter');
    expect(contents).toContain('serverData: { qwikrouter:');
    expect(contents).toContain('opts.serverData.qwikrouter');
    expect(contents).not.toContain('QwikCityMockProvider');
    expect(contents).not.toContain('QwikCityMockProps');
    expect(contents).not.toContain('qwikCity');
    expect(contents).not.toContain('qwikcity');
  });

  it('renames @qwikdev/astro in package metadata and source mentions', async () => {
    writeFileSync(
      'package.json',
      JSON.stringify(
        {
          dependencies: {
            '@qwikdev/astro': '1.2.3',
          },
        },
        null,
        2
      )
    );
    writeFileSync('astro.config.ts', "import { qwik } from '@qwikdev/astro';\n");
    writeFileSync('pnpm-lock.yaml', '@qwikdev/astro should remain lockfile text\n');

    await replacePackage('@qwikdev/astro', '@qwik.dev/astro');

    const packageJson = JSON.parse(readFileSync('package.json', 'utf-8'));
    expect(packageJson.dependencies).toEqual({
      '@qwik.dev/astro': '1.2.3',
    });
    expect(readFileSync('astro.config.ts', 'utf-8')).toContain('@qwik.dev/astro');
    expect(readFileSync('pnpm-lock.yaml', 'utf-8')).toContain('@qwikdev/astro');
  });
});
