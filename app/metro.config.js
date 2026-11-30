// Metro is the bundler of React Native (the equivalent of Vite in a Laravel project).
// NativeWind plugs into it to compile src/global.css with Tailwind.
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './src/global.css' });
