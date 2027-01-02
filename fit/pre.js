/* 아이폰은 설치 정보 파일이 있으면 주소 뒤의 연결 정보를 버리므로, 아이폰이 아닐 때만 붙인다 */
if (!(/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }
