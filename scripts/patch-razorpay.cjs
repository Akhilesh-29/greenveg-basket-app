const fs = require('fs');
const path = require('path');

const rzpRoot = path.join(__dirname, '..', 'node_modules', 'capacitor-razorpay', 'android');
const gradleFile = path.join(rzpRoot, 'build.gradle');
const javaFile = path.join(
  rzpRoot,
  'src',
  'main',
  'java',
  'com',
  'ionicframework',
  'capacitor',
  'Checkout.java'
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

if (fs.existsSync(javaFile)) {
  const original = fs.readFileSync(javaFile, 'utf8');
  const updated = original
    .replace(
      'import com.getcapacitor.NativePlugin;',
      'import com.getcapacitor.annotation.CapacitorPlugin;'
    )
    .replace(
      /@NativePlugin\s*\(\s*requestCodes\s*=\s*\{com\.razorpay\.Checkout\.RZP_REQUEST_CODE\}\s*\)/,
      '@CapacitorPlugin(\n        name = "Checkout",\n        requestCodes = {com.razorpay.Checkout.RZP_REQUEST_CODE}\n)'
    );
  if (updated !== original) {
    fs.writeFileSync(javaFile, updated, 'utf8');
    console.log('Patched capacitor-razorpay Checkout.java from @NativePlugin to @CapacitorPlugin');
  }
}
