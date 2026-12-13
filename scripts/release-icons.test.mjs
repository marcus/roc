import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  STYLES,
  bumpVersion,
  defaultMetadata,
  parseArgs,
  releasePlan,
  readNpmToken,
  withNpmAuth,
  validateIconSet,
  validateInventory,
} from './release-icons.mjs';

test('release defaults include publish-adjacent deploy and push', () => {
  assert.deepEqual(parseArgs([]), {
    bump: 'patch',
    check: false,
    dryRun: false,
    deploy: true,
    push: true,
    help: false,
  });
});

test('release options are parsed explicitly', () => {
  const options = parseArgs(['--check', '--bump', 'minor', '--category', 'Nature', '--no-deploy', '--no-push']);
  assert.equal(options.check, true);
  assert.equal(options.bump, 'minor');
  assert.equal(options.category, 'Nature');
  assert.equal(options.deploy, false);
  assert.equal(options.push, false);
  assert.throws(() => parseArgs(['--wat']), /Unknown option/);
});

test('versions bump from a three-part stable version', () => {
  assert.equal(bumpVersion('0.2.0', 'patch'), '0.2.1');
  assert.equal(bumpVersion('0.2.9', 'minor'), '0.3.0');
  assert.equal(bumpVersion('2.9.9', 'major'), '3.0.0');
});

test('metadata has useful filename-derived defaults', () => {
  assert.deepEqual(defaultMetadata('hummingbird-logo'), {
    label: 'Hummingbird Logo',
    description: 'Hummingbird Logo icon',
    category: 'Brand',
    tags: ['hummingbird', 'logo', 'brand', 'icon', 'symbol'],
  });
});

test('ROC_NPM_TOKEN takes priority over the generic environment token', () => {
  assert.equal(readNpmToken({ env: { ROC_NPM_TOKEN: 'roc-env', NPM_TOKEN: 'npm-env' }, homeDir: '/missing' }), 'roc-env');
});

test('secret files prefer ROC_NPM_TOKEN and fall back to NPM_TOKEN', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'roc-token-test-'));
  try {
    fs.writeFileSync(path.join(home, '.secrets'), 'NPM_TOKEN="npm-file"\nexport ROC_NPM_TOKEN=roc-file\n');
    assert.equal(readNpmToken({ env: {}, homeDir: home }), 'roc-file');
    fs.writeFileSync(path.join(home, '.secrets'), 'NPM_TOKEN="npm-file"\n');
    assert.equal(readNpmToken({ env: {}, homeDir: home }), 'npm-file');
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('npm auth overrides the userconfig npm run exports, in both spellings', () => {
  withNpmAuth('token-value', (env) => {
    assert.equal(env.NPM_CONFIG_USERCONFIG, env.npm_config_userconfig);
    assert.equal(fs.readFileSync(env.npm_config_userconfig, 'utf8'), '//registry.npmjs.org/:_authToken=token-value\n');
    const merged = { ...{ npm_config_userconfig: '/home/.npmrc' }, ...env };
    assert.equal(merged.npm_config_userconfig, env.NPM_CONFIG_USERCONFIG);
  });
});

test('inventory validation catches style and metadata drift without enforcing legacy geometry', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'roc-inventory-test-'));
  try {
    for (const style of STYLES) {
      fs.mkdirSync(path.join(root, style), { recursive: true });
      fs.writeFileSync(path.join(root, style, 'old-icon.svg'), '<svg/>');
    }
    const ontology = {
      categories: ['Objects'],
      icons: {
        'old-icon': { label: 'Old Icon', description: 'Legacy source', category: 'Objects', tags: [] },
      },
    };
    assert.deepEqual(validateInventory(ontology, root), []);
    fs.unlinkSync(path.join(root, 'solid', 'old-icon.svg'));
    assert.match(validateInventory(ontology, root).join('\n'), /solid\/old-icon\.svg is missing/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a complete four-style icon passes source validation', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'roc-release-test-'));
  const svgs = {
    outline: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M3 12h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    solid: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M3 11h18v2H3Z" fill="currentColor"/></svg>',
    duotone: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M3 10h18v4H3Z" fill="var(--color-duotone-fill)"/><path d="M3 12h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    sharp: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M3 12h18" stroke="currentColor" stroke-width="1.5"/></svg>',
  };
  try {
    for (const style of STYLES) {
      fs.mkdirSync(path.join(root, style), { recursive: true });
      fs.writeFileSync(path.join(root, style, 'test-icon.svg'), svgs[style]);
    }
    assert.deepEqual(validateIconSet(['test-icon'], root), []);
    fs.unlinkSync(path.join(root, 'sharp', 'test-icon.svg'));
    assert.match(validateIconSet(['test-icon'], root).join('\n'), /missing style variant/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a resume after registry propagation previews the tagged version without another publish', () => {
  const resume = { current: '0.2.10', target: '0.2.11', changed: false, unpublished: false, deploy: true, push: true };
  assert.deepEqual(releasePlan(resume), {
    version: '0.2.10', actions: ['validate', 'build', 'package-check', 'deploy preview', 'push'],
  });
  assert.deepEqual(releasePlan({ ...resume, unpublished: true, deploy: false, push: false }), {
    version: '0.2.10', actions: ['validate', 'build', 'package-check', 'publish'],
  });
  assert.deepEqual(releasePlan({ ...resume, changed: true }), {
    version: '0.2.11', actions: ['validate', 'build', 'package-check', 'commit', 'tag', 'publish', 'deploy preview', 'push'],
  });
});
