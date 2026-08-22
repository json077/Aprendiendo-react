const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// 🔥 Agregamos soporte para .glb y .gltf
config.resolver.assetExts.push("glb", "gltf");

module.exports = config;