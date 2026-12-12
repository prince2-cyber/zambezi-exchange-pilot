'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('./lib/store');
const { createSeed } = require('./lib/seed');
const mail = require('./lib/mail');

// Optional .env file next to this one. Values already in the environment win.
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch (err) {
  // No .env file: the app runs without email.
}

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:4321';

const PORT = Number(process.env.PORT || 4173);
const HOST = '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_COOKIE = 'ze_session';
const SESSION_DAYS = 7;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

store.init(createSeed);

/* ---------- helpers ---------- */

function nowIso() {
  return new Date().toISOString();
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return 's1$' + salt + '$' + derived;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const derived = crypto.scryptSync(password, parts[1], 32).toString('hex');
  const a = Buffer.from(derived, 'hex');
  const b = Buffer.from(parts[2], 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function parseCookies(header) {
  const out = {};
  (header || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function send(res, status, payload, headers) {
  const body = JSON.stringify(payload);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  }, headers || {}));
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function str(value, max) {
  if (value === undefined || value === null) return '';
  const s = String(value).trim();
  return max ? s.slice(0, max) : s;
}

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function dateOnly(value) {
  const s = str(value, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function money(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

/* ---------- session ---------- */

function currentUser(req) {
  const db = store.data();
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  if (Date.parse(session.expiresAt) < Date.now()) {
    delete db.sessions[token];
    store.save();
    return null;
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return user;
}

function publicUser(user) {
  const db = store.data();
  const business = db.businesses.find((b) => b.id === user.businessId) || null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.title || '',
    businessId: user.businessId,
    business: business ? publicBusiness(business, true, user) : null,
  };
}

// A business that joined but is not verified yet may not see partner contacts.
function viewerCanSeeContacts(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const business = store.data().businesses.find((b) => b.id === user.businessId);
  return !!business && business.verification.status === 'verified';
}

function publicBusiness(business, includePrivate, viewer) {
  const db = store.data();
  const out = {
    id: business.id,
    name: business.name,
    category: business.category,
    town: business.town,
    areas: business.areas || [],
    about: business.about,
    website: business.website,
    verification: business.verification,
    services: business.services || [],
    createdAt: business.createdAt,
  };
  // Contact details are shared only with verified members of the network.
  const contactsVisible = includePrivate || viewerCanSeeContacts(viewer);
  out.contactsVisible = contactsVisible;
  out.phone = contactsVisible ? business.phone : null;
  out.email = contactsVisible ? business.email : null;
  if (includePrivate) {
    out.ztaNumber = business.ztaNumber;
    out.inviteCode = business.inviteCode || null;
  } else {
    out.ztaNumber = business.verification.status === 'verified' ? business.ztaNumber : null;
  }
  return out;
}

function startSession(db, user) {
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = {
    userId: user.id,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(),
  };
  store.save();
  return token;
}

function sessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}

function inviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n) =>
    Array.from({ length: n }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  return 'ZE-' + pick(4) + '-' + pick(4);
}

function requireUser(ctx) {
  if (!ctx.user) {
    send(ctx.res, 401, { error: 'Sign in to continue.' });
    return false;
  }
  return true;
}

function requireVerified(ctx) {
  if (!requireUser(ctx)) return false;
  const db = store.data();
  const business = db.businesses.find((b) => b.id === ctx.user.businessId);
  if (!business || business.verification.status !== 'verified') {
    send(ctx.res, 403, {
      error: 'Your business must be verified before you can trade on the network. The pilot team checks new profiles within two working days.',
    });
    return false;
  }
  return true;
}

function requireAdmin(ctx) {
  if (!requireUser(ctx)) return false;
  if (ctx.user.role !== 'admin') {
    send(ctx.res, 403, { error: 'Only the pilot team can do this.' });
    return false;
  }
  return true;
}

/* ---------- expiry sweep ---------- */

// A request never stays "requested" after its listing expired, and a listing
// closes when its last date has passed.
function sweep() {
  const db = store.data();
  const today = new Date().toISOString().slice(0, 10);
  let changed = false;
  db.capacity.forEach((cap) => {
    if (cap.status === 'posted' && cap.expiresAt && cap.expiresAt < today) {
      cap.status = 'closed';
      changed = true;
    }
  });
  db.requests.forEach((req) => {
    if (req.status !== 'requested') return;
    const cap = db.capacity.find((c) => c.id === req.capacityId);
    if (!cap) return;
    if (cap.expiresAt && cap.expiresAt < today) {
      req.status = 'expired';
      req.decidedAt = nowIso();
      changed = true;
    }
  });
  if (changed) store.save();
}

/* ---------- serialisation ---------- */

function businessName(id) {
  const b = store.data().businesses.find((x) => x.id === id);
  return b ? b.name : 'Unknown business';
}

function businessSummary(id) {
  const b = store.data().businesses.find((x) => x.id === id);
  if (!b) return { id, name: 'Unknown business', verified: false };
  return {
    id: b.id,
    name: b.name,
    category: b.category,
    town: b.town,
    verified: b.verification.status === 'verified',
    verifiedAt: b.verification.verifiedAt,
  };
}

function opportunityView(op, viewerBusinessId) {
  const db = store.data();
  const responses = db.responses.filter((r) => r.opportunityId === op.id);
  const mine = responses.filter((r) => r.businessId === viewerBusinessId);
  const isOwner = op.businessId === viewerBusinessId;
  return {
    id: op.id,
    title: op.title,
    category: op.category,
    need: op.need,
    areas: op.areas || [],
    dateFrom: op.dateFrom,
    dateTo: op.dateTo,
    pax: op.pax,
    status: op.status,
    createdAt: op.createdAt,
    owner: businessSummary(op.businessId),
    isOwner,
    responseCount: responses.length,
    myResponse: mine[0] ? responseView(mine[0], viewerBusinessId) : null,
    responses: isOwner ? responses.map((r) => responseView(r, viewerBusinessId)) : [],
  };
}

function responseView(r, viewerBusinessId) {
  const isMine = r.businessId === viewerBusinessId;
  return {
    id: r.id,
    opportunityId: r.opportunityId,
    business: businessSummary(r.businessId),
    isMine,
    message: r.message,
    ratePerPerson: r.ratePerPerson,
    status: r.status,
    createdAt: r.createdAt,
  };
}

function capacityView(cap, viewerBusinessId) {
  const db = store.data();
  const isOwner = cap.businessId === viewerBusinessId;
  const requests = db.requests.filter((r) => r.capacityId === cap.id);
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: cap.id,
    title: cap.title,
    service: cap.service,
    dateFrom: cap.dateFrom,
    dateTo: cap.dateTo,
    seats: cap.seats,
    partnerRate: cap.partnerRate,
    publicRate: cap.publicRate,
    notes: cap.notes,
    expiresAt: cap.expiresAt,
    status: cap.status,
    createdAt: cap.createdAt,
    supplier: businessSummary(cap.businessId),
    isOwner,
    expired: Boolean(cap.expiresAt && cap.expiresAt < today),
    requestCount: requests.length,
    confirmedCount: requests.filter((r) => r.status === 'confirmed' || r.status === 'fulfilled').length,
    myRequest: requests.find((r) => r.businessId === viewerBusinessId)
      ? requestView(requests.find((r) => r.businessId === viewerBusinessId), viewerBusinessId)
      : null,
    requests: isOwner ? requests.map((r) => requestView(r, viewerBusinessId)) : [],
  };
}

function requestView(r, viewerBusinessId) {
  const cap = store.data().capacity.find((c) => c.id === r.capacityId);
  return {
    id: r.id,
    capacityId: r.capacityId,
    capacityTitle: cap ? cap.title : 'Listing removed',
    partnerRate: cap ? cap.partnerRate : null,
    business: businessSummary(r.businessId),
    isMine: r.businessId === viewerBusinessId,
    pax: r.pax,
    notes: r.notes,
    status: r.status,
    createdAt: r.createdAt,
    decidedAt: r.decidedAt,
    value: cap ? money(cap.partnerRate * r.pax) : 0,
  };
}

/* ---------- routes ---------- */

const routes = [];

function route(method, pattern, handler) {
  routes.push({ method, pattern, handler });
}

route('POST', '/api/auth/login', async (ctx) => {
  const db = store.data();
  const email = str(ctx.body.email, 120).toLowerCase();
  const password = String(ctx.body.password || '');
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return send(ctx.res, 401, { error: 'That email and password do not match.' });
  }
  const token = startSession(db, user);
  store.audit(user.id, user.businessId, 'sign-in', user.email);
  send(ctx.res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(token) });
});

