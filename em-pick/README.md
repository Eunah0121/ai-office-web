# 🛍️ EM PICK · 추천 아카이브 (GitHub Pages 0원 버전)

`공부하는 엄마 이엠`의 추천 아카이브 정적 웹사이트 뼈대입니다. 서버·빌드·CDN 없이 **파일 4개(`index.html`, `style.css`, `data.js`, `app.js`)** 로만 돌아가고, GitHub Pages에 올리면 0원으로 공개됩니다.
(나이테 `naite-library/shop.html` 구조 벤치마킹: 상단 CTA 1개 → 프로필 → 3열 카드 → 2분할 버튼 → 카테고리 섹션 → 하단 대가성 문구)

---

## 1. GitHub Pages 배포 방법 (3줄)

1. GitHub에서 **새 저장소 `em-pick`(Public)** 을 만든다.
2. 이 폴더의 `index.html · style.css · data.js · app.js` 를 저장소에 올린다(웹에서 Add file → Upload files, 또는 아래 CLI).
3. 저장소 **Settings → Pages → Build and deployment: Deploy from a branch → Branch `main` / `/ (root)` → Save** → 1~2분 뒤 `https://<GitHub아이디>.github.io/em-pick/` 열림.

```bash
# CLI로 올릴 때 (em-pick 폴더 안에서)
git init && git add -A && git commit -m "EM PICK skeleton"
gh repo create em-pick --public --source=. --push
gh api -X POST repos/:owner/em-pick/pages -f "source[branch]=main" -f "source[path]=/"
```

## 2. 로컬 미리보기

```bash
cd em-pick
python3 -m http.server 8000
# → http://localhost:8000
```
(파일을 더블클릭해 `index.html` 로 열어도 동작합니다.)

---

## 3. `data.js` 에서 상품 추가하는 방법 (10초)

`data.js` 만 열고 `SECTIONS` 안의 원하는 섹션 `items: [ ... ]` 에 카드 한 덩이를 붙여넣으면 끝입니다.

```js
{
  id: "my-item",             // 고유 id (영문·숫자·하이픈)
  type: "link",              // link | soon | sample | slot
  title: "상품 이름",         // 카드 제목
  tag: "놀이템",              // 한 단어 태그 pill
  emoji: "🧸",               // 썸네일 자리에 들어갈 이모지
  tint: "terra",             // sage | terra | sand | blush | mist
  href: "https://...",       // 클릭 시 이동할 주소
  badge: "토스쇼핑"           // (선택) 썸네일 좌상단 배지
}
```

- **새 섹션 추가**: `SECTIONS` 배열에 `{ id, title, subtitle, items: [...] }` 를 통째로 추가.
  ※ `SECTIONS` **맨 처음 섹션 바로 아래**에 2분할 버튼(`SPLIT_BUTTONS`)이 나옵니다.
- **점선 "추가 예정" 칸**: `{ id: "slot-1", type: "slot" }`
- **준비중 카드**: `type: "soon"`, `badge: "준비중"` (링크 없이 표시)
- **가로 전체 폭 카드**: 카드에 `wide: true` 추가 (지금의 "블로그 대표글 모음")
- **상단 CTA 배너**: `HERO_CTA` 의 `label · href`
- **2분할 버튼**: `SPLIT_BUTTONS` 의 `emoji · label · href · theme(sage|terra)`

### 유입(UTM) 링크 예시

스레드·인스타·블로그 바이오 링크에 붙여 어디서 들어왔는지 기록합니다.

```
https://eunah0121.github.io/ai-office-web/em-pick/?from=thread&utm_source=threads&utm_medium=social&utm_content=link_in_bio
https://eunah0121.github.io/ai-office-web/em-pick/?from=insta&utm_source=instagram&utm_medium=social&utm_content=link_in_bio
https://eunah0121.github.io/ai-office-web/em-pick/?from=blog&utm_source=naver_blog&utm_medium=referral
```

- 유입 정보와 카드 클릭은 브라우저 `localStorage` 에 저장됩니다 (`em_pick.attribution.v1`, `em_pick.clicks.v1`).
- 콘솔에서 `EM_PICK.getStats()` 를 치면 유입·클릭 요약을 바로 볼 수 있습니다.
- GA4·Plausible 등을 붙일 때는 `data.js` 아래(또는 `index.html`의 `app.js` 앞)에
  `window.EM_PICK_ON_CLICK = function (event) { ... }` 만 정의하면 모든 카드 클릭이 이 함수로 들어옵니다.

---

## 4. 게시 전 체크리스트

- [x] 개인정보 0건 확인 — 실명·아이 이름·거주지·연락처·생일·계좌/카드번호가 파일에 없는지
- [ ] 카드 링크(6색 모자 고민해결소 / 토이킹덤 / 네이버 PICK / 블로그 / 토스쇼핑 11종: 브라더 PT-P300BT · 캐논 MG3090 · 페리페이지 A40 · 할리갈리 주니어 · 원목 칠교놀이 · 도블 보드게임 프렌즈 · 루핑루이 · 우봉고 미니 포켓몬 · 텀블링몽키 · 퍼니버니 · 아기상어 롤러코스터(핑크퐁 아기상어 자석큐브 롤러코스터 기차세트)) 실제 열리는지 클릭 확인
- [ ] 스레드·인스타 바이오에는 **UTM 붙인 링크**로 교체
- [ ] 대가성 문구 그대로 노출되는지 확인 — 상단 한 줄(`AFFILIATE_NOTICE`) + 하단 푸터(`DISCLOSURE`)
  `✱ 이 포스팅은 토스쇼핑 쉐어링크 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`
  `일부 상품 링크는 네이버 쇼핑커넥트 활동의 일환으로, 일정액의 수수료를 제공받습니다.`
- [ ] 쿠팡 파트너스 가입 시 → `data.js` 의 `DISCLOSURE` 주석을 풀어 한 줄 추가
- [ ] 모바일 390~430px 에서 3열 카드·버튼·태그가 잘리지 않는지 확인
- [ ] 공유 버튼(모바일 공유 시트 / PC 링크 복사 토스트) 동작 확인

## 공개 주소

- 사이트: https://eunah0121.github.io/ai-office-web/em-pick/
- 저장소: https://github.com/Eunah0121/ai-office-web (`em-pick/` 폴더)
- 스레드 바이오용: https://eunah0121.github.io/ai-office-web/em-pick/?from=thread&utm_source=threads

---

## 5. 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 페이지 뼈대(헤더·CTA 자리·프로필·콘텐츠·푸터·토스트) |
| `style.css` | 크림·세이지·테라코타 에디토리얼 스타일, 3열 그리드, 44px 터치 영역 |
| `data.js` | **상품·링크·문구 데이터 (여기만 수정)** |
| `app.js` | `data.js` 렌더링, UTM 유입 기록, 클릭 hook, 공유 버튼 |
| `README.md` | 이 문서 |
