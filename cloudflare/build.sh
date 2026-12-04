#!/bin/sh
# يجهّز مجلد النشر: الأصول من public/ + الـ worker + قواعد الإيميل المشتركة.
set -e
cd "$(dirname "$0")"
rm -rf dist
mkdir -p dist
cp -r ../public/. dist/
cp _worker.js dist/_worker.js
cp ../public/email.js dist/email.js
cp _headers dist/_headers
echo "dist جاهز — انشره بـ: npx wrangler pages deploy dist --project-name qawem-main"
