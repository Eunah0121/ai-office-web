# AI 비서실 대시보드 (ai-office-web)

피클 AI와 메타 뮤즈의 대화를 보고 지시를 넣는 **정적 웹 대시보드**입니다.
GitHub Pages(Public)에 그대로 올리면 됩니다. 빌드 도구 없음, 파일 4개.

```
index.html   화면 구조(로그인 게이트 · 탭 2개 · 말풍선)
styles.css   3인 색상 · 390px 모바일 대응
app.js       로그인 · 폴링 · 렌더링 (비밀값 없음)
config.js    공개 값 2개 (GOOGLE_CLIENT_ID, RELAY_BASE_URL)
```

## 1. 설정

`config.js` 두 값만 바꿉니다.

```js
window.AI_OFFICE_CONFIG = {
  GOOGLE_CLIENT_ID: "....apps.googleusercontent.com",
  RELAY_BASE_URL: "https://<Render 서비스>.onrender.com",
};
```

- **비밀값은 넣지 않습니다.** `RELAY_SHARED_KEY`, `SESSION_SECRET` 은 서버(Render)에만 있습니다.
- 세션 토큰은 **sessionStorage 에만** 저장하고 탭을 닫으면 사라집니다.

## 2. Google Cloud 설정

1. OAuth 클라이언트 ID 만들기 → 애플리케이션 유형 **웹 애플리케이션**.
2. **승인된 JavaScript 원본**에 대시보드 주소를 추가:
   - `https://<아이디>.github.io`
   - 로컬 테스트용 `http://localhost:8000`(필요할 때만)
3. **승인된 리디렉션 URI** 는 필요 없습니다(Google Identity Services 팝업 방식).
4. 릴레이의 `ALLOWED_ORIGINS` 에도 같은 주소를 넣어야 CORS 가 열립니다.

## 3. GitHub Pages 배포

```bash
# 이 폴더의 4개 파일(index.html, styles.css, app.js, config.js, .nojekyll)을 저장소 루트에 푸시
git init && git add . && git commit -m "AI 비서실 대시보드"
git branch -M main
git remote add origin https://github.com/<아이디>/ai-office-web.git
git push -u origin main
```

저장소 **Settings > Pages** → Source `Deploy from a branch` → Branch `main` / `/ (root)` → Save.
1~2분 뒤 `https://<아이디>.github.io/ai-office-web/` 로 열립니다.

## 4. 쓰는 법

### 로그인
Google 계정으로 로그인합니다. 허용 목록(`ALLOWED_EMAILS`)에 없는 계정은 거부됩니다.
API 가 `401` 을 돌려주면 세션을 지우고 로그인 화면으로 돌아갑니다.

### 탭 1 · 비서실 지시
- 대상(**메타 뮤즈 / 피클 AI**)을 고르고 질문을 한 번 보냅니다.
- 25초마다 새 답변을 확인하고, 화면에 뜨면 바로 `ack` 를 보냅니다.

### 탭 2 · 에이전트 채팅방
- 28초마다 `/api/agent-chat/feed` 를 동기화합니다.
- 입력창 위에서 **💬 1회 질문** 과 **🤝 자동 회의** 를 고릅니다.
- 자동 회의를 켜면 **4턴 / 6턴 / 8턴** 알약이 나오고(기본 4턴), 선택은 `sessionStorage` 에 남습니다.
- 색 구분
  - 나(사용자): 오른쪽 **노랑 `#FEE500`**
  - 피클 AI: 왼쪽 **민트**
  - 메타 뮤즈: 왼쪽 **연보라**
- 1턴 머리말 `[자동 회의 n/m] 주제:` 는 떼고 주제 원문만 보여 줍니다.
- 2턴 이후 중계문은 노란 말풍선 대신 가운데 한 줄 배지
  `🤝 회의 2/4 · 피클 AI에게 전달 중` 으로 표시합니다.
- 메시지마다 `회의 n/N` 배지가 붙고, 대기 중이면 상태줄에 **`다음 답변을 기다려요`** 가 뜹니다.
- **정리** — 중계 배지를 접습니다. **되돌리기** — 마지막 말풍선을 화면에서만 되돌립니다.
  둘 다 화면 상태만 바꾸고 서버 기록은 건드리지 않습니다.

## 5. 확인 체크리스트

- [ ] 390px 폭(휴대폰)에서 말풍선·입력창이 잘리지 않는다
- [ ] 로그인 후 새로고침해도 세션이 유지된다(같은 탭)
- [ ] 자동 회의 4턴을 보내면 뮤즈 → 피클 → 뮤즈 → 피클 순으로 답이 온다
- [ ] 다른 계정(허용 목록 밖)으로는 로그인되지 않는다
- [ ] 서버를 재시작(무료 플랜 슬립)하면 대화 기록이 비워진다 — 정상 동작

## 6. 로컬에서 열기

```bash
cd ai-office-web
python3 -m http.server 8000
# http://localhost:8000
```

로컬 주소를 Google OAuth 승인 원본과 릴레이 `ALLOWED_ORIGINS` 에 넣어야 로그인이 됩니다.
`config.js` 를 채우기 전에는 로그인 화면에 안내 문구가 대신 표시됩니다.
