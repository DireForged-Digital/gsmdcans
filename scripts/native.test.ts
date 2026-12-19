import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '..');
const script = path.join(projectRoot, 'scripts/native.sh');

// Stands in for `expo`: reads the real config, logs every other command instead of running it.
const fakeExpo = `#!/bin/sh
if [ "$1" = config ]; then
  shift
  exec "$REAL_EXPO" config "$PROJECT_ROOT" "$@"
fi
echo "$*" >> "$EXPO_LOG"
`;

let workDir: string;
let log: string;

beforeEach(() => {
  // A temp working folder, so the script never touches the real android/ or ios/.
  workDir = mkdtempSync(path.join(tmpdir(), 'native-sh-'));
  mkdirSync(path.join(workDir, 'android'));
  const bin = path.join(workDir, 'bin');
  mkdirSync(bin);
  writeFileSync(path.join(bin, 'expo'), fakeExpo);
  chmodSync(path.join(bin, 'expo'), 0o755);
  log = path.join(workDir, 'expo.log');
  writeFileSync(log, '');
});

afterEach(() => {
  rmSync(workDir, { recursive: true, force: true });
});

function runAndroid(appVariant: string | undefined) {
  // Expo types process.env loosely, so check the value before using it.
  const parentPath: unknown = process.env.PATH;
  const env = {
    ...process.env,
    PATH: [path.join(workDir, 'bin'), typeof parentPath === 'string' ? parentPath : ''].join(':'),
    APP_VARIANT: appVariant,
    REAL_EXPO: path.join(projectRoot, 'node_modules/.bin/expo'),
    PROJECT_ROOT: projectRoot,
    EXPO_LOG: log,
  };
  if (appVariant === undefined) delete env.APP_VARIANT;
  return spawnSync('/bin/sh', [script, 'android'], { cwd: workDir, encoding: 'utf8', env });
}

describe('native.sh', () => {
  it.each(['staging', ''])('stops before prebuild when APP_VARIANT is "%s"', (appVariant) => {
    const result = runAndroid(appVariant);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/use one of: development, production\./i);
    expect(readFileSync(log, 'utf8')).not.toContain('prebuild');
  });

  it.each(['development', undefined])('prebuilds and runs when APP_VARIANT is %s', (appVariant) => {
    const result = runAndroid(appVariant);

    expect(result.status).toBe(0);
    expect(readFileSync(log, 'utf8')).toBe('prebuild --clean --platform android\nrun:android\n');
  });
});
