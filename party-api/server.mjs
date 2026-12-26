import { createServer } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const contents = ['신어헬', '신어헬오방', '신어헬오방아어', '오방', '아페(어렴)'];
const capacities = [4, 6, 8, 16];

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function partyDetails({ content, departure, capacity }) {
  const parsed = new Date(departure + ':00Z');
  if (!contents.includes(content) || !capacities.includes(capacity) ||
      typeof departure !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(departure) ||
      !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 16) !== departure) {
    throw new RequestError(400, '콘텐츠, 모집인원, 출발 일시를 확인해 주세요.');
  }
  return { content, departure, capacity };
}

export function applyChange(parties, request) {
  if (!request || typeof request !== 'object') {
    throw new RequestError(400, '요청 형식을 확인해 주세요.');
  }

  if (request.action === 'add') {
    if (typeof request.requestId !== 'string' ||
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(request.requestId ?? '')) {
      throw new RequestError(400, '모집 요청 번호를 확인해 주세요.');
    }
    if (parties.some(party => party.id === request.requestId)) return false;
    if (parties.length >= 200) {
      throw new RequestError(400, '모집은 최대 200개까지 등록할 수 있습니다.');
    }
    const { content, departure, capacity } = partyDetails(request);
    parties.push({
      id: request.requestId,
      version: 1,
      content,
      departure,
      names: Array(capacity).fill('')
    });
    return;
  }

  const index = parties.findIndex(party => party.id === request.id);
  const party = parties[index];
  if (!party || party.version !== request.version) {
    throw new RequestError(409, '다른 사용자가 이 그룹을 변경했습니다. 새로고침 후 다시 시도해 주세요.');
  }

  if (request.action === 'delete') {
    parties.splice(index, 1);
    return;
  }

  if (request.action === 'seat') {
    const { seat, name } = request;
    if (!Number.isInteger(seat) || seat < 0 || seat >= party.names.length ||
        typeof name !== 'string' || name.length > 40 || /[\x00-\x1f\x7f]/.test(name)) {
      throw new RequestError(400, '자리와 닉네임을 확인해 주세요.');
    }
    party.names[seat] = name.trim();
  } else if (request.action === 'edit') {
    const { content, departure, capacity } = partyDetails(request);
    const occupied = party.names.filter(name => name.trim());
    if (capacity < occupied.length) {
      throw new RequestError(400, '현재 참가자 수 이상으로 선택해 주세요.');
    }
    const names = party.names.slice(capacity).some(name => name.trim())
      ? occupied
      : party.names.slice(0, capacity);
    while (names.length < capacity) names.push('');
    Object.assign(party, { content, departure, names });
  } else {
    throw new RequestError(400, '지원하지 않는 요청입니다.');
  }

  party.version += 1;
}

export function makeStore(config, fetchGitHub = fetch) {
  const { repo, branch, token } = config;
  const endpoint = 'https://api.github.com/repos/' + repo + '/contents/data/parties.json';
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'bbiyak-party-api',
    'Content-Type': 'application/json'
  };

  async function read() {
    const response = await fetchGitHub(endpoint + '?ref=' + encodeURIComponent(branch), {
      headers,
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('GitHub read HTTP ' + response.status);

    const { sha, content, encoding } = await response.json();
    const parties = JSON.parse(Buffer.from(content, 'base64').toString('utf8'));
    if (!sha || encoding !== 'base64' || !Array.isArray(parties)) {
      throw new Error('Invalid party file');
    }
    return { parties, sha };
  }

  return {
    read,
    async change(request) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const { parties, sha } = await read();
        if (applyChange(parties, request) === false) return parties;

        const response = await fetchGitHub(endpoint, {
          method: 'PUT',
          headers,
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            branch,
            sha,
            message: 'Update party recruitment',
            content: Buffer.from(JSON.stringify(parties, null, 2) + '\n').toString('base64')
          })
        });

        if (response.ok) return parties;
        if (response.status !== 409 && response.status !== 422) {
          throw new Error('GitHub write HTTP ' + response.status);
        }

        const latest = await read();
        if (latest.sha === sha && response.status === 422) {
          throw new Error('GitHub rejected update');
        }
      }
      throw new RequestError(409, '저장이 겹쳤습니다. 새로고침 후 다시 시도해 주세요.');
    }
  };
}