// A new business joins only with an invite code from the pilot team. The
// account is created straight away, but it stays unverified until the team
// checks the licence and contacts, so it cannot post or request anything yet.
route('POST', '/api/auth/register', async (ctx) => {
  const db = store.data();
  const body = ctx.body || {};
  const code = str(body.code, 40).toUpperCase().replace(/\s+/g, '');
  const invite = db.invites.find((i) => i.code === code);
  if (!invite) return send(ctx.res, 400, { error: 'That invite code is not valid. Check the code on your invitation.' });
  if (invite.revokedAt) return send(ctx.res, 400, { error: 'That invite code was withdrawn. Ask the pilot team for a new one.' });
  if (invite.usedAt) return send(ctx.res, 400, { error: 'That invite code is already used. Ask the pilot team for a new code.' });

  const businessName = str(body.businessName, 80);
  const contactName = str(body.contactName, 60);
  const email = str(body.email, 120).toLowerCase();
  const password = String(body.password || '');
  const category = str(body.category, 60);
  const town = str(body.town, 60) || 'Victoria Falls';
  const ztaNumber = str(body.ztaNumber, 40);

  if (businessName.length < 2) return send(ctx.res, 400, { error: 'Enter your business name.' });
  if (contactName.length < 2) return send(ctx.res, 400, { error: 'Enter your own name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(ctx.res, 400, { error: 'Enter a valid work email.' });
  if (password.length < 8) return send(ctx.res, 400, { error: 'Use a password of at least 8 characters.' });
  if (!db.categories.includes(category)) return send(ctx.res, 400, { error: 'Choose your business category.' });
  if (!ztaNumber) return send(ctx.res, 400, { error: 'Enter your ZTA or equivalent licence number. The pilot team checks it.' });
  if (invite.email && invite.email.toLowerCase() !== email) {
    return send(ctx.res, 400, { error: 'This invite was sent to a different email address.' });
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return send(ctx.res, 400, { error: 'An account already uses this email. Sign in instead.' });
  }

  const business = {
    id: store.id('bz'),
    name: businessName,
    category,
    town,
    areas: db.areas.includes(town) ? [town] : [],
    about: '',
    phone: str(body.phone, 40),
    email,
    website: '',
    ztaNumber,
    verification: {
      status: 'pending',
      verifiedAt: null,
      checkedBy: null,
      note: 'Access requested ' + new Date().toISOString().slice(0, 10) + '. The pilot team checks the licence number and contacts before this business can trade.',
    },
    services: [],
    inviteCode: invite.code,
    createdAt: nowIso(),
  };
  db.businesses.push(business);

  const user = {
    id: store.id('u'),
    businessId: business.id,
    name: contactName,
    email,
    passwordHash: hashPassword(password),
    role: 'owner',
    title: 'Owner',
  };
  db.users.push(user);

  invite.usedAt = nowIso();
  invite.usedByBusinessId = business.id;
  const token = startSession(db, user);
  store.audit(user.id, business.id, 'access-requested', `${business.name} joined with invite ${invite.code}`);
  send(ctx.res, 201, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(token) });
});

// The join form checks a code before the business fills in the form.
route('GET', '/api/invites/:code', async (ctx) => {
  const db = store.data();
  const code = str(ctx.params.code, 40).toUpperCase().replace(/\s+/g, '');
  const invite = db.invites.find((i) => i.code === code);
  if (!invite) return send(ctx.res, 404, { error: 'That invite code is not valid.' });
  if (invite.revokedAt) return send(ctx.res, 410, { error: 'That invite code was withdrawn.' });
  if (invite.usedAt) return send(ctx.res, 409, { error: 'That invite code is already used.' });
  send(ctx.res, 200, { invite: { code: invite.code, note: invite.note, email: invite.email || null } });
});

route('POST', '/api/auth/logout', async (ctx) => {
  const db = store.data();
  const token = parseCookies(ctx.req.headers.cookie)[SESSION_COOKIE];
  if (token) delete db.sessions[token];
  store.save();
  send(ctx.res, 200, { ok: true }, {
    'Set-Cookie': `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`,
  });
});

route('GET', '/api/me', async (ctx) => {
  if (!ctx.user) return send(ctx.res, 200, { user: null });
  send(ctx.res, 200, { user: publicUser(ctx.user) });
});

route('GET', '/api/meta', async (ctx) => {
  const db = store.data();
  send(ctx.res, 200, {
    categories: db.categories,
    areas: db.areas,
    networkFeePct: 1.5,
    mailReady: mail.ready(),
    demoAccounts: db.users
      .filter((u) => u.role !== 'admin')
      .map((u) => ({
        email: u.email,
        name: u.name,
        business: businessName(u.businessId),
      })),
  });
});

route('GET', '/api/dashboard', async (ctx) => {
  if (!requireUser(ctx)) return;
  sweep();
  const db = store.data();
  const bid = ctx.user.businessId;
  const myBusiness = db.businesses.find((b) => b.id === bid);
  const verified = myBusiness && myBusiness.verification.status === 'verified';

  const myOps = db.opportunities.filter((o) => o.businessId === bid);
  const responsesToMe = db.responses.filter((r) => myOps.some((o) => o.id === r.opportunityId));
  const openToAnswer = db.opportunities.filter(
    (o) => o.businessId !== bid && o.status === 'open' && !db.responses.some((r) => r.opportunityId === o.id && r.businessId === bid)
  );
  const myCapacity = db.capacity.filter((c) => c.businessId === bid);
  const requestsToMe = db.requests.filter((r) => myCapacity.some((c) => c.id === r.capacityId));
  const myRequests = db.requests.filter((r) => r.businessId === bid);

  const wonDeals = db.responses.filter((r) => r.businessId === bid && r.status === 'accepted');
  const wonValue = wonDeals.reduce((sum, r) => {
    const op = db.opportunities.find((o) => o.id === r.opportunityId);
    return sum + (op ? r.ratePerPerson * (op.pax || 1) : 0);
  }, 0);

  const confirmedValue = requestsToMe
    .filter((r) => r.status === 'confirmed' || r.status === 'fulfilled')
    .reduce((sum, r) => {
      const cap = myCapacity.find((c) => c.id === r.capacityId);
      return sum + (cap ? cap.partnerRate * r.pax : 0);
    }, 0);

  const cancelled = requestsToMe.filter((r) => r.status === 'cancelled').length + myRequests.filter((r) => r.status === 'cancelled').length;
  const completed = requestsToMe.filter((r) => r.status === 'confirmed' || r.status === 'fulfilled').length;

  const renewals = myCapacity
    .filter((c) => c.status === 'posted')
    .sort((a, b) => String(a.expiresAt).localeCompare(String(b.expiresAt)))[0];

  send(ctx.res, 200, {
    business: publicBusiness(myBusiness, true),
    verified,
    stats: {
      opportunitiesPublished: myOps.length,
      opportunitiesOpen: myOps.filter((o) => o.status === 'open').length,
      opportunitiesToAnswer: openToAnswer.length,
      responsesReceived: responsesToMe.length,
      responsesSent: db.responses.filter((r) => r.businessId === bid).length,
      capacityPublished: myCapacity.length,
      capacityLive: myCapacity.filter((c) => c.status === 'posted' && !(c.expiresAt < new Date().toISOString().slice(0, 10))).length,
      requestsReceived: requestsToMe.length,
      requestsPending: requestsToMe.filter((r) => r.status === 'requested').length,
      requestsSent: myRequests.length,
      confirmedTransactions: completed,
      confirmedValue: money(confirmedValue),
      wonDeals: wonDeals.length,
      wonValue: money(wonValue),
      networkFee: money((confirmedValue + wonValue) * 0.015),
      cancellations: cancelled,
      cancellationRate: completed + cancelled > 0 ? Math.round((cancelled / (completed + cancelled)) * 100) : null,
    },
    nextExpiry: renewals
      ? { id: renewals.id, title: renewals.title, expiresAt: renewals.expiresAt }
      : null,
    recent: buildActivity(bid, 8),
  });
});

function buildActivity(businessId, limit) {
  const db = store.data();
  const items = [];
  db.opportunities
    .filter((o) => o.businessId === businessId)
    .forEach((o) => items.push({ at: o.createdAt, kind: 'opportunity', text: `Published "${o.title}"`, ref: o.id }));
  db.responses.forEach((r) => {
    const op = db.opportunities.find((o) => o.id === r.opportunityId);
    if (!op) return;
    if (op.businessId === businessId) {
      items.push({ at: r.createdAt, kind: 'response', text: `${businessName(r.businessId)} responded to "${op.title}"`, ref: op.id });
    }
    if (r.businessId === businessId) {
      items.push({ at: r.createdAt, kind: 'response', text: `You responded to "${op.title}"`, ref: op.id });
    }
  });
  db.requests.forEach((r) => {
    const cap = db.capacity.find((c) => c.id === r.capacityId);
    if (!cap) return;
    if (cap.businessId === businessId) {
      items.push({ at: r.createdAt, kind: 'request', text: `${businessName(r.businessId)} requested ${r.pax} seats on "${cap.title}"`, ref: cap.id });
    }
    if (r.businessId === businessId) {
      items.push({ at: r.createdAt, kind: 'request', text: `You requested ${r.pax} seats on "${cap.title}"`, ref: cap.id });
    }
  });
  return items.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit);
}

