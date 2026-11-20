# 휴대폰으로 코드네임 복원 시험 열기

**11월 21일부터는 갱신한 접속 안내를 사용하세요.** [현재 QR과 접속 주소](../goal-seventh/PHONE-ACCESS.md)

**iPhone을 Mac과 같은 Wi-Fi에 연결한 다음, 카메라로 아래 QR을 찍고 Safari에서 여세요.** ‘코드네임 10분 복원’의 공용 보드가 열립니다. 휴대폰으로 이 문서를 보고 있다면 [코드네임 시험판 열기](http://jeonggyuui-macbookpro.local:4317/?session=2a70e204-fcff-47b1-9def-4d70eaebb6a4)를 누르세요.

![코드네임 시험판 접속 QR](phone-qr.png)

Mac 이름 주소는 `http://jeonggyuui-macbookpro.local:4317/?session=2a70e204-fcff-47b1-9def-4d70eaebb6a4`입니다. Mac 이름이 열리지 않을 때는 [현재 Wi-Fi IP로 같은 판 열기](http://192.168.0.18:4317/?session=2a70e204-fcff-47b1-9def-4d70eaebb6a4)를 사용하세요. IP는 Wi-Fi가 주소를 새로 할당하면 바뀔 수 있습니다.

## Mac에서 실행과 종료

Mac 로그인 상태에서 실행하세요. 서버를 종료해도 시험 보드는 Mac에 남습니다.

실행 한 줄

```sh
cd /Users/jeonggyuju/Project_folder/KeepBoard && npm run dev:phone
```

종료 한 줄

```sh
cd /Users/jeonggyuju/Project_folder/KeepBoard && npm run stop:phone
```

시작 명령이 현재 Wi-Fi 주소로 개발 서버의 `--host`를 지정합니다. Mac이 켜져 있고 같은 네트워크에 연결돼 있어야 합니다. 앱이 사용하는 판독 키와 시험 보드는 Mac에서 관리합니다. 휴대폰에는 키 입력이 필요 없습니다. 카메라 실시간 미리보기가 열리지 않으면 iPhone 카메라에서 한 장 찍고 **사진 추가**로 사진 보관함에서 고르세요.

612×612 QR 파일에서 위 주소를 다시 읽어 확인했습니다. Mac 서버를 껐다 켠 뒤 같은 주소를 iPhone 13 WebKit으로 열었고, 공용 보드에서 **사진 추가**를 눌러 파일 선택기가 열렸습니다. 실제 iPhone Safari 접속은 실물 시험 때 확인합니다.

[종이 25장으로도 가능한 10분 복원 시험](../goal-fourth-20261119/RESTORE-10-MIN.md)
