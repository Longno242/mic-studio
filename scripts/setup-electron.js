const { downloadArtifact } = require('@electron/get');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const electronDir = path.join(rootDir, 'node_modules', 'electron');

async function main() {
  const version = require(path.join(electronDir, 'package.json')).version;
  const distPath = path.join(electronDir, 'dist');
  const electronExe = path.join(distPath, 'electron.exe');

  if (fs.existsSync(electronExe)) {
    console.log('Electron already installed');
    return;
  }

  console.log('Downloading Electron', version);
  const zip = await downloadArtifact({
    version,
    artifactName: 'electron',
    platform: process.platform,
    arch: process.arch,
    checksums: require(path.join(electronDir, 'checksums.json')),
  });

  console.log('Extracting Electron...');
  if (fs.existsSync(distPath)) {
    fs.rmSync(distPath, { recursive: true, force: true });
  }
  fs.mkdirSync(distPath, { recursive: true });

  if (process.platform === 'win32') {
    execSync(
      `powershell -NoProfile -Command "Expand-Archive -Path '${zip.replace(/'/g, "''")}' -DestinationPath '${distPath.replace(/'/g, "''")}' -Force"`,
      { stdio: 'inherit' },
    );
  } else {
    const extract = require('extract-zip');
    await extract(zip, { dir: distPath });
  }

  const platformPath = process.platform === 'win32' ? 'electron.exe' : 'electron';
  fs.writeFileSync(path.join(electronDir, 'path.txt'), platformPath);
  fs.writeFileSync(path.join(distPath, 'version'), 'v' + version);
  console.log('Electron ready');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
