#!/bin/sh
# يجهّز مجلد النشر: الأصول من public/ + الـ worker + ملفات Pages الخاصة.
set -e
cd "$(dirname "$0")"
rm -rf dist
mkdir -p dist
cp -r ../public/. dist/
cp _worker.js dist/_worker.js
cp ../public/email.js dist/email.js
cp _headers dist/_headers
cp _routes.json dist/_routes.json
cp 404.html dist/404.html
echo "dist جاهز — انشره بـ: npx wrangler pages deploy dist --project-name qawem-main"
