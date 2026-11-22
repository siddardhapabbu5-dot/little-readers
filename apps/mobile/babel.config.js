module.exports = function (api) {
  // Bust Babel cache when API bake target changes (staging vs production).
  api.cache.using(
    () =>
      `${process.env.EXPO_PUBLIC_API_URL ?? ""}|${process.env.EXPO_PUBLIC_ENABLE_DEMO ?? ""}|${process.env.LR_ALLOW_CLEARTEXT ?? ""}`
  );
  return {
    presets: ["babel-preset-expo"],
  };
};
