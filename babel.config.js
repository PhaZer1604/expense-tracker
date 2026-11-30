const path = require('path');

const SRC = path.join(__dirname, 'src') + path.sep;

module.exports = function (api) {
  api.cache(true);

  // Path aliases (`@/*` -> `src/*`) come from tsconfig.json, which Expo's Metro
  // resolves natively. babel-preset-expo already includes the worklets plugin.
  return {
    presets: ['babel-preset-expo'],
    overrides: [
      {
        // NativeWind's import rewrite (react-native -> react-native-css shim) is
        // only applied to our own source. Applied to libraries it replaced their
        // React Native import with a shim missing newer APIs (see metro.config.js).
        test: (filename) => typeof filename === 'string' && filename.startsWith(SRC),
        presets: ['nativewind/babel'],
      },
    ],
  };
};
