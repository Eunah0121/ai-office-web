/* =========================================================
   EM PICK · 추천 아카이브 — 데이터 파일
   ---------------------------------------------------------
   상품·링크를 추가하거나 고칠 때는 이 파일만 수정하면 됩니다.
   (index.html / style.css / app.js 는 건드리지 않아도 돼요.)

   ◆ 카드 1장 추가 예시 (SECTIONS 안 items 배열에 붙여넣기)
     {
       id: "my-item",                       // 고유 id (영문·숫자·하이픈)
       type: "link",                        // link | sample | soon | slot | info
       title: "상품 이름",                   // 카드 제목
       tag: "놀이템",                        // 한 단어 태그 pill
       emoji: "🧸",                          // 썸네일 대신 넣을 이모지
       tint: "sage",                        // sage | terra | sand | blush | mist
       href: "https://...",                 // 클릭 이동 주소
       badge: "토스쇼핑"                     // (선택) 썸네일 좌상단 작은 배지
     }

   ◆ type 안내
     link   : 링크 카드 (href 로 이동)
     soon   : 준비중 카드 (링크 없음, badge "준비중" 추천)
     sample : 샘플 카드 (링크 없음)
     slot   : 점선 "추가 예정" 빈 카드
   ========================================================= */

/* ---------- 1. 프로필 ---------- */
const PROFILE = {
  brand: "EM PICK",
  monogram: "EM",                 // 기본 프로필 이미지(SVG 모노그램) 글자
  title: "EM PICK · 공부하는 엄마 이엠",
  intro: [
    "워킹맘의 교육·AI·살림 의사결정 아카이브",
    "직접 써 보고 비교한 것만 모읍니다."
  ]
};

/* ---------- 2. 상단 고정 CTA 배너 (1개) ---------- */
const HERO_CTA = {
  id: "hero-cta",
  emoji: "🎩",
  label: "6색 모자 고민해결소 무료로 써 보기",
  href: "https://pickle.com/s/khgyq7yeovNKVXdS1coLZw"
};

/* ---------- 3. 2분할 핵심 버튼 (2열) ---------- */
const SPLIT_BUTTONS = [
  {
    id: "split-blog",
    emoji: "📝",
    label: "블로그 대표글",
    href: "https://blog.naver.com/studyingmomem",
    theme: "sage"                 // sage | terra
  },
  {
    id: "split-threads",
    emoji: "🧵",
    label: "스레드 구경가기",
    href: "https://www.threads.com/@studyingmomem",
    theme: "terra"
  }
];

/* ---------- 3-1. 대가성 고지 한 줄 (토스쇼핑 쉐어링크 필수 문구) ----------
   페이지 상단(2분할 버튼 아래)에 한 줄로 표시됩니다. */
const AFFILIATE_NOTICE = "✱ 이 포스팅은 토스쇼핑 쉐어링크 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

/* ---------- 4. 카테고리 섹션 ----------
   SECTIONS[0] 은 프로필 바로 아래에,
   나머지 섹션은 2분할 버튼 아래에 차례로 나옵니다. */
