# Widit Behavior Lab — 인수인계 매뉴얼

> **이 파일을 읽는 Claude(또는 사람)에게:** 이 폴더는 졸업전시 작품 *Widit*의 iPad 체험형 전시 웹앱 전체 소스입니다.
> 원작자는 한예령(GitHub `yeryoung-1209`)이고, 이 zip을 받은 친구가 이어서 수정하고 배포하는 상황입니다.
> 아래 순서대로 읽고 진행하세요. 수정을 시작하기 전에 **"6. 작업할 때 꼭 지킬 것"**을 먼저 확인하세요.

---

## 1. 한눈에 보기

| 항목 | 내용 |
|---|---|
| 무엇 | iPad 12.9" 가로 화면용 키오스크 웹앱 (빌드 없는 순수 HTML/CSS/JS) |
| 흐름 | 시작 화면 → 다이얼 질문 6개 → 분석(로딩) → 쇼핑 유형 결과(30초 뒤 자동 복귀) → 방명록 |
| GitHub 저장소 | https://github.com/yeryoung-1209/widit-lab (공개, `main` 브랜치) |
| 배포 주소 | https://yeryoung-1209.github.io/widit-lab/ |
| 배포 방식 | GitHub Pages — `main`에 푸시하면 1~2분 뒤 자동 반영 |
| 기준 시점 | 커밋 `0c44849` (2026-11-27) — zip 안의 `.git`에 전체 기록 포함 |

빌드 도구, npm, 프레임워크가 없습니다. 파일을 고치고 브라우저로 열면 바로 반영됩니다.

---

## 2. 파일 구조

```
widit-lab/
├─ index.html            화면 뼈대 (start / quiz / loading / result 섹션 + 방명록 모달)
├─ style.css             전체 스타일
├─ data.js               ★ 콘텐츠: 질문 6개(QS), 쇼핑 유형 7개(TYPES), 축 이름(AX/KAX)
├─ app.js                동작 전부: 화면 전환, 다이얼 물리·사운드, 로딩 애니메이션, 결과 계산, 방명록
├─ config.js             Supabase 방명록 연결 설정 (현재 비어 있음 → 기기 내 저장)
├─ supabase.sql          방명록 서버 테이블 생성 SQL
├─ sw.js                 서비스 워커 (오프라인 캐시, 네트워크 우선)
├─ manifest.webmanifest  홈 화면 앱 설정 (전체화면, 가로 고정)
└─ assets/               type-1~7.png(유형 이미지), robot.png, 아이콘
```

### 어디를 고치면 되는지

- **질문 문구·선택지 바꾸기** → `data.js`의 `QS` 배열. 각 질문은 `cat`(영문 카테고리), `ko`(한글 질문, `\n` 줄바꿈), `en`(영문 부제), `opts`(한글 선택지 7개), `scale`(영문 라벨 7개)입니다. **선택지는 반드시 7개**를 유지하세요.
- **결과 유형 내용 바꾸기** → `data.js`의 `TYPES` 배열. `name`, `tag`, `one`(한 줄 요약), `v`(6축 점수 0~100, 결과 매칭 기준), `body`, `kw`(키워드), `scn`(장면 3개), `str`/`cau`(강점/주의점), `wf`(Widit 기능 제안)를 담고 있습니다.
- **유형 이미지 바꾸기** → `assets/type-N.png`를 같은 파일 이름으로 교체 (N = `TYPES` 순서, 1부터).
- **색·폰트·레이아웃** → `style.css`.
- **다이얼 감도, 사운드, 애니메이션, 결과 계산 로직** → `app.js`. 주요 함수: `show()`(화면 전환), `setupQuestion()`, `physics()`/`drawDial()`(다이얼), `ratchet()`/`click()`(사운드), `drawStart()`(시작 화면).

결과 유형 매칭은 `app.js`의 `score()` 함수에 있습니다. 답변(0~6)을 `10 + 15×답`으로 0~100 점수로 바꾸고, `TYPES[].v`와 거리가 가장 가까운 유형을 고릅니다. 결과 화면이 처음으로 돌아가는 30초 타이머는 `resetCD()`(`cdT=30`)에서 바꿀 수 있습니다.

