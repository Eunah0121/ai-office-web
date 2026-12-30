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
     info   : 전체 폭 안내 카드 (협업 문의 등 — tags, lines, ctaLabel, note 사용)
   ========================================================= */

/* ---------- 1. 프로필 ---------- */
const PROFILE = {
  brand: "EM PICK",
  monogram: "EM",                 // 기본 프로필 이미지(SVG 모노그램) 글자
  title: "EM PICK · 공부하는 엄마 이엠",
  intro: [
    "워킹맘의 교육·AI·살림 의사결정 아카이브",
    "직접 써 보고 비교한 것만 모읍니다."
  ],
  inquiry: {
    label: "브랜드·협업 문의",
    // 문의는 스레드 DM · 블로그 댓글로 받습니다
    href: "https://www.threads.com/@studyingmomem",
    note: "스레드 DM · 블로그 댓글로 편하게 문의해 주세요"
  }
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
    id: "collab",
    title: "브랜드 · 협업 문의",
    subtitle: "함께할 브랜드를 기다립니다",
    items: [
      {
        id: "collab-card",
        type: "info",
        emoji: "🤝",
        title: "브랜드 · 협업 안내",
        tags: ["교육", "홈랩", "워킹맘 효율"],
        lines: [
          "교육 · 홈랩 · 워킹맘 효율 카테고리",
          "3개월 클릭 · 전환 리포트 제공 예정"
        ],
        ctaLabel: "스레드 DM으로 문의",
        href: "https://www.threads.com/@studyingmomem",
        note: "스레드 DM · 블로그 댓글로 편하게 문의해 주세요"
      }
    ]
  }
];

/* ---------- 5. 하단 대가성 문구 (필수) ---------- */
const DISCLOSURE = [
  "일부 상품 링크는 토스쇼핑 쉐어링크·네이버 쇼핑커넥트 활동의 일환으로, 일정액의 수수료를 제공받습니다."
  // ▼ 쿠팡 파트너스 추후 가입 시 아래 주석을 풀어 한 줄 추가하세요.
  // "이 페이지의 일부 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
];