// 오류제보는 기존 parties.json과 독립된 파일에 저장합니다.
const REPORT_FILE = 'data/error-reports.json';
const REPORT_MAX_BYTES = 700 * 1024;
const reportId = id => typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
function reportText(value, limit, label, multiline = false) {
  if (typeof value !== 'string') throw new RequestError(400, label + '을 확인해 주세요.');
  const text = value.trim();
  const bad = multiline ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/ : /[\x00-\x1f\x7f]/;
  if (!text || text.length > limit || bad.test(text)) throw new RequestError(400, label + '을 확인해 주세요. (최대 ' + limit + '자)');
  return text;
}
function reportAdmin(code, configured) {
  if (typeof configured !== 'string' || configured.length < 8 || configured.length > 128)
    throw new RequestError(503, '관리자 코드가 아직 서버에 설정되지 않았습니다.');
  if (typeof code !== 'string' || code.length > 128 ||
      !timingSafeEqual(createHash('sha256').update(code).digest(), createHash('sha256').update(configured).digest()))
    throw new RequestError(403, '관리자 코드가 일치하지 않습니다.');
}
export function applyReportChange(posts, request, isAdmin = false) {
  if (!request || typeof request !== 'object') throw new RequestError(400, '요청 형식을 확인해 주세요.');
  if (request.action === 'add' || request.action === 'notice') {
    const notice = request.action === 'notice';
    if (notice && !isAdmin) throw new RequestError(403, '관리자만 공지사항을 등록할 수 있습니다.');
    if (!reportId(request.requestId)) throw new RequestError(400, '등록 요청 번호를 확인해 주세요.');
    const nickname = notice ? '관리자' : reportText(request.nickname, 30, '닉네임');
    const title = reportText(request.title, 100, '제목');
    const body = reportText(request.body, 2000, '내용', true);
    if (posts.some(p => p.id === request.requestId)) return false;
    if (posts.length >= 300) throw new RequestError(409, '게시판이 가득 찼습니다. 관리자에게 문의해 주세요.');
    posts.unshift({ id: request.requestId, nickname, title, body, createdAt: new Date().toISOString(), replies: [], comments: [], ...(notice ? { notice: true } : {}) });
    return true;
  }
  if (!['comment', 'reply', 'delete', 'deleteComment', 'deleteReply', 'editNotice'].includes(request.action)) throw new RequestError(400, '지원하지 않는 요청입니다.');
  if (request.action !== 'comment' && !isAdmin) throw new RequestError(403, '관리자만 이용할 수 있습니다.');
  if (!reportId(request.id)) throw new RequestError(400, '게시글 번호를 확인해 주세요.');
  const i = posts.findIndex(p => p.id === request.id);
  if (i < 0) {
    if (request.action === 'delete') return false;
    throw new RequestError(404, '게시글이 삭제되었거나 존재하지 않습니다.');
  }
  if (request.action === 'delete') { posts.splice(i, 1); return true; }
  if (request.action === 'editNotice') {
    const post = posts[i];
    if (post.notice !== true) throw new RequestError(400, '공지사항만 수정할 수 있습니다.');
    if (request.revision !== (post.updatedAt || post.createdAt))
      throw new RequestError(409, '다른 관리자가 공지를 수정했습니다. 창을 닫고 새로고침한 후 다시 시도해 주세요.');
    const title = reportText(request.title, 100, '제목');
    const body = reportText(request.body, 2000, '내용', true);
    if (post.title === title && post.body === body) return false;
    const updatedAt = new Date(Math.max(Date.now(), Date.parse(post.updatedAt || post.createdAt) + 1)).toISOString();
    Object.assign(post, { title, body, updatedAt });
    return true;
  }
  if (request.action === 'deleteReply') {
    if (!reportId(request.replyId)) throw new RequestError(400, '답글 번호를 확인해 주세요.');
    const replies = posts[i].replies;
    const index = replies.findIndex(r => r.id === request.replyId);
    if (index < 0) return false;
    replies.splice(index, 1);
    return true;
  }
  if (request.action === 'comment' || request.action === 'deleteComment') {
    const comments = posts[i].comments ??= [];
    if (request.action === 'deleteComment') {
      if (!reportId(request.commentId)) throw new RequestError(400, '댓글 번호를 확인해 주세요.');
      const index = comments.findIndex(c => c.id === request.commentId);
      if (index < 0) return false;
      comments.splice(index, 1);
      return true;
    }
    if (!reportId(request.requestId)) throw new RequestError(400, '댓글 요청 번호를 확인해 주세요.');
    const nickname = reportText(request.nickname, 30, '닉네임');
    const body = reportText(request.body, 1000, '댓글', true);
    if (comments.some(c => c.id === request.requestId)) return false;
    if (comments.length >= 100) throw new RequestError(409, '게시글당 댓글은 최대 100개까지 등록할 수 있습니다.');
    comments.push({ id: request.requestId, nickname, body, createdAt: new Date().toISOString() });
    return true;
  }
  if (!reportId(request.requestId)) throw new RequestError(400, '답글 요청 번호를 확인해 주세요.');
  const body = reportText(request.body, 2000, '답글', true);
  const replies = posts[i].replies;
  if (replies.some(r => r.id === request.requestId)) return false;
  if (replies.length >= 20) throw new RequestError(409, '게시글당 답글은 최대 20개까지 등록할 수 있습니다.');
  replies.push({ id: request.requestId, body, createdAt: new Date().toISOString() });
  return true;
}

