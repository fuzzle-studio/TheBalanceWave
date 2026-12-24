// Creates The Balance Wave's OWN release keystore (never reuse another Fuzzle app's keystore/alias).
// Run once:  npm run keystore      Back up keystore/ and keystore.properties somewhere safe: losing them means you cannot update the app.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const propsFile = path.join(root, 'keystore.properties');
const ksRel = 'keystore/balancewave-release.jks';
const alias = 'balancewave_release'; // deliberately different from SquirrelTimer's fuzzle_release
if (fs.existsSync(propsFile) || fs.existsSync(path.join(root, ksRel))) {
  console.error('A Balance Wave keystore already exists. Refusing to overwrite it.');
  process.exit(1);
}
const keytool = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'keytool.exe' : 'keytool') : 'keytool';
const pass = crypto.randomBytes(18).toString('base64url');
fs.mkdirSync(path.join(root, 'keystore'), { recursive: true });
execFileSync(keytool, ['-genkeypair', '-v', '-keystore', path.join(root, ksRel), '-alias', alias, '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
  '-storepass', pass, '-keypass', pass, '-dname', 'CN=The Balance Wave, OU=Fuzzle Studio, O=Fuzzle Studio, C=IL'], { stdio: 'inherit' });
fs.writeFileSync(propsFile, `storeFile=${ksRel}\nstorePassword=${pass}\nkeyAlias=${alias}\nkeyPassword=${pass}\n`);
console.log('\nCreated', ksRel, 'and keystore.properties.\nBACK BOTH UP NOW (password manager / private drive). Never commit them.');