/* ---------- network ---------- */

route('GET', '/api/network', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const q = str(ctx.query.get('q'), 60).toLowerCase();
  const category = str(ctx.query.get('category'), 60);
  const list = db.businesses
    .filter((b) => b.id !== ctx.user.businessId)
    .filter((b) => (category ? b.category === category : true))
    .filter((b) => {
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.town.toLowerCase().includes(q) ||
        (b.about || '').toLowerCase().includes(q) ||
        (b.services || []).some((s) => s.name.toLowerCase().includes(q))
      );
    })
    .map((b) => {
      const out = publicBusiness(b, false, ctx.user);
      out.connection = db.responses.some((r) => r.businessId === b.id) ? 'responded' : null;
      return out;
    })
    .sort((a, b) => {
      if (a.verification.status !== b.verification.status) return a.verification.status === 'verified' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  send(ctx.res, 200, { businesses: list });
});

route('GET', '/api/businesses/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const b = db.businesses.find((x) => x.id === ctx.params.id);
  if (!b) return send(ctx.res, 404, { error: 'Business not found.' });
  const isOwn = b.id === ctx.user.businessId;
  const out = publicBusiness(b, isOwn, ctx.user);
  out.isOwn = isOwn;
  out.openOpportunities = db.opportunities
    .filter((o) => o.businessId === b.id && o.status === 'open')
    .map((o) => ({ id: o.id, title: o.title, category: o.category, createdAt: o.createdAt }));
  out.liveCapacity = db.capacity
    .filter((c) => c.businessId === b.id && c.status === 'posted')
    .map((c) => ({ id: c.id, title: c.title, seats: c.seats, partnerRate: c.partnerRate, dateFrom: c.dateFrom, dateTo: c.dateTo }));
  send(ctx.res, 200, { business: out });
});