const SECTIONS = [
  {
    id: "monthly",
    title: "이번 달 검증 템",
    subtitle: "직접 써 보고 검증한 것",
    items: [
      {
        id: "six-hats",
        type: "link",
        title: "6색 모자 고민해결소",
        tag: "무료도구",
        emoji: "🎩",
        tint: "sage",
        href: "https://pickle.com/s/khgyq7yeovNKVXdS1coLZw",
        badge: ""
      },
      {
        id: "toy-kingdom",
        type: "link",
        title: "토이킹덤 미니 인형뽑기",
        tag: "놀이템",
        emoji: "🧸",
        tint: "terra",
        href: "https://toss.shopping/_m/xIwgyfl",
        badge: "토스쇼핑"
      },
      {
        id: "naver-pick",
        type: "link",
        title: "네이버 추천 PICK",
        tag: "실사용",
        emoji: "🛍️",
        tint: "blush",
        href: "https://naver.me/5JqjFrTE",
        badge: "쇼핑커넥트"
      },
      {
        id: "blog-featured",
        type: "link",
        title: "블로그 대표글 모음",
        tag: "가이드",
        emoji: "📝",
        tint: "sand",
        href: "https://blog.naver.com/studyingmomem",
        badge: "",
        wide: true                 // 가로 전체 폭 카드
      }
    ]
  },
  {
    id: "tried",
    title: "직접 써본 것",
    subtitle: "솔직하게, 써본 것만",
    items: [
      {
        id: "sample-tried",
        type: "sample",
        title: "샘플 추천 템",
        tag: "샘플",
        emoji: "🧩",
        tint: "sage",
        badge: "예시"
      },
      { id: "tried-slot-1", type: "slot" },
      { id: "tried-slot-2", type: "slot" }
    ]
  },
  {
    id: "books-tools",
    title: "책 · 도구",
    subtitle: "홈랩 · 공부 도구와 자료",
    items: [
      {
        id: "brother-pt-p300bt",
        type: "link",
        title: "브라더 PT-P300BT",
        tag: "라벨프린터",
        emoji: "🏷️",
        tint: "sage",
        href: "https://toss.shopping/_m/BWABwXZn",
        badge: "토스쇼핑"
      },
      {
        id: "canon-mg3090",
        type: "link",
        title: "캐논 MG3090",
        tag: "복합기",
        emoji: "🖨️",
        tint: "sand",
        href: "https://toss.shopping/_m/jo5yI6v",
        badge: "토스쇼핑"
      },
      {
        id: "peripage-a40",
        type: "link",
        title: "페리페이지 A40",
        tag: "휴대프린터",
        emoji: "📄",
        tint: "terra",
        href: "https://toss.shopping/_m/fyN7yik9",
        badge: "토스쇼핑"
      },
      {
        id: "math-checklist",
        type: "soon",
        title: "5세 사고력수학 체크표",
        tag: "자료",
        emoji: "🧮",
        tint: "terra",
        badge: "준비중"
      },
      { id: "books-slot-1", type: "slot" },
      { id: "books-slot-2", type: "slot" }
    ]
  },
  {
    id: "picks",
    title: "추천템",
    subtitle: "놀이 · 사고력 보드게임",
    items: [
      {
        id: "haligali-junior",
        type: "link",
        title: "할리갈리 주니어",
        tag: "보드게임",
        emoji: "🔔",
        tint: "blush",
        href: "https://toss.shopping/_m/1Edxo43",
        badge: "토스쇼핑"
      },
      {
        id: "chilgyo-wood",
        type: "link",
        title: "원목 칠교놀이",
        tag: "도형놀이",
        emoji: "🧩",
        tint: "mist",
        href: "https://toss.shopping/_m/dzMWfbyf",
        badge: "토스쇼핑"
      },
      {
        id: "doble-friends",
        type: "link",
        title: "도블 보드게임 프렌즈",
        tag: "보드게임",
        emoji: "🃏",
        tint: "sage",
        href: "https://toss.shopping/_m/l8qCDBJB",
        badge: "토스쇼핑"
      },
      {
        id: "looping-louie",
        type: "link",
        title: "루핑루이",
        tag: "액션게임",
        emoji: "✈️",
        tint: "terra",
        href: "https://toss.shopping/_m/N34uCCHc",
        badge: "토스쇼핑"
      },
      {
        id: "ubongo-mini-pokemon",
        type: "link",
        title: "우봉고 미니 포켓몬",
        tag: "도형퍼즐",
        emoji: "🧩",
        tint: "sand",
        href: "https://toss.shopping/_m/ncSyphcu",
        badge: "토스쇼핑"
      },
      {
        id: "tumbling-monkey",
        type: "link",
        title: "텀블링몽키",
        tag: "보드게임",
        emoji: "🐒",
        tint: "blush",
        href: "https://toss.shopping/_m/rOENOku6",
        badge: "토스쇼핑"
      },
      {
        id: "funny-bunny",
        type: "link",
        title: "퍼니버니",
        tag: "보드게임",
        emoji: "🐰",
        tint: "mist",
        href: "https://toss.shopping/_m/b9QYyFF7",
        badge: "토스쇼핑"
      },
      {
        id: "baby-shark-rollercoaster",
        type: "link",
        title: "아기상어 롤러코스터",
        tag: "자석큐브",
        emoji: "🎢",
        tint: "sage",
        href: "https://toss.shopping/_m/b7KX30yB",
        badge: "토스쇼핑"
      }
    ]
  }
];

/* ---------- 5. 하단 대가성 문구 (필수) ---------- */
const DISCLOSURE = [
  "✱ 이 포스팅은 토스쇼핑 쉐어링크 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",
  "일부 상품 링크는 네이버 쇼핑커넥트 활동의 일환으로, 일정액의 수수료를 제공받습니다."
  // ▼ 쿠팡 파트너스 추후 가입 시 아래 주석을 풀어 한 줄 추가하세요.
  // "이 페이지의 일부 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
];
