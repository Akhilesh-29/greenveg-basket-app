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
  const updated = original.replace(/jcenter\(\)/g, 'mavenCentral()');
  if (updated !== original) {
    fs.writeFileSync(gradleFile, updated, 'utf8');
    console.log('Patched capacitor-razorpay/android/build.gradle: replaced jcenter() with mavenCentral()');
  }
}