route('PATCH', '/api/businesses/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const b = db.businesses.find((x) => x.id === ctx.params.id);
  if (!b) return send(ctx.res, 404, { error: 'Business not found.' });
  if (b.id !== ctx.user.businessId && ctx.user.role !== 'admin') {
    return send(ctx.res, 403, { error: 'You can only edit your own profile.' });
  }
  const body = ctx.body || {};
  if (body.name !== undefined) {
    const name = str(body.name, 80);
    if (name.length < 2) return send(ctx.res, 400, { error: 'Enter a business name.' });
    b.name = name;
  }
  if (body.category !== undefined && db.categories.includes(body.category)) b.category = body.category;
  if (body.town !== undefined) b.town = str(body.town, 60);
  if (body.about !== undefined) b.about = str(body.about, 1200);
  if (body.phone !== undefined) b.phone = str(body.phone, 40);
  if (body.email !== undefined) b.email = str(body.email, 120);
  if (body.website !== undefined) b.website = str(body.website, 120);
  if (body.ztaNumber !== undefined) {
    const zta = str(body.ztaNumber, 40);
    if (zta !== b.ztaNumber) {
      b.ztaNumber = zta;
      if (b.verification.status === 'verified') {
        b.verification = { status: 'pending', verifiedAt: null, checkedBy: null, note: 'Licence number changed. Re-check required.' };
      }
    }
  }
  if (Array.isArray(body.areas)) {
    b.areas = body.areas.map((a) => str(a, 60)).filter(Boolean).slice(0, 8);
  }
  if (Array.isArray(body.services)) {
    b.services = body.services
      .map((s) => ({
        name: str(s && s.name, 80),
        description: str(s && s.description, 200),
        fromPrice: money(num(s && s.fromPrice, 0)),
      }))
      .filter((s) => s.name)
      .slice(0, 20);
  }
  store.save();
  store.audit(ctx.user.id, b.id, 'profile-updated', b.name);
  send(ctx.res, 200, { business: publicBusiness(b, true) });
});