---

## 3. 로컬에서 실행·테스트하기

서비스 워커 때문에 `file://`로 직접 열면 일부 기능이 안 될 수 있으니 간단한 로컬 서버로 여세요.

```bash
cd widit-lab
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

- 화면 비율은 1366×1024(iPad 12.9" 가로) 기준이고, 창 크기에 맞춰 자동으로 축소됩니다.
- 특정 화면부터 바로 보기:
  - `?demo=quiz&q=0` → 질문 화면 (q = 0~5)
  - `?demo=loading&t=2` → 분석 화면 2초 시점 (`&hold=1` 추가하면 멈춤)
  - `?demo=result` → 결과 화면
- 사운드는 화면을 한 번 터치(클릭)해야 켜집니다 (브라우저 정책).

---

## 4. 배포하기 — 상황별 방법

배포는 GitHub Pages이고, 원작자 계정의 저장소 `main`에 푸시돼야 배포 주소에 반영됩니다. 친구의 상황에 맞는 방법 하나를 고르세요.

### 방법 A. 친구가 GitHub 계정을 만들고 공동 작업자로 초대받기 (권장)

1. 친구가 https://github.com 에서 무료 계정을 만든 뒤 **아이디를 한예령에게 알려줍니다.**
2. 한예령이 저장소 Settings → Collaborators → Add people에서 초대하고, 친구는 이메일로 받은 초대를 수락합니다.
3. 이후 두 가지 중 편한 방식으로 수정합니다.
   - **브라우저에서 바로 수정 (git 몰라도 됨):** 저장소 페이지에서 파일 클릭 → 연필 아이콘(Edit) → 수정 → **Commit changes**. 이미지 교체는 `assets` 폴더에서 Add file → Upload files(같은 파일 이름으로 올리면 교체).
   - **로컬에서 수정 후 푸시:** zip 안의 `.git`은 원작자 SSH 주소로 연결돼 있으니 HTTPS로 바꿔 씁니다.
     ```bash
     git remote set-url origin https://github.com/yeryoung-1209/widit-lab.git
     git pull            # 최신 상태로 맞추기 (zip 이후 바뀐 게 있을 수 있음)
     # ...수정...
     git add -A && git commit -m "변경 내용 요약"
     git push            # GitHub 로그인 필요 (브라우저 인증 또는 토큰)
     ```
     zip을 쓰지 않고 `git clone https://github.com/yeryoung-1209/widit-lab.git`으로 새로 받아도 됩니다.
4. 푸시 후 1~2분 뒤 https://yeryoung-1209.github.io/widit-lab/ 에서 확인합니다. 저장소의 Actions 탭에서 배포 진행 상황을 볼 수 있습니다.

배포 주소가 그대로라서 전시용 iPad에서 따로 설정할 게 없습니다.

### 방법 B. GitHub 계정 없이 파일로 주고받기

1. 친구는 이 zip 안에서 파일을 수정하고 로컬에서 테스트합니다 (3번 참고).
2. **수정한 파일만** (또는 폴더 전체를 다시 zip으로) 한예령에게 보내면서, 무엇을 바꿨는지 짧게 적어 보냅니다. → 아래 "변경 기록" 양식을 채워서 같이 보내면 좋습니다.
3. 한예령이 받은 파일을 원본 저장소에 반영하고 커밋·푸시해서 배포합니다.

### 하지 말 것

- 친구 계정으로 **포크해서 따로 Pages를 켜면 주소가 바뀝니다** (`친구아이디.github.io/widit-lab`). 그러면 전시 iPad마다 홈 화면 아이콘을 새로 추가해야 하니, 원작자와 합의한 경우에만 하세요.

---

## 5. 방명록 (선택: 서버에 모으기)

현재 `config.js`가 비어 있어서 방명록은 **각 iPad의 브라우저 저장소(localStorage)에만** 저장됩니다. 여러 대의 iPad 글을 한곳에 모으려면:

1. https://supabase.com 에서 무료 프로젝트를 만듭니다.
2. SQL Editor에 `supabase.sql` 내용을 붙여넣고 Run → `guestbook` 테이블과 보안 정책(쓰기·읽기만 허용)이 생성됩니다.
3. Project Settings → API에서 **Project URL**과 **anon(publishable) 키**를 복사해 `config.js`에 넣습니다. iPad마다 구분하려면 `deviceName`을 `ipad-1`, `ipad-2`…로 다르게 둡니다.
4. ⚠️ `service_role`(secret) 키는 **절대** 넣지 마세요. 이 저장소는 공개라 누구나 볼 수 있습니다.
5. 부적절한 글은 Supabase 대시보드에서 해당 행의 `hidden`을 `true`로 바꾸면 화면에서 사라집니다.

오프라인일 때 쓴 글은 기기에 대기했다가 연결되면 자동 전송됩니다 (`flushQueue`, 1분 간격).

---

## 6. 작업할 때 꼭 지킬 것

1. **캐시 버전 올리기.** `index.html` 맨 아래 스크립트에 `?v=` 숫자가 붙어 있습니다 (`config.js?v=5`, `data.js?v=5`, `app.js?v=14`). 해당 파일을 고쳤으면 숫자를 1 올리세요. CSS를 고쳤으면 `index.html` 위쪽의 `style.css?v=` 도 확인해서 올립니다. 이미지를 교체했으면 `app.js`의 `?v=3`(type 이미지·robot)을 올립니다.
2. **서비스 워커 캐시 이름.** 파일을 추가·삭제했거나 iPad에서 예전 화면이 계속 보이면 `sw.js` 첫 줄 `const C='widit-v5'`를 `widit-v6`처럼 올리세요. 새 파일을 추가했다면 `CORE` 목록에도 넣습니다.
3. **화면 크기 기준 유지.** 모든 좌표는 1366×1024 스테이지 기준입니다 (`app.js`의 `W`, `H`). 이 값을 바꾸면 레이아웃이 전부 틀어집니다.
4. **`data.js` 구조 유지.** 질문은 6개, 선택지는 7개 기준으로 다이얼·진행 바·점수 계산이 짜여 있습니다. 개수를 바꾸려면 `app.js`도 함께 고쳐야 합니다.
5. **푸시 전에 로컬 확인.** 3번의 `?demo=` 링크로 질문 → 로딩 → 결과 → 방명록을 한 번씩 돌려보고 브라우저 콘솔에 에러가 없는지 확인합니다.
6. **원작자 디자인 취향.** 구역마다 구분선을 긋는 것, 그림자(drop shadow), 카드 안에 카드를 넣는 것은 피해 주세요.

---

## 7. 전시 iPad 세팅 (참고)

1. iPad Safari에서 배포 주소를 엽니다.
2. 공유 → **홈 화면에 추가** → 홈 아이콘으로 실행하면 주소창 없이 전체화면 가로 모드로 열립니다.
3. 수정이 배포됐는데 iPad에 반영이 안 보이면 앱을 완전히 종료(위로 쓸어 올리기)했다가 다시 엽니다. 그래도 안 되면 6-2처럼 `sw.js` 캐시 이름을 올려 다시 배포합니다.
4. 전시 중에는 설정 → 손쉬운 사용 → **사용법 유도(Guided Access)**를 켜면 관람객이 앱 밖으로 나가지 못합니다.

---

## 8. 변경 기록 (친구가 채워서 공유)

| 날짜 | 바꾼 파일 | 바꾼 내용 | 배포 여부 |
|---|---|---|---|
| 2026-12-02 | index.html, sw.js | 전체 리디자인(시작·질문·로딩·결과 화면, 포토카드 인터랙션). 이제 index.html 한 파일에 폰트·이미지·스크립트가 모두 들어 있음 → style.css·app.js·data.js·config.js는 더 이상 쓰지 않음(방명록 Supabase 설정은 index.html 안 config 부분). sw.js 캐시 이름 widit-v6 | 배포 예정 |
| 2026-12-02 | index.html, sw.js | 방명록 서버 연결: Supabase 프로젝트 widit-guestbook(bnmkucevatrkofmkdcyv), 공개용 publishable 키만 index.html config에 넣음. sw.js 캐시 widit-v7 | 배포 예정 |

문의: 한예령 (원작자, 저장소 소유자)