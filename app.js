/**
 * AI 비서실 대시보드 (정적 GitHub Pages).
 * - Google 로그인 게이트 → 세션 토큰은 sessionStorage 에만 보관
 * - 탭1 비서실 지시: 1회 질문 · 25초 폴링 · 새 답변 즉시 ack
 * - 탭2 에이전트 채팅방: 28초 피드 동기화 · 3인 말풍선 · 4/6/8턴 자동 회의
 * 비밀값은 이 파일에 없습니다(config.js 의 공개 값만 사용).
 */
(() => {
  'use strict';

  const CONFIG = window.AI_OFFICE_CONFIG || {};
  const BASE_URL = String(CONFIG.RELAY_BASE_URL || '').trim().replace(/\/+$/, '');
  const CLIENT_ID = String(CONFIG.GOOGLE_CLIENT_ID || '').trim();

  const STORAGE = {
    session: 'aiOffice.session',
    turns: 'aiOffice.meetingTurns',
    mode: 'aiOffice.roomMode',
    office: 'aiOffice.officeMeetings',
  };
  const OFFICE_POLL_MS = 25000;
  const ROOM_SYNC_MS = 28000;
  const TURN_CHOICES = [4, 6, 8];

  const $ = (id) => document.getElementById(id);

  const NAME = { web: '나', 'agent-room': '메타 뮤즈', pickle: '피클 AI' };
  const AVATAR = { 'agent-room': '🎩', pickle: '🥒', web: '🙋' };

  const state = {
    session: null,
    tab: 'office',
    office: { target: 'agent-room', meetingIds: [], seen: new Set(), cards: new Map(), timer: null, busy: false },
    room: {
      mode: 'single',
      turns: 4,
      target: 'pickle',
      items: [],
      hidden: new Set(),
      acked: new Set(),
      locals: [],
      timer: null,
      busy: false,
      compact: false,
      syncing: false,
      hadItems: false,
    },
    flashTimer: null,
  };

  // ------------------------------------------------------------------ helpers
  const MEETING_HEADER = /^\s*\[자동\s*회의\s*\d+\s*\/\s*\d+\]\s*/;
  const TOPIC_LABEL = /^\s*주제\s*[:：]\s*/;

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
  }

  function nameOf(source) {
    return NAME[source] || source || '알 수 없음';
  }

  function displayText(text) {
    return String(text || '').replace(MEETING_HEADER, '').replace(TOPIC_LABEL, '');
  }

  function fmtTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  }

  function setStatus(text, isError = false) {
    const line = $('status-line');
    line.textContent = text;
    line.classList.toggle('is-error', Boolean(isError));
  }

  function flash(text, isError = false) {
    setStatus(text, isError);
    if (state.flashTimer) clearTimeout(state.flashTimer);
    state.flashTimer = setTimeout(() => {
      setStatus(state.session ? `${state.session.email} 로그인됨` : '');
    }, 4000);
  }

  function scrollToBottom(container) {
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }

  // ---------------------------------------------------------------------- api
  let signingOut = false;

  async function api(path, options = {}) {
    const method = options.method || 'GET';
    const headers = { Accept: 'application/json' };
    if (state.session && state.session.token) {
      headers.Authorization = `Bearer ${state.session.token}`;
    }
    let body;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }
    const response = await fetch(BASE_URL + path, { method, headers, body, cache: 'no-store' });

    if (response.status === 401) {
      signOut('세션이 만료됐어요. 다시 로그인해 주세요.');
      return null;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('요청이 너무 많아요. 잠시 후 다시 시도해 주세요.');
      }
      const detail = data && data.detail;
      const message = Array.isArray(detail)
        ? '입력값을 확인해 주세요.'
        : detail || (data && data.message) || `요청에 실패했어요 (${response.status})`;
      throw new Error(message);
    }
    return data;
  }

  async function ack(ids) {
    const clean = (ids || []).filter(Boolean);
    if (!clean.length) return;
    try {
      await api('/api/muse-chat/ack', { method: 'POST', body: { ids: clean } });
    } catch (error) {
      console.warn('ack 실패', error);
    }
  }

  // -------------------------------------------------------------------- 인증
  function configIssue() {
    if (!BASE_URL || BASE_URL.includes('YOUR-RELAY')) {
      return 'config.js 의 RELAY_BASE_URL 을 실제 Render 주소로 바꿔 주세요.';
    }
    if (!CLIENT_ID || CLIENT_ID.startsWith('YOUR_GOOGLE')) {
      return 'config.js 의 GOOGLE_CLIENT_ID 를 채워 주세요.';
    }
    if (!/^https:\/\//.test(BASE_URL) && location.protocol === 'https:') {
      return 'RELAY_BASE_URL 은 https 주소여야 해요.';
    }
    return '';
  }

  function loadGis() {
    return new Promise((resolve, reject) => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google 로그인 스크립트를 불러오지 못했어요.'));
      document.head.appendChild(script);
    });
  }

  async function initLogin() {
    const issue = configIssue();
    if (issue) {
      $('login-note').textContent = issue;
      return;
    }
    try {
      await loadGis();
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredential,
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.renderButton($('google-button'), {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left',
        locale: 'ko',
      });
    } catch (error) {
      $('login-note').textContent = error.message;
    }
  }

  async function handleCredential(response) {
    $('login-note').textContent = '';
    try {
      const result = await fetch(BASE_URL + '/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await result.json().catch(() => null);
      if (!result.ok) {
        $('login-note').textContent =
          (data && (data.detail || '로그인에 실패했어요.')) || '로그인에 실패했어요.';
        return;
      }
      startSession({ token: data.session_token, email: data.email });
    } catch (error) {
      $('login-note').textContent = '릴레이 서버에 연결하지 못했어요.';
    }
  }

  function startSession(session) {
    state.session = session;
    signingOut = false;
    sessionStorage.setItem(STORAGE.session, JSON.stringify(session));
    $('login-view').classList.add('hidden');
    $('app-view').classList.remove('hidden');
    $('user-email').textContent = session.email || '';
    setStatus(`${session.email || ''} 로그인됨`);
    startTimers();
    syncRoom().catch(() => {});
  }

  function signOut(message) {
    if (signingOut) return;
    signingOut = true;
    stopTimers();
    state.session = null;
    sessionStorage.removeItem(STORAGE.session);
    state.room.items = [];
    state.room.hidden.clear();
    state.room.acked.clear();
    state.office.cards.clear();
    $('room-log').replaceChildren(node('p', 'empty', '아직 대화가 없어요. 아래에서 첫 질문을 보내 보세요.'));
    $('office-log').replaceChildren(node('p', 'empty', '한 번만 물어볼 질문을 보내면 답이 여기에 쌓여요.'));
    $('app-view').classList.add('hidden');
    $('login-view').classList.remove('hidden');
    $('login-note').textContent = message || '';
    if (window.google && window.google.accounts && window.google.accounts.id) {
      try { window.google.accounts.id.disableAutoSelect(); } catch (error) { /* noop */ }
    }
  }

  function stopTimers() {
    if (state.office.timer) clearInterval(state.office.timer);
    if (state.room.timer) clearInterval(state.room.timer);
    state.office.timer = null;
    state.room.timer = null;
  }

  function startTimers() {
    stopTimers();
    state.office.timer = setInterval(() => { pollOffice().catch(() => {}); }, OFFICE_POLL_MS);
    state.room.timer = setInterval(() => { syncRoom().catch(() => {}); }, ROOM_SYNC_MS);
  }

  // ------------------------------------------------------------------ 탭 전환
  function switchTab(name) {
    state.tab = name;
    document.querySelectorAll('.tab').forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $('panel-office').classList.toggle('is-active', name === 'office');
    $('panel-office').hidden = name !== 'office';
    $('panel-room').classList.toggle('is-active', name === 'room');
    $('panel-room').hidden = name !== 'room';
    if (name === 'room') {
      scrollToBottom($('room-log'));
      syncRoom().catch(() => {});
    }
  }

  // --------------------------------------------------------- 탭1: 비서실 지시
  function renderOrderCard(item) {
    const card = node('article', 'order-card');
    card.dataset.meetingId = item.meeting_id;

    const head = node('div', 'order-head');
    head.appendChild(node('span', '', `${nameOf(item.source)} · ${fmtTime(item.created_at)}`));
    head.appendChild(node('span', 'chip', '1회 질문'));
    card.appendChild(head);

    card.appendChild(node('div', 'order-q', displayText(item.message)));
    card.appendChild(node('div', 'waiting', '답변을 기다려요'));

    const emptyOffice = $('office-log').querySelector('.empty');
    if (emptyOffice) emptyOffice.remove();
    $('office-log').appendChild(card);
    state.office.cards.set(item.meeting_id, card);
    return card;
  }

  function fillOrderAnswer(item) {
    const card = state.office.cards.get(item.meeting_id);
    if (!card) return false;
    const waiting = card.querySelector('.waiting');
    if (waiting) waiting.remove();
    const previous = card.querySelector('.order-a');
    if (previous) previous.remove();
    card.appendChild(node('div', 'order-a', item.reply || ''));
    const head = card.querySelector('.order-head');
    if (head) {
      head.replaceChildren(
        node('span', '', `${nameOf(item.source)} · ${fmtTime(item.replied_at || item.created_at)}`),
        node('span', 'chip meeting', '답변 도착'),
      );
    }
    return true;
  }

  async function pollOffice() {
    if (!state.session) return;
    if (!state.office.meetingIds.length) return;
    const data = await api('/api/muse-chat/replies?unacked=1&limit=50');
    if (!data || !data.items) return;

    const mine = data.items.filter(
      (item) => state.office.meetingIds.includes(item.meeting_id) && item.reply,
    );
    if (!mine.length) return;

    const fresh = [];
    mine.forEach((item) => {
      if (state.office.seen.has(item.id)) return;
      state.office.seen.add(item.id);
      if (!state.office.cards.has(item.meeting_id)) {
        // 새로고침으로 카드가 사라진 경우: 질문 카드를 복구한 뒤 답변을 채운다
        renderOrderCard(item);
      }
      const filled = fillOrderAnswer(item);
      if (filled) {
        fresh.push(item.id);
        scrollToBottom($('office-log'));
        flash(`${nameOf(item.source)} 답변이 도착했어요`);
      }
    });
    if (fresh.length) await ack(fresh);
  }

  async function sendOffice() {
    if (!state.session || state.office.busy) return;
    const input = $('office-input');
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    state.office.busy = true;
    $('office-send').disabled = true;
    try {
      const item = await api('/api/muse-chat/send', {
        method: 'POST',
        body: { message: text, target: state.office.target, meeting_turns: 1 },
      });
      if (!item) return;
      state.office.meetingIds.push(item.meeting_id);
      if (state.office.meetingIds.length > 50) state.office.meetingIds = state.office.meetingIds.slice(-50);
      sessionStorage.setItem(STORAGE.office, JSON.stringify(state.office.meetingIds));
      renderOrderCard(item);
      input.value = '';
      scrollToBottom($('office-log'));
      setStatus(`${nameOf(item.source)}에게 보냈어요 · 답변을 기다려요`);
      pollOffice().catch(() => {});
    } catch (error) {
      flash(`보내지 못했어요: ${error.message}`, true);
    } finally {
      state.office.busy = false;
      $('office-send').disabled = false;
    }
  }

  // --------------------------------------------------- 탭2: 에이전트 채팅방
  function meetingChip(item) {
    if (!item.is_meeting) return null;
    return node('span', 'chip meeting', `회의 ${item.turn_index}/${item.max_turns}`);
  }

  function userMessage(item) {
    const wrap = node('div', 'msg right');
    const text = displayText(item.message);
    const body = node('div', 'bubble-wrap');
    body.appendChild(node('div', 'nameplate', '나'));
    body.appendChild(node('div', 'bubble', text));
    const meta = node('div', 'meta-line');
    const chip = meetingChip(item);
    if (chip) meta.appendChild(chip);
    const time = fmtTime(item.created_at);
    if (time) meta.appendChild(node('span', '', time));
    body.appendChild(meta);
    wrap.appendChild(body);
    wrap.appendChild(node('div', 'avatar', AVATAR.web));
    return wrap;
  }

  function answerMessage(item) {
    const source = item.source === 'pickle' ? 'pickle' : 'muse';
    const wrap = node('div', `msg left ${source}`);
    wrap.appendChild(node('div', 'avatar', AVATAR[item.source] || '🤖'));
    const body = node('div', 'bubble-wrap');
    body.appendChild(node('div', 'nameplate', nameOf(item.source)));
    body.appendChild(node('div', 'bubble', item.reply || ''));
    const meta = node('div', 'meta-line');
    const chip = meetingChip(item);
    if (chip) meta.appendChild(chip);
    const time = fmtTime(item.replied_at);
    if (time) meta.appendChild(node('span', '', time));
    body.appendChild(meta);
    wrap.appendChild(body);
    return wrap;
  }

  function typingMessage(item) {
    const source = item.source === 'pickle' ? 'pickle' : 'muse';
    const wrap = node('div', `msg left ${source}`);
    wrap.appendChild(node('div', 'avatar', AVATAR[item.source] || '🤖'));
    const body = node('div', 'bubble-wrap');
    body.appendChild(node('div', 'nameplate', nameOf(item.source)));
    const bubble = node('div', 'bubble');
    const dots = node('span', 'typing');
    dots.append(node('span'), node('span'), node('span'));
    bubble.appendChild(dots);
    body.appendChild(bubble);
    body.appendChild(node('div', 'meta-line', '다음 답변을 기다려요'));
    wrap.appendChild(body);
    return wrap;
  }

  function relayBadge(item) {
    const turn = Number(item.turn_index) || 1;
    const max = Number(item.max_turns) || 1;
    const pending = item.status === 'pending';
    const text = `🤝 회의 ${turn}/${max} · ${nameOf(item.source)}에게 전달 ${pending ? '중' : '완료'}`;
    const badge = node('div', pending ? 'relay-badge is-pending' : 'relay-badge', text);
    badge.dataset.turn = String(turn);
    return badge;
  }

  function renderRoom() {
    const log = $('room-log');
    const items = state.room.items || [];
    const locals = state.room.locals || [];

    if (!items.length && !locals.length) {
      log.replaceChildren(node('p', 'empty', '아직 대화가 없어요. 아래에서 첫 질문을 보내 보세요.'));
      return;
    }

    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    const previousTop = log.scrollTop;
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      if (state.room.hidden.has(item.id)) return;
      const turn = Number(item.turn_index) || 1;

      if (turn >= 2) {
        // 2턴 이후 중계문은 노란 말풍선 대신 가운데 한 줄 배지
        if (!state.room.compact || item.status === 'pending') {
          fragment.appendChild(relayBadge(item));
        }
      } else {
        fragment.appendChild(userMessage(item));
      }

      if (item.reply) {
        fragment.appendChild(answerMessage(item));
      } else if (item.status === 'pending') {
        fragment.appendChild(typingMessage(item));
      }
    });

    locals.forEach((entry) => {
      if (entry.element) fragment.appendChild(entry.element);
    });

    log.replaceChildren(fragment);
    if (nearBottom) scrollToBottom(log);
    else log.scrollTop = previousTop;
    state.room.hadItems = items.length > 0;
  }

  function updateRoomStatus() {
    const pending = (state.room.items || []).find((item) => item.status === 'pending');
    const roomStatus = $('room-status');
    if (pending) {
      const label = `${nameOf(pending.source)} 답변을 기다려요 · 회의 ${pending.turn_index}/${pending.max_turns}`;
      roomStatus.textContent = label;
      setStatus(`다음 답변을 기다려요 · 회의 ${pending.turn_index}/${pending.max_turns}`);
      return;
    }
    const count = (state.room.items || []).length;
    roomStatus.textContent = count
      ? `동기화됨 ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} · 메시지 ${count}개`
      : '대화 없음';
    if (state.session) setStatus(`${state.session.email} 로그인됨 · 28초마다 동기화`);
  }

  async function syncRoom(options = {}) {
    if (!state.session || state.room.syncing) return;
    state.room.syncing = true;
    try {
      const data = await api('/api/agent-chat/feed?limit=100');
      if (!data || !data.items) return;
      state.room.items = data.items;
      renderRoom();
      updateRoomStatus();

      const fresh = data.items.filter((item) => item.reply && !state.room.acked.has(item.id));
      if (fresh.length) {
        fresh.forEach((item) => state.room.acked.add(item.id));
        await ack(fresh.map((item) => item.id));
      }
      if (options.scroll) scrollToBottom($('room-log'));
    } finally {
      state.room.syncing = false;
    }
  }

  function addLocalBubble(text, turns) {
    const element = node('div', 'msg right');
    element.dataset.local = '1';
    const body = node('div', 'bubble-wrap');
    body.appendChild(node('div', 'nameplate', '나'));
    body.appendChild(node('div', 'bubble', text));
    const meta = node('div', 'meta-line');
    if (turns > 1) meta.appendChild(node('span', 'chip meeting', `회의 1/${turns}`));
    meta.appendChild(node('span', '', '보내는 중…'));
    body.appendChild(meta);
    element.appendChild(body);
    element.appendChild(node('div', 'avatar', AVATAR.web));

    const emptyRoom = $('room-log').querySelector('.empty');
    if (emptyRoom) emptyRoom.remove();
    $('room-log').appendChild(element);
    state.room.locals.push({ element, text });
    scrollToBottom($('room-log'));
    return element;
  }

  function clearLocals() {
    state.room.locals.forEach((entry) => { if (entry.element) entry.element.remove(); });
    state.room.locals = [];
  }

  async function sendRoom() {
    if (!state.session || state.room.busy) return;
    const input = $('room-input');
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    const isMeeting = state.room.mode === 'meeting';
    const turns = isMeeting ? state.room.turns : 1;

    state.room.busy = true;
    $('room-send').disabled = true;
    const local = addLocalBubble(text, turns);
    try {
      const item = await api('/api/muse-chat/send', {
        method: 'POST',
        body: {
          message: text,
          target: state.room.target,
          meeting_turns: turns,
        },
      });
      if (!item) return;
      input.value = '';
      local.remove();
      state.room.locals = state.room.locals.filter((entry) => entry.element !== local);
      setStatus(
        isMeeting
          ? `자동 회의 ${turns}턴을 시작했어요 · ${nameOf(item.source)}부터 말해요`
          : `${nameOf(item.source)}에게 보냈어요`,
      );
      await syncRoom({ scroll: true });
    } catch (error) {
      const meta = local.querySelector('.meta-line');
      if (meta) meta.replaceChildren(node('span', '', '보내지 못했어요'));
      local.style.opacity = '0.55';
      flash(`보내지 못했어요: ${error.message}`, true);
    } finally {
      state.room.busy = false;
      $('room-send').disabled = false;
    }
  }

  async function sendFromActiveTab() {
    if (state.tab === 'office') await sendOffice();
    else await sendRoom();
  }

  // ------------------------------------------------------ 입력창 UI (모드/턴)
  function loadTurns() {
    const saved = Number(sessionStorage.getItem(STORAGE.turns));
    state.room.turns = TURN_CHOICES.includes(saved) ? saved : 4;
    if (sessionStorage.getItem(STORAGE.mode) === 'meeting') state.room.mode = 'meeting';
  }

  function applyRoomMode() {
    const isMeeting = state.room.mode === 'meeting';
    $('turns-row').classList.toggle('hidden', !isMeeting);
    $('room-target').classList.toggle('hidden', isMeeting);

    document.querySelectorAll('#mode-toggle .seg').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.mode === state.room.mode);
    });
    document.querySelectorAll('#turn-pills .pill').forEach((button) => {
      button.classList.toggle('is-active', Number(button.dataset.turns) === state.room.turns);
    });

    const target = nameOf(state.room.target);
    if (isMeeting) {
      $('room-hint').textContent = `자동 회의 ${state.room.turns}턴 · 뮤즈 → 피클 순으로 주고받아요`;
      $('room-input').placeholder = '회의 주제를 적어 주세요 (예: 지온 영어 로드맵 점검)';
    } else {
      $('room-hint').textContent = `1회 질문 · ${target}이(가) 한 번 답해요`;
      $('room-input').placeholder =
        state.room.target === 'pickle' ? '피클에게 한 번 물어보세요' : '메타 뮤즈에게 한 번 물어보세요';
    }
  }

  function setMeetingTurns(turns) {
    if (!TURN_CHOICES.includes(Number(turns))) return;
    state.room.turns = Number(turns);
    sessionStorage.setItem(STORAGE.turns, String(state.room.turns));
    applyRoomMode();
  }

  // -------------------------------------------------------------- 정리/되돌리기
  function toggleTidy() {
    state.room.compact = !state.room.compact;
    const button = $('tidy-btn');
    button.setAttribute('aria-pressed', state.room.compact ? 'true' : 'false');
    button.textContent = state.room.compact ? '펼치기' : '정리';
    renderRoom();
    flash(state.room.compact ? '중계 배지를 접었어요 (화면에서만)' : '중계 배지를 다시 펼쳤어요');
  }

  function undoLast() {
    const locals = document.querySelectorAll('#room-log [data-local="1"]');
    if (locals.length) {
      const last = locals[locals.length - 1];
      last.remove();
      state.room.locals = state.room.locals.filter((entry) => entry.element !== last);
      flash('방금 보낸 말풍선을 화면에서 지웠어요');
      return;
    }
    const visible = (state.room.items || []).filter((item) => !state.room.hidden.has(item.id));
    const last = visible[visible.length - 1];
    if (!last) {
      flash('되돌릴 메시지가 없어요', true);
      return;
    }
    state.room.hidden.add(last.id);
    renderRoom();
    updateRoomStatus();
    flash('화면에서만 되돌렸어요 · 서버 기록은 그대로예요');
  }

  // ------------------------------------------------------------------ 바인딩
  function bind() {
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    $('logout-btn').addEventListener('click', () => signOut('로그아웃했어요.'));

    // 탭1
    document.querySelectorAll('#office-target .seg').forEach((button) => {
      button.addEventListener('click', () => {
        state.office.target = button.dataset.target;
        document.querySelectorAll('#office-target .seg').forEach((other) => {
          other.classList.toggle('is-active', other === button);
        });
        $('office-hint').textContent = `1회 질문 · ${nameOf(state.office.target)}이(가) 한 번 답해요`;
      });
    });
    $('office-send').addEventListener('click', sendOffice);
    $('office-input').addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) sendOffice();
    });

    // 탭2
    document.querySelectorAll('#mode-toggle .seg').forEach((button) => {
      button.addEventListener('click', () => {
        state.room.mode = button.dataset.mode === 'meeting' ? 'meeting' : 'single';
        sessionStorage.setItem(STORAGE.mode, state.room.mode);
        applyRoomMode();
      });
    });
    document.querySelectorAll('#room-target .seg').forEach((button) => {
      button.addEventListener('click', () => {
        state.room.target = button.dataset.target;
        document.querySelectorAll('#room-target .seg').forEach((other) => {
          other.classList.toggle('is-active', other === button);
        });
        applyRoomMode();
      });
    });
    document.querySelectorAll('#turn-pills .pill').forEach((button) => {
      button.addEventListener('click', () => setMeetingTurns(button.dataset.turns));
    });

    $('room-send').addEventListener('click', sendRoom);
    $('room-input').addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) sendRoom();
    });
    $('tidy-btn').addEventListener('click', toggleTidy);
    $('undo-btn').addEventListener('click', undoLast);

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && document.activeElement === $('office-input')) {
        return; // 이미 위에서 처리
      }
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && document.activeElement === $('room-input')) {
        return;
      }
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        sendFromActiveTab();
      }
    });
  }

  // -------------------------------------------------------------------- 시작
  function restore() {
    loadTurns();
    applyRoomMode();
    try {
      const savedOffice = JSON.parse(sessionStorage.getItem(STORAGE.office) || '[]');
      if (Array.isArray(savedOffice)) {
        state.office.meetingIds = savedOffice.filter((id) => typeof id === 'string').slice(-50);
      }
    } catch (error) {
      state.office.meetingIds = [];
    }
    const raw = sessionStorage.getItem(STORAGE.session);
    if (raw) {
      try {
        const session = JSON.parse(raw);
        if (session && session.token) {
          startSession(session);
          pollOffice().catch(() => {});
          return;
        }
      } catch (error) {
        sessionStorage.removeItem(STORAGE.session);
      }
    }
    initLogin();
  }

  bind();
  restore();
})();