/* ---------- opportunity exchange ---------- */

route('GET', '/api/opportunities', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const scope = ctx.query.get('scope') || 'open';
  const category = ctx.query.get('category') || '';
  let list = db.opportunities.slice();
  if (scope === 'mine') list = list.filter((o) => o.businessId === ctx.user.businessId);
  if (scope === 'open') list = list.filter((o) => o.businessId !== ctx.user.businessId && o.status === 'open');
  if (category) list = list.filter((o) => o.category === category);
  list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  send(ctx.res, 200, { opportunities: list.map((o) => opportunityView(o, ctx.user.businessId)) });
});

route('POST', '/api/opportunities', async (ctx) => {
  if (!requireVerified(ctx)) return;
  const db = store.data();
  const body = ctx.body || {};
  const title = str(body.title, 120);
  const need = str(body.need, 1500);
  const category = str(body.category, 60);
  if (title.length < 6) return send(ctx.res, 400, { error: 'Give the opportunity a clear title.' });
  if (need.length < 20) return send(ctx.res, 400, { error: 'Describe what you need in at least 20 characters.' });
  if (!db.categories.includes(category)) return send(ctx.res, 400, { error: 'Choose a partner category.' });
  const dateFrom = dateOnly(body.dateFrom);
  const dateTo = dateOnly(body.dateTo) || dateFrom;
  if (!dateFrom) return send(ctx.res, 400, { error: 'Choose a start date.' });
  if (dateTo < dateFrom) return send(ctx.res, 400, { error: 'The end date is before the start date.' });

  const op = {
    id: store.id('op'),
    businessId: ctx.user.businessId,
    title,
    category,
    need,
    areas: Array.isArray(body.areas) ? body.areas.map((a) => str(a, 60)).filter(Boolean).slice(0, 6) : [],
    dateFrom,
    dateTo,
    pax: Math.max(1, Math.min(2000, num(body.pax, 1))),
    status: 'open',
    createdAt: nowIso(),
  };
  db.opportunities.unshift(op);
  store.save();
  store.audit(ctx.user.id, ctx.user.businessId, 'opportunity-published', title);
  send(ctx.res, 201, { opportunity: opportunityView(op, ctx.user.businessId) });
});

route('GET', '/api/opportunities/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const op = db.opportunities.find((o) => o.id === ctx.params.id);
  if (!op) return send(ctx.res, 404, { error: 'Opportunity not found.' });
  send(ctx.res, 200, { opportunity: opportunityView(op, ctx.user.businessId) });
});

route('PATCH', '/api/opportunities/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const op = db.opportunities.find((o) => o.id === ctx.params.id);
  if (!op) return send(ctx.res, 404, { error: 'Opportunity not found.' });
  if (op.businessId !== ctx.user.businessId && ctx.user.role !== 'admin') {
    return send(ctx.res, 403, { error: 'Only the business that posted this can change it.' });
  }
  const status = str(ctx.body.status, 20);
  if (!['open', 'closed', 'won', 'lost'].includes(status)) {
    return send(ctx.res, 400, { error: 'Unknown status.' });
  }
  op.status = status;
  store.save();
  store.audit(ctx.user.id, op.businessId, 'opportunity-status', `${op.title} -> ${status}`);
  send(ctx.res, 200, { opportunity: opportunityView(op, ctx.user.businessId) });
});

route('POST', '/api/opportunities/:id/responses', async (ctx) => {
  if (!requireVerified(ctx)) return;
  const db = store.data();
  const op = db.opportunities.find((o) => o.id === ctx.params.id);
  if (!op) return send(ctx.res, 404, { error: 'Opportunity not found.' });
  if (op.businessId === ctx.user.businessId) return send(ctx.res, 400, { error: 'You cannot respond to your own opportunity.' });
  if (op.status !== 'open') return send(ctx.res, 400, { error: 'This opportunity is closed.' });
  if (db.responses.some((r) => r.opportunityId === op.id && r.businessId === ctx.user.businessId)) {
    return send(ctx.res, 400, { error: 'You already responded. Edit is not enabled in the pilot.' });
  }
  const message = str(ctx.body.message, 1200);
  const rate = num(ctx.body.ratePerPerson, 0);
  if (message.length < 20) return send(ctx.res, 400, { error: 'Write a short answer with what you can deliver.' });
  if (!(rate > 0)) return send(ctx.res, 400, { error: 'Enter your rate per person in USD.' });

  const response = {
    id: store.id('rs'),
    opportunityId: op.id,
    businessId: ctx.user.businessId,
    message,
    ratePerPerson: money(rate),
    status: 'sent',
    createdAt: nowIso(),
  };
  db.responses.unshift(response);
  store.save();
  store.audit(ctx.user.id, ctx.user.businessId, 'opportunity-response', op.title);
  send(ctx.res, 201, { response: responseView(response, ctx.user.businessId) });
});

