# 휴대폰 미리보기

KeepBoard 화면을 배포 없이 휴대폰에서 눌러보기 위한 비공개 미리보기 묶음입니다.
`server/`의 실제 서버 코드를 브라우저 안에서 돌리고, Node 전용 부분만 `shims/`의 작은 대체물로 바꿉니다.

- 파일 저장: 메모리에 두고, 들어가면 이 기기의 localStorage에도 남깁니다. 다른 기기와 공유되지 않습니다.
- 개인 PIN: 브라우저 PBKDF2로 해시합니다(실제 서버는 scrypt). 미리보기 전용입니다.
- AI 읽기: 키가 없어 동작하지 않습니다. 사진은 남고 직접 고칠 수 있습니다.
- 카메라: 미리보기 화면에서는 막힐 수 있습니다. 사진 추가(갤러리)는 동작합니다.

## 다시 만들기
```sh
PREVIEW_OUT_DIR=/tmp/kb-preview-build npx vite build --config tools/phone-preview/vite.config.mjs
node tools/phone-preview/pack.mjs /tmp/kb-preview-build /tmp/kb-preview-site
```
`/tmp/kb-preview-site/index.html`이 페이지이고, 같은 폴더의 그림 파일(`files.json` 목록)을 함께 올립니다.
