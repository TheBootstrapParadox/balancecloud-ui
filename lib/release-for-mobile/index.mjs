/* eslint-disable import/no-extraneous-dependencies */
/* eslint-disable eol-last */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { XMLParser } from 'fast-xml-parser';

const configFile = readFileSync(resolve('./', 'src-cordova/config.xml'));
const xml = configFile.toString();
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@'
});
const config = parser.parse(xml);
const androidVersionCode = config.widget['@android-versionCode'];
const iosBundleVersion = config.widget['@ios-CFBundleVersion'];

console.debug(androidVersionCode, iosBundleVersion);
