/* =========================================================
   EM PICK · 추천 아카이브 — 렌더링 · 유입 추적 · 공유
   data.js 를 읽어서 화면을 그리고, 유입(UTM)과 클릭을
   브라우저 localStorage 에 가볍게 기록합니다.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 작은 도우미 ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------- localStorage 래퍼 (시크릿 모드 등 실패해도 조용히) ---------- */
  var STORAGE = {
    attribution: "em_pick.attribution.v1",
    clicks: "em_pick.clicks.v1"
  };

  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  /* ---------- 유입(UTM) 감지 ---------- */
  var UTM_KEYS = ["from", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];

  function captureAttribution() {
    var params;
    try { params = new URLSearchParams(window.location.search); }
    catch (e) { params = null; }

    var incoming = {};
    var hasIncoming = false;
    if (params) {
      UTM_KEYS.forEach(function (k) {
        var v = params.get(k);
        if (v) {
          incoming[k] = String(v).slice(0, 200);
          hasIncoming = true;
        }
      });
    }

    var now = new Date().toISOString();
    var record = readJSON(STORAGE.attribution, null);

    if (hasIncoming) {
      if (!record || typeof record !== "object") { record = {}; }
      if (!record.first) { record.first = Object.assign({ at: now }, incoming); }
      if (!record.firstSeenAt) { record.firstSeenAt = (record.first && record.first.at) || now; }
      record.last = Object.assign({ at: now }, incoming);
      record.visits = (Array.isArray(record.visits) ? record.visits : []).slice(-19);
      record.visits.push(Object.assign({ at: now }, incoming));
      writeJSON(STORAGE.attribution, record);
    } else if (!record) {
      record = {
        first: null,
        last: null,
        visits: [],
        referrer: document.referrer || "",
        firstSeenAt: now
      };
      writeJSON(STORAGE.attribution, record);
    } else if (!record.referrer && document.referrer) {
      record.referrer = document.referrer;
      writeJSON(STORAGE.attribution, record);
    }

    return record;
  }

  /* ---------- 클릭 기록 + 이벤트 hook ---------- */
  function trackClick(payload) {
    var record = readJSON(STORAGE.attribution, null);
    var attribution = (record && (record.last || record.first)) || null;

    var event = {
      id: payload.id || "unknown",
      title: payload.title || "",
      section: payload.section || "",
      href: payload.href || "",
      at: new Date().toISOString(),
      attribution: attribution,
      page: window.location.pathname + window.location.search
    };

    var clicks = readJSON(STORAGE.clicks, []);
    if (!Array.isArray(clicks)) { clicks = []; }
    clicks.push(event);
    writeJSON(STORAGE.clicks, clicks.slice(-300));

    /* ★ 클릭 이벤트 hook 자리 ------------------------------------
       GA4 · Plausible · 자체 집계를 붙일 때는 아래 둘 중 하나만 쓰면 됩니다.
       (index.html 또는 data.js 아래에 정의해 두면 자동으로 호출됩니다)

       1) window.EM_PICK_ON_CLICK = function (event) { ... };
       2) window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: "em_pick_click", ...event });
    ------------------------------------------------------------- */
    if (typeof window.EM_PICK_ON_CLICK === "function") {
      try { window.EM_PICK_ON_CLICK(event); } catch (e) { /* hook 오류가 이동을 막지 않게 */ }
    }
    if (Array.isArray(window.dataLayer)) {
      try { window.dataLayer.push({ event: "em_pick_click", em_pick: event }); } catch (e) { /* ignore */ }
    }
  }

  document.addEventListener("click", function (e) {
    var target = e.target;
    var link = target && target.closest ? target.closest("a[data-track-id]") : null;
    if (!link) { return; }
    trackClick({
      id: link.getAttribute("data-track-id"),
      title: link.getAttribute("data-track-title") || "",
      section: link.getAttribute("data-track-section") || "",
      href: link.getAttribute("href") || ""
    });
  });

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function showToast(message) {
    var toast = $("#toast");
    if (!toast) { return; }
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) { window.clearTimeout(toastTimer); }
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  /* ---------- 공유 (Web Share API → URL 복사 폴백) ---------- */
  function cleanShareUrl() {
    if (window.location.protocol === "file:") { return window.location.href; }
    return window.location.origin + window.location.pathname;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) { resolve(); } else { reject(new Error("copy failed")); }
      } catch (err) { reject(err); }
    });
  }

  function initShare() {
    var button = $("#share-btn");
    if (!button) { return; }

    button.addEventListener("click", function () {
      var url = cleanShareUrl();
      var shareData = {
        title: document.title,
        text: "EM PICK · 공부하는 엄마 이엠 — 워킹맘의 교육·AI·살림 의사결정 아카이브",
        url: url
      };

      if (navigator.share) {
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === "AbortError") { return; }   // 사용자가 취소
          copyText(url).then(function () {
            showToast("링크를 복사했어요");
          }).catch(function () {
            showToast("주소창의 링크를 복사해 주세요");
          });
        });
        return;
      }

      copyText(url).then(function () {
        showToast("링크를 복사했어요");
      }).catch(function () {
        showToast("주소창의 링크를 복사해 주세요");
      });
    });
  }

  /* ---------- 렌더링 ---------- */
  function avatarSvg(monogram) {
    return [
      '<svg class="avatar-svg" viewBox="0 0 96 96" role="img" aria-label="프로필 이미지">',
      '<defs><linearGradient id="em-av-grad" x1="0" y1="0" x2="1" y2="1">',
      '<stop offset="0" stop-color="#35685B"></stop><stop offset="1" stop-color="#1F3F37"></stop>',
      '</linearGradient></defs>',
      '<circle cx="48" cy="48" r="48" fill="url(#em-av-grad)"></circle>',
      '<circle cx="48" cy="48" r="42.5" fill="none" stroke="#F8F4EE" stroke-opacity=".4" stroke-width="1.6"></circle>',
      '<circle cx="72" cy="24" r="5.5" fill="#B57C4B"></circle>',
      '<text x="48" y="58" text-anchor="middle" font-size="30" font-weight="800" letter-spacing="1.5" fill="#F8F4EE" font-family="Pretendard, -apple-system, BlinkMacSystemFont, \'Apple SD Gothic Neo\', \'Noto Sans KR\', \'Noto Sans CJK KR\', sans-serif">',
      esc(monogram), '</text>',
      '</svg>'
    ].join("");
  }

  function renderProfile() {
    var host = $("#profile");
    if (!host) { return; }

    var p = (typeof PROFILE !== "undefined") ? PROFILE : {};
    var intro = Array.isArray(p.intro) ? p.intro : [];
    var inquiry = p.inquiry || {};

    var html = [
      '<div class="avatar">', avatarSvg(p.monogram || "EM"), '</div>',
      '<h1 class="profile-title" id="profile-title">', esc(p.title || "EM PICK"), '</h1>',
      '<div class="profile-intro">',
      intro.map(function (line) { return "<p>" + esc(line) + "</p>"; }).join(""),
      '</div>',
      '<div class="profile-inquiry">',
      '<a class="inquiry-link" href="', esc(inquiry.href || "https://www.threads.com/@studyingmomem"),
      '" target="_blank" rel="noopener noreferrer" data-track-id="profile-inquiry" data-track-title="', esc(inquiry.label || "브랜드·협업 문의"),
      '" data-track-section="profile">',
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.7 8.7 0 0 1-3.8-.9L3 20l1.2-4.3a8 8 0 0 1-1.2-4.2A8.4 8.4 0 0 1 11.5 3.2 8.4 8.4 0 0 1 21 11.5z"></path></svg>',
      '<span>', esc(inquiry.label || "브랜드·협업 문의"), '</span></a>',
      (inquiry.note ? '<span class="inquiry-note">' + esc(inquiry.note) + '</span>' : ''),
      '</div>'
    ].join("");

    host.innerHTML = html;

    var wordmark = $("#wordmark-text");
    if (wordmark && p.brand) { wordmark.textContent = p.brand; }
    var footerBrand = $("#footer-brand");
    if (footerBrand && p.brand) { footerBrand.textContent = p.brand; }
  }

  function renderHeroCta() {
    var host = $("#cta-dock");
    if (!host || typeof HERO_CTA === "undefined" || !HERO_CTA) { return; }

    var cta = HERO_CTA;
    host.innerHTML = [
      '<div class="container">',
      '<a class="cta-banner" href="', esc(cta.href), '" target="_blank" rel="noopener noreferrer"',
      ' data-track-id="', esc(cta.id || "hero-cta"), '" data-track-title="', esc(cta.label), '" data-track-section="hero">',
      '<span class="cta-emoji" aria-hidden="true">', esc(cta.emoji || "🎩"), '</span>',
      '<span class="cta-label">', esc(cta.label), '</span>',
      '<span class="cta-chevron" aria-hidden="true">›</span>',
      '</a>',
      '</div>'
    ].join("");
  }

  function badgeHtml(badge) {
    if (!badge) { return ""; }
    return '<span class="card-badge">' + esc(badge) + '</span>';
  }

  function trackAttrs(item, sectionId) {
    return ' data-track-id="' + esc(item.id || item.title || "item") +
      '" data-track-title="' + esc(item.title || "") +
      '" data-track-section="' + esc(sectionId || "") + '"';
  }

  function renderItem(item, sectionId) {
    var type = item.type || "link";
    var tint = "tint-" + (item.tint || "sage");

    if (type === "slot") {
      return [
        '<li class="cell">',
        '<div class="card card-slot" role="note" aria-label="추가 예정">',
        '<span class="slot-plus" aria-hidden="true">＋</span>',
        '<span class="slot-text">추가 예정</span>',
        '</div>',
        '</li>'
      ].join("");
    }

    if (type === "info") {
      var tags = Array.isArray(item.tags) ? item.tags : [];
      var lines = Array.isArray(item.lines) ? item.lines : [];
      return [
        '<li class="cell cell-wide">',
        '<div class="info-card">',
        '<div class="info-head">',
        '<span class="info-emoji" aria-hidden="true">', esc(item.emoji || "🤝"), '</span>',
        '<div>',
        '<p class="info-eyebrow">BRAND &amp; COLLAB</p>',
        '<h3 class="info-title">', esc(item.title), '</h3>',
        '</div>',
        '</div>',
        tags.length ? '<div class="info-tags">' + tags.map(function (t) {
          return '<span class="tag">' + esc(t) + '</span>';
        }).join("") + '</div>' : '',
        '<ul class="info-lines">' + lines.map(function (line) {
          return '<li>' + esc(line) + '</li>';
        }).join("") + '</ul>',
        '<div class="info-cta-row">',
        '<a class="info-cta" href="', esc(item.href || "#"), '" target="_blank" rel="noopener noreferrer"',
        trackAttrs(item, sectionId), '>',
        '<span>', esc(item.ctaLabel || "문의하기"), '</span>',
        '<span class="info-cta-arrow" aria-hidden="true">→</span>',
        '</a>',
        (item.note ? '<span class="info-note">' + esc(item.note) + '</span>' : ''),
        '</div>',
        '</div>',
        '</li>'
      ].join("");
    }

    var isLink = type === "link" && !!item.href;
    var classes = ["card"];
    if (item.wide) { classes.push("card-wide"); }
    if (!isLink) { classes.push("card-static"); }

    var thumb = [
      '<div class="card-thumb ', tint, '">',
      badgeHtml(item.badge),
      '<span class="card-emoji" aria-hidden="true">', esc(item.emoji || "✨"), '</span>',
      '</div>'
    ].join("");

    var meta = [
      '<div class="card-meta">',
      '<span class="tag">', esc(item.tag || "추천"), '</span>',
      isLink ? '<span class="card-arrow" aria-hidden="true">↗</span>' : '<span class="card-dot" aria-hidden="true"></span>',
      '</div>'
    ].join("");

    var body = [
      '<div class="card-body">',
      '<h3 class="card-title">', esc(item.title), '</h3>',
      meta,
      '</div>'
    ].join("");

    if (isLink) {
      return [
        '<li class="cell' + (item.wide ? " cell-wide" : "") + '">',
        '<a class="', classes.join(" "), '" href="', esc(item.href), '" target="_blank" rel="noopener noreferrer"',
        trackAttrs(item, sectionId), '>',
        thumb, body,
        '</a>',
        '</li>'
      ].join("");
    }

    return [
      '<li class="cell' + (item.wide ? " cell-wide" : "") + '">',
      '<div class="', classes.join(" "), '">',
      thumb, body,
      '</div>',
      '</li>'
    ].join("");
  }

  function renderSection(section) {
    var items = Array.isArray(section.items) ? section.items : [];
    return [
      '<section class="section" id="sec-', esc(section.id), '" aria-labelledby="sec-title-', esc(section.id), '">',
      '<div class="section-head">',
      '<h2 class="section-title" id="sec-title-', esc(section.id), '">', esc(section.title), '</h2>',
      (section.subtitle ? '<p class="section-sub">' + esc(section.subtitle) + '</p>' : ''),
      '</div>',
      '<ul class="grid" role="list">',
      items.map(function (item) { return renderItem(item, section.id); }).join(""),
      '</ul>',
      '</section>'
    ].join("");
  }

  function renderSplit() {
    if (typeof SPLIT_BUTTONS === "undefined" || !Array.isArray(SPLIT_BUTTONS) || !SPLIT_BUTTONS.length) {
      return "";
    }
    return [
      '<nav class="split" aria-label="바로가기">',
      SPLIT_BUTTONS.map(function (btn) {
        var theme = btn.theme === "terra" ? "split-terra" : "split-sage";
        return [
          '<a class="split-btn ', theme, '" href="', esc(btn.href), '" target="_blank" rel="noopener noreferrer"',
          ' data-track-id="', esc(btn.id || btn.label), '" data-track-title="', esc(btn.label), '" data-track-section="split">',
          '<span class="split-emoji" aria-hidden="true">', esc(btn.emoji || ""), '</span>',
          '<span class="split-label">', esc(btn.label), '</span>',
          '</a>'
        ].join("");
      }).join(""),
      '</nav>'
    ].join("");
  }

  function renderContent() {
    var host = $("#content");
    if (!host || typeof SECTIONS === "undefined" || !Array.isArray(SECTIONS)) { return; }

    var parts = [];
    SECTIONS.forEach(function (section, index) {
      parts.push(renderSection(section));
      // 2분할 핵심 버튼은 첫 번째 섹션(이번 달 검증 템) 바로 아래에 놓입니다.
      if (index === 0) { parts.push(renderSplit()); }
    });
    host.innerHTML = parts.join("");
  }

  function renderDisclosure() {
    var host = $("#disclosure");
    if (!host) { return; }
    var lines = (typeof DISCLOSURE !== "undefined" && Array.isArray(DISCLOSURE)) ? DISCLOSURE : [];
    host.innerHTML = lines.map(function (line) {
      return '<p class="disclosure-line">' + esc(line) + '</p>';
    }).join("");
  }

  /* ---------- 공개 API (콘솔에서 확인용) ---------- */
  window.EM_PICK = {
    getAttribution: function () { return readJSON(STORAGE.attribution, null); },
    getClicks: function () { return readJSON(STORAGE.clicks, []); },
    getStats: function () {
      var clicks = readJSON(STORAGE.clicks, []);
      var byItem = {};
      (Array.isArray(clicks) ? clicks : []).forEach(function (c) {
        byItem[c.id] = (byItem[c.id] || 0) + 1;
      });
      return {
        attribution: readJSON(STORAGE.attribution, null),
        totalClicks: Array.isArray(clicks) ? clicks.length : 0,
        byItem: byItem,
        clicks: clicks
      };
    },
    clearLocalData: function () {
      try {
        window.localStorage.removeItem(STORAGE.attribution);
        window.localStorage.removeItem(STORAGE.clicks);
      } catch (e) { /* ignore */ }
    }
  };

  /* ---------- 시작 ---------- */
  function init() {
    captureAttribution();   // 유입 UTM → localStorage 기록
    renderProfile();
    renderHeroCta();
    renderContent();
    renderDisclosure();
    initShare();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