export function makeReportStore(config, fetchGitHub = fetch) {
  const { repo, branch, token } = config;
  const endpoint = 'https://api.github.com/repos/' + repo + '/contents/' + REPORT_FILE;
  const headers = {
    Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'bbiyak-party-api',
    'Content-Type': 'application/json'
  };
  let cached = null, cachedAt = 0, reading = null, generation = 0;
  async function read() {
    const response = await fetchGitHub(endpoint + '?ref=' + encodeURIComponent(branch), { headers, signal: AbortSignal.timeout(10000) });
    // 최초 사용에는 파일이 없을 수 있습니다. 첫 등록 시 생성합니다.
    if (response.status === 404) return { posts: [], sha: null };
    if (!response.ok) throw new Error('GitHub report read HTTP ' + response.status);
    const { sha, content, encoding } = await response.json();
    if (!sha || encoding !== 'base64' || typeof content !== 'string') throw new Error('Invalid report file');
    const posts = JSON.parse(Buffer.from(content, 'base64').toString('utf8'));
    if (!Array.isArray(posts) || posts.some(p => !p || !reportId(p.id) || typeof p.nickname !== 'string' ||
        typeof p.title !== 'string' || typeof p.body !== 'string' || typeof p.createdAt !== 'string' ||
        !Array.isArray(p.replies) || p.replies.some(r => !r || !reportId(r.id) || typeof r.body !== 'string' ||
        typeof r.createdAt !== 'string') || (p.comments !== undefined && (!Array.isArray(p.comments) ||
        p.comments.some(c => !c || !reportId(c.id) || typeof c.nickname !== 'string' ||
        typeof c.body !== 'string' || typeof c.createdAt !== 'string'))))) throw new Error('Invalid report file');
    // Existing records predate comments; keep their original contents.
    for (const post of posts) post.comments ??= [];
    return { posts, sha };
  }
  return {
    async list() {
      if (cached && Date.now() - cachedAt < 5000) return cached;
      if (reading) return reading;
      const start = generation;
      reading = read().then(({ posts }) => {
        if (generation === start) { cached = posts; cachedAt = Date.now(); }
        return posts;
      }).finally(() => { reading = null; });
      return reading;
    },
    async change(request, isAdmin = false) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const { posts, sha } = await read();
        if (applyReportChange(posts, request, isAdmin) === false) return posts;
        // Contents API의 크기 제약보다 작게 유지하여 통째로 읽을 수 있게 합니다.
        const bytes = Buffer.from(JSON.stringify(posts, null, 2) + '\n');
        if (bytes.length > REPORT_MAX_BYTES) throw new RequestError(409, '저장 용량이 가득 찼습니다. 관리자에게 문의해 주세요.');
        const response = await fetchGitHub(endpoint, {
          method: 'PUT', headers, signal: AbortSignal.timeout(10000),
          body: JSON.stringify({ branch, ...(sha ? { sha } : {}), message: 'Update error reports', content: bytes.toString('base64') })
        });
        if (response.ok) { generation++; cached = null; cachedAt = 0; return posts; }
        if (response.status !== 409 && response.status !== 422) throw new Error('GitHub report write HTTP ' + response.status);
        const latest = await read();
        if (response.status === 422 && latest.sha === sha) throw new Error('GitHub rejected report update');
      }
      throw new RequestError(409, '저장이 겹쳤습니다. 새로고침 후 다시 시도해 주세요.');
    }
  };
}

