const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

const baseConfig = getDefaultConfig(__dirname);
const config = withNativewind(baseConfig, { inlineRem: 16 });

const NODE_MODULES = `${path.sep}node_modules${path.sep}`;
const KEEP_SHIM = [`${NODE_MODULES}react-native-css${path.sep}`, `${NODE_MODULES}nativewind${path.sep}`];
const cssResolveRequest = config.resolver.resolveRequest;
const parentResolveRequest = baseConfig.resolver?.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const origin = context.originModulePath ?? '';
  const fromLibrary = origin.includes(NODE_MODULES) && !KEEP_SHIM.some((p) => origin.includes(p));
  if (platform !== 'web' && fromLibrary) {
    return (parentResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
  }
  return cssResolveRequest(context, moduleName, platform);
};

module.exports = config;
