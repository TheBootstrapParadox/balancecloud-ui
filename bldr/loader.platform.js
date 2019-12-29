const loaderUtils = require('loader-utils');
const fs = require('fs');
const path = require('path');

function fileExists(file) {
  let exists = false;
  ["",".vue",".js","/index.js"].forEach((ext) => {
    if (fs.existsSync(`${file}${ext}`)) {
      exists = true
    }
  })
  return exists
}

function validatedImport(line, options) {
  let platformPath = options.aliasResolutions["@platform"]
  let sharedPath = options.aliasResolutions["@shared"]
  let platform = options.platform
  let parts = line.match(/["'](@platform.*)["']/)

  if (parts != null) {
    let platformFile = parts[1].replace("@platform", platformPath)
    if (!fileExists(platformFile)) {
      let sharedFile = parts[1].replace("@platform", sharedPath)
      if (!fileExists(sharedFile)) {
        let partFile = parts[1].replace('@platform','')
        throw new Error(`Could not find @platform${partFile} (${platform}) or @shared${partFile}`)
      }
      line = line.replace(/@platform/, "@shared");
    }
  }

  return line;
}

module.exports = function (source) {
  const options = loaderUtils.getOptions(this);
  let lines = source.split("\n");

  for (let idx in lines) {
    if (lines[idx].indexOf('import') === 0) {
      lines[idx] = validatedImport(lines[idx], options)
    }
  }

  return lines.join("\n");
}
