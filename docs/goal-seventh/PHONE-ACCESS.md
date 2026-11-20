# 휴대폰으로 코드네임 시험판 열기

Mac과 같은 Wi-Fi에서 아래 QR을 찍으면 기존 **코드네임 10분 복원** 보드가 열립니다. 이 문서를 휴대폰에서 보고 있다면 [시험판 열기](http://jeonggyuui-macbookpro.local:4317/?session=2a70e204-fcff-47b1-9def-4d70eaebb6a4)를 누르세요.

![기존 코드네임 시험판을 여는 QR](phone-qr.png)

QR은 Mac의 로컬 호스트명을 사용합니다. 11월 21일 현재 [Wi-Fi IP로 같은 판 열기](http://192.168.0.14:4317/?session=2a70e204-fcff-47b1-9def-4d70eaebb6a4)도 확인했습니다. 이 IP는 네트워크에서 바뀔 수 있습니다.

Mac에서 서버를 시작합니다.

```sh
cd /Users/jeonggyuju/Project_folder/KeepBoard && npm run dev:phone
```

Mac에서 서버를 종료합니다.

```sh
cd /Users/jeonggyuju/Project_folder/KeepBoard && npm run stop:phone
```

## 7회차 접속 검증

네트워크 재시작 때 기존 브라우저 파일과 시험 보드를 다시 사용합니다. 시작 시 서버가 모든 IPv4 인터페이스에서 연결을 기다리므로 Wi-Fi 주소가 달라져도 같은 Mac 이름으로 접속할 수 있습니다. 명시적으로 브라우저 파일을 갱신할 때는 저장소의 기존 빌드 명령을 사용합니다.

| 확인 | 결과 |
|---|---|
| 저장 세션 | 재시작 전 파일과 두 주소의 응답에서 같은 세션 ID `2a70e204-fcff-47b1-9def-4d70eaebb6a4` 확인 |
| WebKit iPhone 13 에뮬레이션 | 현재 IP·호스트명에서 각각 공용 보드, 사진 추가, 이미지 파일 선택기 확인. 독립 사진 0장, 판독 호출 0회 |
| QR 검산 | 새 PNG를 Apple Vision으로 복호화한 URL과 WebKit에서 확인한 호스트명·포트·세션 주소 일치 |
| 재시작 전후 | 제공 파일 1,490개와 시험 저장 데이터 3개 모두 경로·SHA-256 동일. 두 WebKit 연결에서 읽은 세션 내용 SHA도 동일 |
| 접속 범위 | 같은 Mac의 네트워크 주소로 검사. 실제 iPhone 및 그림만 보고 실물을 놓는 시험은 미측정 |

원자료는 `/Users/jeonggyuju/KeepBoard-private/goal-seventh/phone`의 before.json, webkit.json, qr-verified.log, verification.json에 있습니다. verification.json의 SHA-256은 `3b697372a6a1a3ef2eef0c73ae64f47ad41d8b27b6d29d5dd954dd3c39c54da2`입니다. [휴대폰 복원 시험지](../goal-fourth-20261119/RESTORE-10-MIN.md)
