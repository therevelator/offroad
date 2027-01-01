// app.json + numărul build-ului din GitHub: Google Play cere un versionCode mai mare la fiecare versiune urcată.
// Fără el (compilare locală) rămâne 1.
module.exports = ({ config }) => {
  const build = Number(process.env.EXPO_PUBLIC_BUILD) || 1
  return {
    ...config,
    ios: { ...config.ios, buildNumber: String(build) },
    android: { ...config.android, versionCode: build },
  }
}