route('PATCH', '/api/responses/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const response = db.responses.find((r) => r.id === ctx.params.id);
  if (!response) return send(ctx.res, 404, { error: 'Response not found.' });
  const op = db.opportunities.find((o) => o.id === response.opportunityId);
  if (!op) return send(ctx.res, 404, { error: 'Opportunity not found.' });
  if (op.businessId !== ctx.user.businessId) {
    return send(ctx.res, 403, { error: 'Only the business that posted the opportunity can accept an answer.' });
  }
  const status = str(ctx.body.status, 20);
  if (!['accepted', 'declined'].includes(status)) return send(ctx.res, 400, { error: 'Unknown status.' });
  if (op.status !== 'open') return send(ctx.res, 400, { error: 'This opportunity is already closed.' });

  response.status = status;
  if (status === 'accepted') {
    op.status = 'won';
    db.responses
      .filter((r) => r.opportunityId === op.id && r.id !== response.id)
      .forEach((r) => { r.status = 'declined'; });
  } else if (!db.responses.some((r) => r.opportunityId === op.id && r.status === 'accepted')) {
    op.status = 'open';
  }
  store.save();
  store.audit(ctx.user.id, op.businessId, 'response-' + status, op.title);
  send(ctx.res, 200, { opportunity: opportunityView(op, ctx.user.businessId) });
});

/* ---------- capacity exchange ---------- */

route('GET', '/api/capacity', async (ctx) => {
  if (!requireUser(ctx)) return;
  sweep();
  const db = store.data();
  const scope = ctx.query.get('scope') || 'open';
  let list = db.capacity.slice();
  if (scope === 'mine') list = list.filter((c) => c.businessId === ctx.user.businessId);
  if (scope === 'open') {
    const today = new Date().toISOString().slice(0, 10);
    list = list.filter((c) => c.businessId !== ctx.user.businessId && c.status === 'posted' && c.expiresAt >= today);
  }
  list.sort((a, b) => String(a.dateFrom).localeCompare(String(b.dateFrom)));
  send(ctx.res, 200, { capacity: list.map((c) => capacityView(c, ctx.user.businessId)) });
});

route('POST', '/api/capacity', async (ctx) => {
  if (!requireVerified(ctx)) return;
  const db = store.data();
  const body = ctx.body || {};
  const title = str(body.title, 120);
  const service = str(body.service, 120);
  const dateFrom = dateOnly(body.dateFrom);
  const dateTo = dateOnly(body.dateTo) || dateFrom;
  const expiresAt = dateOnly(body.expiresAt) || dateTo;
  const seats = Math.floor(num(body.seats, 0));
  const partnerRate = money(num(body.partnerRate, 0));
  const publicRate = money(num(body.publicRate, 0));

  if (title.length < 6) return send(ctx.res, 400, { error: 'Give the listing a clear title.' });
  if (!dateFrom) return send(ctx.res, 400, { error: 'Choose the first date of availability.' });
  if (dateTo < dateFrom) return send(ctx.res, 400, { error: 'The end date is before the start date.' });
  if (expiresAt < new Date().toISOString().slice(0, 10)) return send(ctx.res, 400, { error: 'The expiry date has already passed.' });
  if (!(seats > 0)) return send(ctx.res, 400, { error: 'Enter the number of seats or rooms available.' });
  if (!(partnerRate > 0)) return send(ctx.res, 400, { error: 'Enter a partner rate in USD.' });

  const cap = {
    id: store.id('cp'),
    businessId: ctx.user.businessId,
    title,
    service,
    dateFrom,
    dateTo,
    seats,
    partnerRate,
    publicRate: publicRate > 0 ? publicRate : null,
    notes: str(body.notes, 800),
    expiresAt,
    status: 'posted',
    createdAt: nowIso(),
  };
  db.capacity.unshift(cap);
  store.save();
  store.audit(ctx.user.id, ctx.user.businessId, 'capacity-published', title);
  send(ctx.res, 201, { capacity: capacityView(cap, ctx.user.businessId) });
});

route('PATCH', '/api/capacity/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const cap = db.capacity.find((c) => c.id === ctx.params.id);
  if (!cap) return send(ctx.res, 404, { error: 'Listing not found.' });
  if (cap.businessId !== ctx.user.businessId) return send(ctx.res, 403, { error: 'Only the supplier can change this listing.' });
  if (ctx.body.seats !== undefined) cap.seats = Math.max(0, Math.floor(num(ctx.body.seats, cap.seats)));
  if (ctx.body.status !== undefined && ['posted', 'closed'].includes(ctx.body.status)) cap.status = ctx.body.status;
  if (ctx.body.partnerRate !== undefined && num(ctx.body.partnerRate, 0) > 0) cap.partnerRate = money(num(ctx.body.partnerRate, cap.partnerRate));
  store.save();
  store.audit(ctx.user.id, cap.businessId, 'capacity-updated', cap.title);
  send(ctx.res, 200, { capacity: capacityView(cap, ctx.user.businessId) });
});

