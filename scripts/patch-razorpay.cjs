const fs = require('fs');
const path = require('path');

const gradleFile = path.join(
  __dirname,
  '..',
  'node_modules',
  'capacitor-razorpay',
  'android',
  'build.gradle'
);

if (fs.existsSync(gradleFile)) {
  const original = fs.readFileSync(gradleFile, 'utf8');
  const updated = original
    .replace(/jcenter\(\)/g, 'mavenCentral()')
    .replace(/proguard-android\.txt/g, 'proguard-android-optimize.txt');
  if (updated !== original) {
    fs.writeFileSync(gradleFile, updated, 'utf8');
    console.log('Patched capacitor-razorpay/android/build.gradle for Gradle 9 / AGP 9');
  }
}