async function readRequest(req, maxSize = 4096) {
  let size = 0;
  const chunks = [];

  for await (const chunk of req) {
    size += chunk.length;
    if (size <= maxSize) chunks.push(chunk);
  }

  if (size > maxSize) throw new RequestError(413, '요청이 너무 큽니다.');

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, '요청을 읽을 수 없습니다.');
  }
}

export function makeServer(config, store = makeStore(config), reports = makeReportStore(config)) {
  // No login: modest global limits protect the shared repository. Never store IPs/codes.
  let postTimes = [], failedAdmin = [];
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Origin');

    if (req.headers.origin === config.origin) {
      res.setHeader('Access-Control-Allow-Origin', config.origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }

    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };

    if (req.url === '/health' && req.method === 'GET') return send(200, { ok: true });
    if (req.url === '/reports') {
      if (req.headers.origin && req.headers.origin !== config.origin)
        return send(403, { error: '허용되지 않은 요청입니다.' });
      if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
      try {
        if (req.method === 'GET') return send(200, { posts: await reports.list() });
        if (req.method !== 'POST') return send(405, { error: '지원하지 않는 요청입니다.' });
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || ''))
          return send(415, { error: 'JSON 요청만 지원합니다.' });
        const request = await readRequest(req, 16384);
        if (!request || typeof request !== 'object') throw new RequestError(400, '요청 형식을 확인해 주세요.');
        const now = Date.now();
        let admin = false;
        if (['add', 'comment'].includes(request.action)) {
          postTimes = postTimes.filter(t => t > now - 60000);
          if (postTimes.length >= 20) throw new RequestError(429, '등록 요청이 많습니다. 잠시 후 다시 시도해 주세요.');
          postTimes.push(now);
        } else if (['notice', 'reply', 'delete', 'deleteComment', 'deleteReply', 'editNotice'].includes(request.action)) {
          failedAdmin = failedAdmin.filter(t => t > now - 300000);
          if (failedAdmin.length >= 12) throw new RequestError(429, '관리자 인증 시도가 많습니다. 5분 후 다시 시도해 주세요.');
          try { reportAdmin(request.adminCode, config.reportAdminCode); admin = true; }
          catch (error) { if (error.status === 403) failedAdmin.push(now); throw error; }
        } else throw new RequestError(400, '지원하지 않는 요청입니다.');
        // Do not send the administrator code to the persistence layer.
        const { adminCode, ...change } = request;
        return send(200, { posts: await reports.change(change, admin) });
      } catch (error) {
        if (error instanceof RequestError) return send(error.status, { error: error.message });
        console.error('Error report API:', error.message);
        return send(502, { error: '게시판 저장소에 연결할 수 없습니다. 새로고침으로 저장 상태를 확인해 주세요.' });
      }
    }
    if (req.url !== '/parties') return send(404, { error: '주소를 확인해 주세요.' });

    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }

    try {
      if (req.method === 'GET') return send(200, { parties: (await store.read()).parties });
      if (req.method !== 'POST') return send(405, { error: '지원하지 않는 요청입니다.' });

      return send(200, { parties: await store.change(await readRequest(req)) });
    } catch (error) {
      if (error instanceof RequestError) return send(error.status, { error: error.message });

      console.error(error.message);
      return send(502, {
        error: 'GitHub 저장소에 연결할 수 없습니다. 새로고침으로 저장 상태를 확인해 주세요.'
      });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = {
    repo: process.env.PARTY_REPO || 'bbiyakculb/bbiyak',
    branch: process.env.PARTY_BRANCH || 'party-data',
    origin: process.env.PARTY_ORIGIN || 'https://bbiyakculb.github.io',
    reportAdminCode: process.env.REPORT_ADMIN_CODE,
    token: process.env.GITHUB_TOKEN
  };

  if (!/^[\w.-]+\/[\w.-]+$/.test(config.repo) || !config.token) {
    throw new Error('Set a valid PARTY_REPO and GITHUB_TOKEN.');
  }

  const server = makeServer(config);
  server.requestTimeout = 15000;
  server.listen(Number(process.env.PORT || 8000), '0.0.0.0');
}