route('POST', '/api/capacity/:id/requests', async (ctx) => {
  if (!requireVerified(ctx)) return;
  const db = store.data();
  const cap = db.capacity.find((c) => c.id === ctx.params.id);
  if (!cap) return send(ctx.res, 404, { error: 'Listing not found.' });
  if (cap.businessId === ctx.user.businessId) return send(ctx.res, 400, { error: 'You cannot request your own capacity.' });
  if (cap.status !== 'posted') return send(ctx.res, 400, { error: 'This listing is closed.' });
  if (cap.expiresAt < new Date().toISOString().slice(0, 10)) return send(ctx.res, 400, { error: 'This listing has expired.' });
  const pax = Math.floor(num(ctx.body.pax, 0));
  if (!(pax > 0)) return send(ctx.res, 400, { error: 'Enter the number of guests.' });
  if (pax > cap.seats) return send(ctx.res, 400, { error: 'That is more than the seats offered. Ask for fewer, or ask the supplier to release more.' });
  if (db.requests.some((r) => r.capacityId === cap.id && r.businessId === ctx.user.businessId && ['requested', 'confirmed'].includes(r.status))) {
    return send(ctx.res, 400, { error: 'You already have an open request on this listing.' });
  }
  const req = {
    id: store.id('rq'),
    capacityId: cap.id,
    businessId: ctx.user.businessId,
    pax,
    notes: str(ctx.body.notes, 600),
    status: 'requested',
    createdAt: nowIso(),
    decidedAt: null,
  };
  db.requests.unshift(req);
  store.save();
  store.audit(ctx.user.id, ctx.user.businessId, 'capacity-request', `${cap.title} x${pax}`);
  send(ctx.res, 201, { request: requestView(req, ctx.user.businessId) });
});

route('PATCH', '/api/requests/:id', async (ctx) => {
  if (!requireUser(ctx)) return;
  const db = store.data();
  const req = db.requests.find((r) => r.id === ctx.params.id);
  if (!req) return send(ctx.res, 404, { error: 'Request not found.' });
  const cap = db.capacity.find((c) => c.id === req.capacityId);
  if (!cap) return send(ctx.res, 404, { error: 'Listing not found.' });
  const status = str(ctx.body.status, 20);
  const isSupplier = cap.businessId === ctx.user.businessId;
  const isRequester = req.businessId === ctx.user.businessId;

  if (status === 'cancelled') {
    if (!isRequester && !isSupplier) return send(ctx.res, 403, { error: 'Not your request.' });
    if (!['requested', 'confirmed'].includes(req.status)) return send(ctx.res, 400, { error: 'This request cannot be cancelled now.' });
  } else {
    if (!isSupplier) return send(ctx.res, 403, { error: 'Only the supplier can confirm or decline a request.' });
    if (!['confirmed', 'declined', 'fulfilled'].includes(status)) return send(ctx.res, 400, { error: 'Unknown status.' });
    if (status === 'confirmed' && req.status !== 'requested') return send(ctx.res, 400, { error: 'This request is no longer waiting for a decision.' });
    if (status === 'fulfilled' && req.status !== 'confirmed') return send(ctx.res, 400, { error: 'Confirm the request before you mark it fulfilled.' });
    if (req.status === 'expired') return send(ctx.res, 400, { error: 'This request expired. The buyer must send a new one.' });
  }
  req.status = status;
  req.decidedAt = nowIso();
  store.save();
  store.audit(ctx.user.id, cap.businessId, 'request-' + status, cap.title);
  send(ctx.res, 200, { request: requestView(req, ctx.user.businessId) });
});

/* ---------- admin ---------- */

route('GET', '/api/admin/pending', async (ctx) => {
  if (!requireAdmin(ctx)) return;
  const db = store.data();
  send(ctx.res, 200, {
    businesses: db.businesses
      .filter((b) => b.verification.status !== 'verified')
      .map((b) => publicBusiness(b, true)),
    audit: db.audit.slice(0, 60).map((a) => ({
      ...a,
      businessName: a.businessId ? businessName(a.businessId) : '—',
    })),
  });
});

route('POST', '/api/admin/businesses/:id/verify', async (ctx) => {
  if (!requireAdmin(ctx)) return;
  const db = store.data();
  const b = db.businesses.find((x) => x.id === ctx.params.id);
  if (!b) return send(ctx.res, 404, { error: 'Business not found.' });
  const decision = str(ctx.body.decision, 20) || 'approve';
  if (decision === 'approve') {
    b.verification = { status: 'verified', verifiedAt: nowIso(), checkedBy: ctx.user.email };
    store.audit(ctx.user.id, b.id, 'business-verified', b.name);
  } else {
    b.verification = { status: 'pending', verifiedAt: null, checkedBy: null, note: str(ctx.body.note, 300) || 'Documents not accepted.' };
    store.audit(ctx.user.id, b.id, 'business-rejected', b.name);
  }
  store.save();
  send(ctx.res, 200, { business: publicBusiness(b, true) });
});

/* ---------- invites ---------- */

