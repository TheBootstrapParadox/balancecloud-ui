/* eslint-disable import/no-extraneous-dependencies */
/* eslint-disable eol-last */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { XMLParser } from 'fast-xml-parser';
import { cwd } from 'process';
import { exec } from 'node:child_process';

const configFile = readFileSync(resolve('./', 'src-cordova/config.xml'));
const xml = configFile.toString();
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@'
});
const config = parser.parse(xml);
const androidVersionCode = config.widget['@android-versionCode'];
const iosBundleVersion = config.widget['@ios-CFBundleVersion'];

console.debug(androidVersionCode, iosBundleVersion, cwd());

exec('quasar build -m android', (error, stdout, stderr) => {
  if (error) {
    console.error(`exec error: ${error}`);
    return;
  }
  console.log(`stdout: ${stdout}`);
  console.error(`stderr: ${stderr}`);
});

exec('quasar build -m ios', (error, stdout, stderr) => {
  if (error) {
    console.error(`exec error: ${error}`);
    return;
  }

  console.log(`stdout: ${stdout}`);
  console.error(`stderr: ${stderr}`);
  exec(`open ${cwd()}/src-cordova/platforms/ios/BalanceCloud.xcworkspace`);
});
