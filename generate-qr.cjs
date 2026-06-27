/**
 * 生成扫码下载二维码
 *
 * 用法:
 *   1. 先运行 eas build --platform android --profile preview 拿到APK下载链接
 *   2. 然后运行: node generate-qr.cjs "https://你的APK下载链接"
 *
 * 输出:
 *   - 终端ASCII二维码（可直接扫）
 *   - qrcode.png（高清二维码图片）
 *   - download.html（自动更新APK链接的下载页面）
 */

const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const apkUrl = process.argv[2];

if (!apkUrl) {
  console.log(`
╔══════════════════════════════════════════╗
║  🌸 张雨凝 AI — 二维码生成器            ║
╠══════════════════════════════════════════╣
║                                          ║
║  用法:                                   ║
║  node generate-qr.cjs "APK下载链接"       ║
║                                          ║
║  步骤:                                   ║
║  1. eas login          (登录Expo)       ║
║  2. eas init           (初始化项目)      ║
║  3. eas build --platform android         ║
║     --profile preview                    ║
║  4. 复制返回的APK下载链接                 ║
║  5. node generate-qr.cjs "链接"          ║
║                                          ║
╚══════════════════════════════════════════╝
`);
  process.exit(0);
}

console.log(`\n🌸 正在生成二维码...\n🔗 ${apkUrl}\n`);

// 1. 终端ASCII二维码
QRCode.toString(apkUrl, { type: 'terminal', width: 100, small: true }, (err, str) => {
  if (err) { console.error('终端QR失败:', err); }
  else { console.log(str + '\n'); }
});

// 2. PNG图片
const pngPath = path.join(__dirname, 'qrcode.png');
QRCode.toFile(pngPath, apkUrl, {
  width: 512,
  margin: 2,
  color: { dark: '#1a0a1e', light: '#ffffff' },
}, (err) => {
  if (err) { console.error('PNG生成失败:', err); }
  else { console.log(`✅ 高清QR码已保存: ${pngPath}`); }
});

// 3. 更新 download.html 中的 APK URL
const htmlPath = path.join(__dirname, 'download.html');
try {
  let html = fs.readFileSync(htmlPath, 'utf-8');
  html = html.replace(/const APK_URL = '[^']*'/, `const APK_URL = '${apkUrl}'`);
  fs.writeFileSync(htmlPath, html, 'utf-8');
  console.log(`✅ download.html 已更新APK链接`);
  console.log(`\n📱 把 download.html 托管到任意静态服务器`);
  console.log(`   推荐: https://pages.github.com (免费)`);
  console.log(`   或者: 直接把这个文件发给别人，用浏览器打开扫QR码\n`);
} catch (e) {
  console.log(`⚠️ download.html 更新失败: ${e.message}`);
}