function inviteView(invite) {
  const db = store.data();
  const business = invite.usedByBusinessId
    ? db.businesses.find((b) => b.id === invite.usedByBusinessId)
    : null;
  return {
    id: invite.id,
    code: invite.code,
    note: invite.note,
    email: invite.email || null,
    createdAt: invite.createdAt,
    usedAt: invite.usedAt,
    revokedAt: invite.revokedAt,
    status: invite.revokedAt ? 'revoked' : invite.usedAt ? 'used' : 'open',
    emailStatus: invite.emailStatus || (invite.email ? 'unknown' : 'no-address'),
    sentAt: invite.sentAt || null,
    emailError: invite.emailError || null,
    business: business ? { id: business.id, name: business.name, verification: business.verification.status } : null,
  };
}

route('GET', '/api/admin/invites', async (ctx) => {
  if (!requireAdmin(ctx)) return;
  const db = store.data();
  send(ctx.res, 200, { invites: db.invites.slice().reverse().map(inviteView) });
});

route('POST', '/api/admin/invites', async (ctx) => {
  if (!requireAdmin(ctx)) return;
  const db = store.data();
  const note = str(ctx.body.note, 160);
  const email = str(ctx.body.email, 120).toLowerCase();
  if (note.length < 3) return send(ctx.res, 400, { error: 'Say who the invite is for.' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return send(ctx.res, 400, { error: 'Enter a valid email, or leave it empty.' });
  }
  let code = inviteCode();
  while (db.invites.some((i) => i.code === code)) code = inviteCode();
  const invite = {
    id: store.id('inv'),
    code,
    note,
    email: email || null,
    createdBy: ctx.user.email,
    createdAt: nowIso(),
    usedAt: null,
    usedByBusinessId: null,
    revokedAt: null,
  };
  db.invites.push(invite);
  store.save();
  store.audit(ctx.user.id, null, 'invite-created', `${invite.code} for ${note}`);

  // Send the code to the invited address. A failure keeps the code usable.
  if (invite.email) {
    const lines = [
      `Hello,`,
      '',
      `${ctx.user.name} invited you to join the Zambezi Exchange founding pilot: the business network behind Victoria Falls tourism.`,
      '',
      `Note from the pilot team: ${note}`,
      '',
      `Your invite code: ${invite.code}`,
      '',
      `Open the join page: ${APP_URL}/#/join`,
      '',
      'Enter the code, your business details and a password. You can fill in',
      'your profile at once. The pilot team checks your licence number and',
      'contacts before you can post or answer on the network.',
      '',
      'This code works once, for this email address only.',
      '',
      'Zambezi Exchange',
    ];
    const result = await mail.sendMail({
      to: invite.email,
      subject: `Your Zambezi Exchange invite code: ${invite.code}`,
      text: lines.join('\n'),
    });
    invite.emailStatus = result.status;
    invite.sentAt = result.ok ? nowIso() : null;
    invite.emailError = result.ok ? null : result.error;
    if (result.ok) {
      store.audit(ctx.user.id, null, 'invite-emailed', `${invite.code} to ${invite.email}`);
    } else {
      store.audit(ctx.user.id, null, 'invite-email-failed', `${invite.code}: ${result.status}`);
    }
    store.save();
  }

  send(ctx.res, 201, { invite: inviteView(invite) });
});

route('POST', '/api/admin/invites/:id/revoke', async (ctx) => {
  if (!requireAdmin(ctx)) return;
  const db = store.data();
  const invite = db.invites.find((i) => i.id === ctx.params.id);
  if (!invite) return send(ctx.res, 404, { error: 'Invite not found.' });
  if (invite.usedAt) return send(ctx.res, 400, { error: 'This invite is already used. Verify or reject the business instead.' });
  invite.revokedAt = nowIso();
  store.save();
  store.audit(ctx.user.id, null, 'invite-revoked', invite.code);
  send(ctx.res, 200, { invite: inviteView(invite) });
});

/* ---------- static files ---------- */

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const filePath = path.join(PUBLIC_DIR, pathname);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // Single page app: unknown paths fall back to the shell.
      if (!path.extname(pathname)) {
        const shell = path.join(PUBLIC_DIR, 'index.html');
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        return res.end(fs.readFileSync(shell));
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------- dispatch ---------- */

function matchRoute(method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const parts = r.pattern.split('/');
    const actual = pathname.split('/');
    if (parts.length !== actual.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < parts.length; i += 1) {
      if (parts[i].startsWith(':')) params[parts[i].slice(1)] = decodeURIComponent(actual[i]);
      else if (parts[i] !== actual[i]) { ok = false; break; }
    }
    if (ok) return { handler: r.handler, params };
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res);

  const match = matchRoute(req.method, url.pathname);
  if (!match) return send(res, 404, { error: 'Not found.' });

  let body = {};
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      body = await readBody(req);
    } catch (err) {
      return send(res, 400, { error: err.message });
    }
  }
  const ctx = {
    req,
    res,
    params: match.params,
    query: url.searchParams,
    body: body || {},
    user: currentUser(req),
  };
  try {
    await match.handler(ctx);
  } catch (err) {
    console.error('Unhandled error on', req.method, url.pathname, err);
    if (!res.headersSent) send(res, 500, { error: 'Something went wrong on our side.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Zambezi Exchange pilot app running at http://${HOST}:${PORT}`);
});
