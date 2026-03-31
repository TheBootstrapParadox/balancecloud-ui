function getVendorChunkName(id) {
  if (!id.includes('node_modules')) return 'balance';

  const packagePath = id.split('node_modules/')[1];
  const segments = packagePath.split('/');
  const packageName = segments[0].startsWith('@')
    ? `${segments[0]}/${segments[1]}`
    : segments[0];

  if (['vue', 'vue-router', 'vuex'].includes(packageName)) {
    return 'vendor-vue';
  }

  if (packageName === 'quasar' || packageName.startsWith('@quasar/')) {
    return 'vendor-quasar';
  }

  if (packageName === 'markdown-it') {
    return 'vendor-markdown';
  }

  if (packageName === 'luxon') {
    return 'vendor-luxon';
  }

  if (packageName === 'dexie') {
    return 'vendor-dexie';
  }

  return 'vendor-misc';
}

module.exports = {
  getVendorChunkName
};
