/* Zambezi Exchange — founding pilot interface.
   Single page app, no build step. All data comes from /api. */

(function () {
  'use strict';

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var S = { user: null, meta: null, nav: { toAnswer: 0, requests: 0 } };
  var toastTimer = null;

  /* ------------------------------ utilities ------------------------------ */

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(n) {
    var v = Number(n || 0);
    return 'US$' + v.toLocaleString('en-US', { maximumFractionDigits: v % 1 === 0 ? 0 : 2 });
  }

  function fmtDate(d) {
    if (!d) return '—';
    var date = new Date(String(d).slice(0, 10) + 'T00:00:00Z');
    if (isNaN(date.getTime())) return esc(d);
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  function shortDate(d) {
    if (!d) return '—';
    var date = new Date(String(d).slice(0, 10) + 'T00:00:00Z');
    if (isNaN(date.getTime())) return esc(d);
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  }

  function range(a, b) {
    if (!a) return '—';
    if (!b || a === b) return fmtDate(a);
    return shortDate(a) + ' – ' + fmtDate(b);
  }

  function ago(iso) {
    var then = Date.parse(iso);
    if (isNaN(then)) return '';
    var mins = Math.round((Date.now() - then) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + 'm ago';
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    var days = Math.round(hrs / 24);
    if (days < 31) return days + 'd ago';
    return fmtDate(iso);
  }

  function isoInDays(n) {
    return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function initials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (w) { return w[0].toUpperCase(); })
      .join('');
  }

  function toast(message, kind) {
    toastEl.textContent = message;
    toastEl.className = 'toast show' + (kind === 'error' ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 3600);
  }

  function api(path, method, body) {
    var opts = { method: method || 'GET', headers: {}, credentials: 'same-origin' };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error(data.error || 'Request failed (' + res.status + ').');
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function go(hash) {
    if (location.hash === '#' + hash) route();
    else location.hash = hash;
  }

  /* ------------------------------ status ------------------------------ */

  var STATUS = {
    open: { label: 'Open', tone: 'amber' },
    won: { label: 'Deal agreed', tone: 'green' },
    lost: { label: 'Closed — lost', tone: 'red' },
    closed: { label: 'Closed', tone: 'navy' },
    posted: { label: 'Posted', tone: 'amber' },
    requested: { label: 'Awaiting supplier', tone: 'amber' },
    confirmed: { label: 'Confirmed by supplier', tone: 'green' },
    fulfilled: { label: 'Fulfilled', tone: 'green' },
    expired: { label: 'Expired', tone: 'red' },
    cancelled: { label: 'Cancelled', tone: 'red' },
    declined: { label: 'Declined', tone: 'red' },
    accepted: { label: 'Accepted', tone: 'green' },
    sent: { label: 'Sent', tone: 'amber' },
    verified: { label: 'Verified', tone: 'green' },
    pending: { label: 'Verification pending', tone: 'amber' },
  };

  function chip(status) {
    var s = STATUS[status] || { label: status, tone: '' };
    return '<span class="chip ' + s.tone + '"><span class="dot"></span>' + esc(s.label) + '</span>';
  }

  function verifiedChip(business) {
    var v = business && business.verification;
    if (v && v.status === 'verified') {
      return '<span class="chip green" title="Checked by the pilot team on ' + esc(fmtDate(v.verifiedAt)) + '">✓ Verified</span>';
    }
    return '<span class="chip amber">Verification pending</span>';
  }

  /* ------------------------------ shell ------------------------------ */

  function navItems() {
    var items = [
      { href: '#/', label: 'Dashboard', match: [''] },
      { href: '#/opportunities', label: 'Opportunities', match: ['opportunities'], count: S.nav.toAnswer },
      { href: '#/capacity', label: 'Capacity', match: ['capacity'] },
      { href: '#/network', label: 'Network', match: ['network'] },
      { href: '#/profile', label: 'Profile', match: ['profile'] },
    ];
    if (S.user && S.user.role === 'admin') items.push({ href: '#/admin', label: 'Pilot admin', match: ['admin'] });
    return items;
  }

  function shell(active, inner) {
    var items = navItems();
    var biz = S.user.business;
    var sidebarNav = items.map(function (i) {
      var isActive = i.match.indexOf(active) > -1;
      var count = i.count ? '<span class="count">' + i.count + '</span>' : '';
      return '<a href="' + i.href + '" class="' + (isActive ? 'active' : '') + '">' + esc(i.label) + count + '</a>';
    }).join('');

    var mobileNav = items.map(function (i) {
      var isActive = i.match.indexOf(active) > -1;
      return '<a href="' + i.href + '" class="' + (isActive ? 'active' : '') + '">' + esc(i.label) + (i.count ? ' <span class="small">' + i.count + '</span>' : '') + '</a>';
    }).join('');

    return '' +
      '<div class="shell">' +
        '<aside class="sidebar">' +
          '<div class="brand-lockup">' +
            '<div class="brand-mark">ZE</div>' +
            '<div><div class="brand-name">Zambezi Exchange</div><div class="brand-sub">Business network</div></div>' +
          '</div>' +
          '<nav class="nav"><div class="nav-label">Pilot workspace</div>' + sidebarNav + '</nav>' +
          '<div class="sidebar-foot">' +
            '<div class="who-card">' +
              '<div class="name">' + esc(S.user.name) + '</div>' +
              '<div class="biz">' + esc(biz ? biz.name : '') + (S.user.role === 'admin' ? ' · admin' : '') + '</div>' +
              '<button data-action="logout">Sign out</button>' +
            '</div>' +
          '</div>' +
        '</aside>' +
        '<div class="main">' +
          '<header class="topbar">' +
            '<div class="brand-lockup"><div class="brand-mark">ZE</div>' +
              '<div><div class="brand-name" style="font-size:12px">Zambezi Exchange</div>' +
              '<div class="topbar-meta">' + esc(biz ? biz.name : '') + '</div></div>' +
            '</div>' +
            '<button class="btn secondary small" data-action="logout">Sign out</button>' +
          '</header>' +
          '<nav class="mobilenav">' + mobileNav + '</nav>' +
          '<main class="content">' + inner + '</main>' +
        '</div>' +
      '</div>';
  }

  function head(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' +
      (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' +
      (actions ? '<div class="head-actions">' + actions + '</div>' : '') + '</div>';
  }

  function verifiedBanner() {
    var biz = S.user.business;
    if (!biz || biz.verification.status === 'verified') return '';
    return '<div class="notice amber" style="margin-bottom:18px"><div><strong>Verification pending.</strong> ' +
      'You can edit your profile, but you cannot post opportunities, respond, or request capacity until the pilot team checks your licence number and contact details.</div></div>';
  }

  /* ------------------------------ login ------------------------------ */

  function renderLogin(message) {
    var accounts = (S.meta && S.meta.demoAccounts) || [];
    var rows = accounts.map(function (a, i) {
      return '<button class="demo-account" data-action="fill-login" data-email="' + esc(a.email) + '">' +
        '<span><span class="who">' + esc(a.business) + '</span><small>' + esc(a.email) + '</small></span>' +
        '<span class="chip mono">use</span></button>';
    }).join('');

    app.className = '';
    app.innerHTML = '' +
      '<div class="signin">' +
        '<section class="signin-brand">' +
          '<div class="brand-lockup">' +
            '<div class="brand-mark">ZE</div>' +
            '<div><div class="brand-name">Zambezi Exchange</div><div class="brand-sub">The business network behind tourism</div></div>' +
          '</div>' +
          '<div>' +
            '<div class="signin-claim">Trade with tourism businesses you can actually trust.</div>' +
            '<div class="signin-points">' +
              '<div class="signin-point"><span class="tick">✓</span><span><b>Verified profiles</b>Licence number checked by the pilot team, badge shows the check date.</span></div>' +
              '<div class="signin-point"><span class="tick">✓</span><span><b>Opportunity exchange</b>Post what you need. Verified partners answer with a rate.</span></div>' +
              '<div class="signin-point"><span class="tick">✓</span><span><b>Capacity listings</b>Release seats and rooms to the network. A request is a request until you confirm it.</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="signin-foot">Founding pilot · Victoria Falls, Zimbabwe · Sample data for testing</div>' +
        '</section>' +
        '<section class="signin-form">' +
          '<div class="signin-form-inner">' +
            '<h1>Sign in</h1>' +
            '<p class="lead">Use your business account. The pilot team controls access.</p>' +
            (message ? '<div class="form-error">' + esc(message) + '</div>' : '') +
            '<form data-form="login">' +
              '<div class="field"><label for="email">Work email</label>' +
                '<input id="email" name="email" type="email" autocomplete="username" required /></div>' +
              '<div class="field"><label for="password">Password</label>' +
                '<input id="password" name="password" type="password" autocomplete="current-password" required /></div>' +
              '<button class="btn block" type="submit">Sign in</button>' +
            '</form>' +
            '<p class="tiny muted" style="margin-top:18px">New to the network? ' +
              '<a href="#/join"><strong>Request access with an invite code</strong></a></p>' +
            (rows ? '<div class="demo-list"><h3>Pilot test accounts · password pilot2026</h3><div class="demo-accounts">' + rows + '</div></div>' : '') +
          '</div>' +
        '</section>' +
      '</div>';

    var first = document.getElementById('email');
    if (first) first.focus();
  }

  /* ------------------------------ join ------------------------------ */

  // A business joins only with a code from the pilot team. The account is
  // created at once, but trading stays closed until the team verifies it.
  function renderJoin(message) {
    var cats = (S.meta && S.meta.categories) || [];
    var areas = (S.meta && S.meta.areas) || [];

    app.className = '';
    app.innerHTML = '' +
      '<div class="signin">' +
        '<section class="signin-brand">' +
          '<div class="brand-lockup">' +
            '<div class="brand-mark">ZE</div>' +
            '<div><div class="brand-name">Zambezi Exchange</div><div class="brand-sub">The business network behind tourism</div></div>' +
          '</div>' +
          '<div>' +
            '<div class="signin-claim">Join the founding pilot.</div>' +
            '<div class="signin-points">' +
              '<div class="signin-point"><span class="tick">1</span><span><b>Use your invite code</b>The pilot team sends one code to each new business.</span></div>' +
              '<div class="signin-point"><span class="tick">2</span><span><b>Send your profile</b>Business name, category, licence number and contacts.</span></div>' +
              '<div class="signin-point"><span class="tick">3</span><span><b>Wait for verification</b>The team checks your licence number within two working days. After that you can post, answer and request capacity.</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="signin-foot">Founding pilot · Victoria Falls, Zimbabwe</div>' +
        '</section>' +
        '<section class="signin-form">' +
          '<div class="signin-form-inner">' +
            '<h1>Request access</h1>' +
            '<p class="lead">No invite code yet? Ask the pilot team at admin@zambeziexchange.co.</p>' +
            (message ? '<div class="form-error">' + esc(message) + '</div>' : '') +
            '<form data-form="register">' +
              '<div class="field"><label for="code">Invite code</label>' +
                '<input id="code" name="code" maxlength="40" placeholder="ZE-XXXX-XXXX" autocomplete="off" required />' +
                '<span class="hint">The code is on your invitation. Letters and numbers only.</span></div>' +
              '<div class="field"><label for="businessName">Business name</label>' +
                '<input id="businessName" name="businessName" maxlength="80" required /></div>' +
              '<div class="row-2">' +
                '<div class="field"><label for="category">Category</label><select id="category" name="category" required>' +
                  cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="field"><label for="town">Town</label><select id="town" name="town">' +
                  areas.map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('') +
                '</select></div>' +
              '</div>' +
              '<div class="field"><label for="ztaNumber">Licence number</label>' +
                '<input id="ztaNumber" name="ztaNumber" maxlength="40" placeholder="ZTA/VF/HOT/0000" required />' +
                '<span class="hint">ZTA or equivalent. The pilot team checks it before you can trade.</span></div>' +
              '<div class="row-2">' +
                '<div class="field"><label for="contactName">Your name</label>' +
                  '<input id="contactName" name="contactName" maxlength="60" required /></div>' +
                '<div class="field"><label for="phone">Phone</label>' +
                  '<input id="phone" name="phone" maxlength="40" /></div>' +
              '</div>' +
              '<div class="field"><label for="email">Work email</label>' +
                '<input id="email" name="email" type="email" autocomplete="username" required /></div>' +
              '<div class="field"><label for="password">Password</label>' +
                '<input id="password" name="password" type="password" minlength="8" autocomplete="new-password" required />' +
                '<span class="hint">At least 8 characters.</span></div>' +
              '<button class="btn block" type="submit">Send access request</button>' +
            '</form>' +
            '<p class="tiny muted" style="margin-top:16px">Already have an account? <a href="#/">Sign in</a></p>' +
          '</div>' +
        '</section>' +
      '</div>';

    var first = document.getElementById('code');
    if (first) first.focus();
  }

  /* ------------------------------ dashboard ------------------------------ */

  function statCell(k, v, meta, cls) {
    return '<div class="stat ' + (cls || '') + '"><span class="k">' + esc(k) + '</span>' +
      '<span class="v">' + v + '</span>' +
      (meta ? '<span class="meta">' + meta + '</span>' : '') + '</div>';
  }

  function viewDashboard() {
    return api('/api/dashboard').then(function (d) {
      var s = d.stats;
      S.nav.toAnswer = s.opportunitiesToAnswer;
      S.nav.requests = s.requestsPending;

      var stats = '<div class="stat-grid">' +
        statCell('Opportunities received', s.responsesReceived, 'answers to your posts') +
        statCell('Opportunities published', s.opportunitiesPublished, s.opportunitiesOpen + ' still open') +
        statCell('Partner capacity requested', s.requestsReceived, s.requestsPending + ' awaiting your decision', s.requestsPending ? 'accent' : '') +
        statCell('Confirmed transactions', s.confirmedTransactions, 'made through the network') +
        statCell('Confirmed value', money(s.confirmedValue), 'recorded capacity bookings', 'accent') +
        statCell('Deals agreed', money(s.wonValue), s.wonDeals + ' opportunity wins') +
        statCell('Network fee recorded', money(s.networkFee), '1.5% of recorded value') +
        statCell('Cancellations', s.cancellations, s.cancellationRate === null ? 'no closed records yet' : s.cancellationRate + '% of closed records') +
        '</div>';

      var activity = d.recent.length
        ? '<div class="timeline">' + d.recent.map(function (item) {
            return '<div class="tl-item"><time>' + esc(ago(item.at)) + '</time><div>' + esc(item.text) + '</div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>No activity yet</h3>Post your first opportunity to start the record.</div>';

      var actions = '<a class="btn" href="#/opportunities/new">Post an opportunity</a>' +
        '<a class="btn secondary" href="#/capacity/new">Release capacity</a>';

      var expiry = d.nextExpiry
        ? '<div class="notice" style="margin-top:16px"><div><strong>Next expiry.</strong> ' +
          esc(d.nextExpiry.title) + ' closes on ' + esc(fmtDate(d.nextExpiry.expiresAt)) +
          '. Unconfirmed requests expire with it.</div></div>'
        : '';

      var inner = head('Good day, ' + S.user.name.split(' ')[0], 'Your commercial position on the network. Figures come from records you and your partners enter, not from estimates.', actions) +
        verifiedBanner() +
        (d.verified ? '' : '') +
        stats +
        expiry +
        '<div class="grid-2" style="margin-top:16px">' +
          '<section class="card flush"><div class="card-head"><h2>Recent activity</h2><a class="small" href="#/opportunities">All opportunities</a></div>' +
            '<div class="card-body">' + activity + '</div></section>' +
          '<section class="card flush"><div class="card-head"><h2>Open to you</h2></div>' +
            '<div class="card-body stack">' +
              '<div><span class="label">Opportunities you can answer</span><p class="num" style="font-size:28px;margin-top:4px">' + s.opportunitiesToAnswer + '</p>' +
                '<a class="small" href="#/opportunities">Review the board</a></div>' +
              '<hr class="rule" />' +
              '<div><span class="label">Capacity live on the network</span><p class="num" style="font-size:28px;margin-top:4px">' + s.capacityLive + '</p>' +
                '<a class="small" href="#/capacity">See released seats</a></div>' +
              '<hr class="rule" />' +
              '<div><span class="label">Requests you have sent</span><p class="num" style="font-size:28px;margin-top:4px">' + s.requestsSent + '</p>' +
                '<span class="small muted">A request is not a confirmed booking until the supplier confirms it.</span></div>' +
            '</div></section>' +
        '</div>';

      return shell('', inner);
    });
  }

  /* ------------------------------ opportunities ------------------------------ */

  function viewOpportunities() {
    return api('/api/opportunities?scope=all').then(function (data) {
      var all = data.opportunities;
      var open = all.filter(function (o) { return !o.isOwner && o.status === 'open'; });
      var mine = all.filter(function (o) { return o.isOwner; });

      var render = function (list, emptyText) {
        if (!list.length) {
          return '<div class="empty"><h3>' + esc(emptyText) + '</h3>Nothing here yet.</div>';
        }
        return '<div class="rows">' + list.map(function (o) {
          return '<div class="row link" data-action="open-opp" data-id="' + esc(o.id) + '">' +
            '<div>' +
              '<h3>' + esc(o.title) + '</h3>' +
              '<div class="row-meta">' +
                '<span class="chip navy">' + esc(o.category) + '</span>' +
                '<span>' + esc(o.owner.name) + '</span>' +
                (o.owner.verified ? '<span class="chip green small">✓</span>' : '<span class="chip amber small">Pending</span>') +
                '<span>' + esc(range(o.dateFrom, o.dateTo)) + '</span>' +
                '<span>' + o.pax + ' guests</span>' +
                '<span>' + o.responseCount + ' answer' + (o.responseCount === 1 ? '' : 's') + '</span>' +
                '<span>' + esc(ago(o.createdAt)) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="row-actions">' + chip(o.status) +
              (o.myResponse ? '<span class="chip mono">You answered</span>' : '') +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      };

      var inner = head('Opportunity exchange',
        'What the network needs right now. Post a real requirement, answer with a rate, and record the agreement. This is the part of Zambezi Exchange that brings work in.',
        '<a class="btn" href="#/opportunities/new">Post an opportunity</a>') +
        verifiedBanner() +
        '<section class="card flush">' +
          '<div class="card-head">' +
            '<h2>Board</h2>' +
            '<div class="tabs">' +
              '<button class="tab active" data-tab="open">Open to you <span class="n">' + open.length + '</span></button>' +
              '<button class="tab" data-tab="mine">Your posts <span class="n">' + mine.length + '</span></button>' +
            '</div>' +
          '</div>' +
          '<div id="tab-open">' + render(open, 'No open opportunities') + '</div>' +
          '<div id="tab-mine" hidden>' + render(mine, 'You have not posted yet') + '</div>' +
        '</section>';

      return shell('opportunities', inner);
    });
  }

  function viewOpportunityNew() {
    var cats = (S.meta && S.meta.categories) || [];
    var areas = (S.meta && S.meta.areas) || [];
    var inner = head('Post an opportunity',
      'Describe a real commercial requirement. Verified partners see it and answer with their rate. You choose who to accept.',
      '<a class="btn secondary" href="#/opportunities">Cancel</a>') +
      verifiedBanner() +
      '<section class="card" style="max-width:760px">' +
        '<form data-form="create-opportunity">' +
          '<div class="field"><label for="title">What do you need?</label>' +
            '<input id="title" name="title" maxlength="120" placeholder="Reliable safari operator for Hwange day trips" required />' +
            '<span class="hint">One requirement per post. Be specific enough that a partner can price it.</span></div>' +
          '<div class="row-2">' +
            '<div class="field"><label for="category">Partner category</label><select id="category" name="category" required>' +
              cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="field"><label for="pax">Guests</label><input id="pax" name="pax" type="number" min="1" max="2000" value="2" required /></div>' +
          '</div>' +
          '<div class="row-2">' +
            '<div class="field"><label for="dateFrom">First date</label><input id="dateFrom" name="dateFrom" type="date" value="' + isoInDays(7) + '" required /></div>' +
            '<div class="field"><label for="dateTo">Last date</label><input id="dateTo" name="dateTo" type="date" value="' + isoInDays(30) + '" /></div>' +
          '</div>' +
          '<div class="field"><label>Operating areas</label><div class="checkgrid">' +
            areas.map(function (a) {
              return '<label class="check"><input type="checkbox" name="areas" value="' + esc(a) + '" />' + esc(a) + '</label>';
            }).join('') +
          '</div></div>' +
          '<div class="field"><label for="need">Details</label>' +
            '<textarea id="need" name="need" maxlength="1500" required placeholder="What is the job, what must the partner supply, how do you pay, and what commission do you expect?"></textarea>' +
            '<span class="hint">Include notice period, payment terms and commission. Vague posts get vague answers.</span></div>' +
          '<button class="btn" type="submit">Publish to the network</button>' +
        '</form>' +
      '</section>';
    return Promise.resolve(shell('opportunities', inner));
  }

  function viewOpportunity(id) {
    return api('/api/opportunities/' + encodeURIComponent(id)).then(function (data) {
      var o = data.opportunity;
      var canRespond = !o.isOwner && o.status === 'open' && !o.myResponse;
      var canRespondVerified = S.user.business.verification.status === 'verified';

      var responsesOwner = o.responses && o.responses.length
        ? '<div class="rows">' + o.responses.map(function (r) {
            return '<div class="row"><div>' +
              '<div class="row-meta" style="margin-top:0"><span class="avatar" style="width:24px;height:24px;font-size:10px">' + esc(initials(r.business.name)) + '</span>' +
              '<strong>' + esc(r.business.name) + '</strong>' +
              (r.business.verified ? '<span class="chip green small">✓ Verified</span>' : '') +
              '<span class="num">' + esc(money(r.ratePerPerson)) + ' per person</span>' +
              '<span>' + esc(ago(r.createdAt)) + '</span></div>' +
              '<p class="prose" style="margin-top:8px">' + esc(r.message) + '</p>' +
              '</div><div class="row-actions">' + chip(r.status) +
              (o.status === 'open' ? '<button class="btn small" data-action="respond-status" data-id="' + esc(r.id) + '" data-status="accepted">Accept</button>' +
                '<button class="btn small secondary" data-action="respond-status" data-id="' + esc(r.id) + '" data-status="declined">Decline</button>' : '') +
              '</div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>No answers yet</h3>Verified partners can see this post. It helps to call the two you want most.</div>';

      var respondForm = canRespond
        ? (canRespondVerified
            ? '<section class="card" style="margin-top:16px"><div class="card-head"><h2>Answer this opportunity</h2></div><div class="card-body">' +
              '<form data-form="create-response" data-id="' + esc(o.id) + '">' +
                '<div class="field"><label for="message">What you can deliver</label>' +
                  '<textarea id="message" name="message" maxlength="1200" required placeholder="Cover what you supply, your notice period, and the commission you offer the buyer."></textarea></div>' +
                '<div class="field" style="max-width:260px"><label for="ratePerPerson">Your rate per person (USD)</label>' +
                  '<input id="ratePerPerson" name="ratePerPerson" type="number" min="1" step="0.01" required /></div>' +
                '<button class="btn" type="submit">Send answer</button>' +
              '</form></div></section>'
            : '<div class="notice amber" style="margin-top:16px"><div>Your business must be verified before you can answer an opportunity.</div></div>')
        : '';

      var myResponse = o.myResponse
        ? '<section class="card" style="margin-top:16px"><div class="card-head"><h2>Your answer</h2>' + chip(o.myResponse.status) + '</div>' +
          '<div class="card-body"><p class="prose">' + esc(o.myResponse.message) + '</p>' +
          '<p class="small muted" style="margin-top:10px">Rate: ' + esc(money(o.myResponse.ratePerPerson)) + ' per person · sent ' + esc(ago(o.myResponse.createdAt)) + '</p></div></section>'
        : '';

      var ownerActions = o.isOwner && o.status === 'open'
        ? '<button class="btn secondary small" data-action="opp-status" data-id="' + esc(o.id) + '" data-status="closed">Close post</button>'
        : '';

      var inner = '<p class="small" style="margin-bottom:12px"><a href="#/opportunities">← Opportunity exchange</a></p>' +
        head(o.title, esc(o.owner.name) + ' · posted ' + esc(ago(o.createdAt)), ownerActions) +
        '<div class="detail-grid">' +
          '<div class="stack">' +
            '<section class="card"><div class="card-head"><h2>Requirement</h2>' + chip(o.status) + '</div>' +
              '<div class="card-body"><p class="prose">' + esc(o.need) + '</p>' +
              '<div class="row-meta" style="margin-top:14px">' + (o.areas || []).map(function (a) { return '<span class="chip navy">' + esc(a) + '</span>'; }).join('') + '</div>' +
              '</div></section>' +
            (o.isOwner
              ? '<section class="card flush"><div class="card-head"><h2>Answers</h2><span class="small muted">' + o.responses.length + ' received</span></div>' +
                '<div class="card-body" style="padding:0">' + responsesOwner + '</div></section>'
              : '') +
            respondForm +
            myResponse +
          '</div>' +
          '<aside class="card"><div class="card-head"><h2>Terms</h2></div><div class="card-body stack">' +
            '<div class="spec">' +
              '<div><span class="k">Partner type</span><span>' + esc(o.category) + '</span></div>' +
              '<div><span class="k">Guests</span><span class="num">' + o.pax + '</span></div>' +
              '<div><span class="k">Dates</span><span>' + esc(range(o.dateFrom, o.dateTo)) + '</span></div>' +
              '<div><span class="k">Posted by</span><span>' + esc(o.owner.name) + '</span></div>' +
              '<div><span class="k">Status</span><span>' + esc((STATUS[o.status] || {}).label || o.status) + '</span></div>' +
            '</div>' +
            '<p class="tiny muted">Accepting an answer records the agreement between the two businesses. It does not move money. Commission is settled directly between you.</p>' +
          '</aside>' +
        '</div>';
      return shell('opportunities', inner);
    });
  }

  /* ------------------------------ capacity ------------------------------ */

  function viewCapacity() {
    return api('/api/capacity?scope=all').then(function (data) {
      var all = data.capacity;
      var open = all.filter(function (c) { return !c.isOwner && c.status === 'posted' && !c.expired; });
      var mine = all.filter(function (c) { return c.isOwner; });

      var render = function (list, emptyText) {
        if (!list.length) return '<div class="empty"><h3>' + esc(emptyText) + '</h3>No listings here.</div>';
        return '<div class="rows">' + list.map(function (c) {
          return '<div class="row link" data-action="open-cap" data-id="' + esc(c.id) + '">' +
            '<div><h3>' + esc(c.title) + '</h3>' +
              '<div class="row-meta">' +
                '<span class="chip navy">' + esc(c.supplier.name) + '</span>' +
                (c.supplier.verified ? '<span class="chip green">✓</span>' : '') +
                '<span>' + esc(range(c.dateFrom, c.dateTo)) + '</span>' +
                '<span class="num">' + c.seats + ' seats</span>' +
                '<span class="num">' + esc(money(c.partnerRate)) + ' partner rate</span>' +
                (c.myRequest ? '<span class="chip mono">Your request: ' + esc((STATUS[c.myRequest.status] || {}).label || c.myRequest.status) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="row-actions">' +
              (c.expired ? chip('expired') : chip(c.status)) +
              (c.status === 'posted' ? '<span class="small muted">Closes ' + esc(shortDate(c.expiresAt)) + '</span>' : '') +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      };

      var inner = head('Capacity exchange',
        'Seats, rooms and vehicles released to the network at partner rates. A request becomes a booking only when the supplier confirms it.',
        '<a class="btn" href="#/capacity/new">Release capacity</a>') +
        verifiedBanner() +
        '<section class="card flush"><div class="card-head"><h2>Listings</h2>' +
          '<div class="tabs">' +
            '<button class="tab active" data-tab="open">Available <span class="n">' + open.length + '</span></button>' +
            '<button class="tab" data-tab="mine">Your listings <span class="n">' + mine.length + '</span></button>' +
          '</div></div>' +
          '<div id="tab-open">' + render(open, 'No capacity released') + '</div>' +
          '<div id="tab-mine" hidden>' + render(mine, 'You have released nothing yet') + '</div>' +
        '</section>';
      return shell('capacity', inner);
    });
  }

  function viewCapacityNew() {
    var inner = head('Release capacity',
      'Publish dated availability at a partner rate. Set an expiry so old listings close themselves.',
      '<a class="btn secondary" href="#/capacity">Cancel</a>') +
      verifiedBanner() +
      '<section class="card" style="max-width:760px">' +
        '<form data-form="create-capacity">' +
          '<div class="field"><label for="title">Listing title</label>' +
            '<input id="title" name="title" maxlength="120" required placeholder="Helicopter seats, 15 minute circuit" /></div>' +
          '<div class="field"><label for="service">Service</label>' +
            '<input id="service" name="service" maxlength="120" placeholder="Falls circuit 15 min" />' +
            '<span class="hint">Match the name you use in your profile so partners recognise it.</span></div>' +
          '<div class="row-2">' +
            '<div class="field"><label for="dateFrom">From</label><input id="dateFrom" name="dateFrom" type="date" value="' + isoInDays(2) + '" required /></div>' +
            '<div class="field"><label for="dateTo">To</label><input id="dateTo" name="dateTo" type="date" value="' + isoInDays(16) + '" /></div>' +
          '</div>' +
          '<div class="row-3">' +
            '<div class="field"><label for="seats">Seats or rooms</label><input id="seats" name="seats" type="number" min="1" value="4" required /></div>' +
            '<div class="field"><label for="partnerRate">Partner rate (USD)</label><input id="partnerRate" name="partnerRate" type="number" min="1" step="0.01" required /></div>' +
            '<div class="field"><label for="publicRate">Public rate (USD)</label><input id="publicRate" name="publicRate" type="number" min="0" step="0.01" /></div>' +
          '</div>' +
          '<div class="row-2">' +
            '<div class="field"><label for="expiresAt">Listing expires</label><input id="expiresAt" name="expiresAt" type="date" value="' + isoInDays(14) + '" required />' +
              '<span class="hint">Unconfirmed requests expire with the listing.</span></div>' +
          '</div>' +
          '<div class="field"><label for="notes">Conditions</label>' +
            '<textarea id="notes" name="notes" maxlength="800" placeholder="Departure times, minimum numbers, weight limits, what is included."></textarea></div>' +
          '<button class="btn" type="submit">Publish listing</button>' +
        '</form>' +
      '</section>';
    return Promise.resolve(shell('capacity', inner));
  }

  function viewCapacityDetail(id) {
    return api('/api/capacity?scope=all').then(function (data) {
      var c = data.capacity.filter(function (x) { return x.id === id; })[0];
      if (!c) throw new Error('Listing not found.');
      return c;
    }).then(function (c) {
      var verified = S.user.business.verification.status === 'verified';

      var requestRows = c.requests && c.requests.length
        ? '<div class="rows">' + c.requests.map(function (r) {
            return '<div class="row"><div>' +
              '<div class="row-meta" style="margin-top:0"><strong>' + esc(r.business.name) + '</strong>' +
              (r.business.verified ? '<span class="chip green small">✓ Verified</span>' : '<span class="chip amber small">Pending</span>') +
              '<span class="num">' + r.pax + ' seats</span>' +
              '<span class="num">' + esc(money(r.value)) + '</span>' +
              '<span>' + esc(ago(r.createdAt)) + '</span></div>' +
              (r.notes ? '<p class="small" style="margin-top:6px">' + esc(r.notes) + '</p>' : '') +
              '</div><div class="row-actions">' + chip(r.status) +
              (r.status === 'requested' && c.status === 'posted' && !c.expired
                ? '<button class="btn small" data-action="request-status" data-id="' + esc(r.id) + '" data-status="confirmed">Confirm</button>' +
                  '<button class="btn small secondary" data-action="request-status" data-id="' + esc(r.id) + '" data-status="declined">Decline</button>'
                : '') +
              (r.status === 'confirmed'
                ? '<button class="btn small secondary" data-action="request-status" data-id="' + esc(r.id) + '" data-status="fulfilled">Mark fulfilled</button>'
                : '') +
              '</div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>No requests yet</h3>Listings reach every verified business on the network.</div>';

      var requestForm = !c.isOwner
        ? (c.myRequest
            ? '<section class="card" style="margin-top:16px"><div class="card-head"><h2>Your request</h2>' + chip(c.myRequest.status) + '</div>' +
              '<div class="card-body"><p class="small">' + c.myRequest.pax + ' seats · recorded value ' + esc(money(c.myRequest.value)) + '</p>' +
              (c.myRequest.notes ? '<p class="prose" style="margin-top:6px">' + esc(c.myRequest.notes) + '</p>' : '') +
              '<p class="tiny muted" style="margin-top:10px">' +
                (c.myRequest.status === 'requested' ? 'The supplier has not confirmed yet. Treat this as pending until they do.' :
                 c.myRequest.status === 'confirmed' ? 'The supplier confirmed this booking.' :
                 c.myRequest.status === 'declined' ? 'The supplier declined this request.' :
                 c.myRequest.status === 'expired' ? 'The listing expired before the supplier answered. Send a new request if the capacity is still free.' :
                 c.myRequest.status === 'cancelled' ? 'You cancelled this request.' : 'This booking is complete.') +
              '</p>' +
              (['requested', 'confirmed'].indexOf(c.myRequest.status) > -1
                ? '<button class="btn danger small" style="margin-top:12px" data-action="request-status" data-id="' + esc(c.myRequest.id) + '" data-status="cancelled">Cancel request</button>' : '') +
              '</div></section>'
            : (c.status === 'posted' && !c.expired
                ? (verified
                    ? '<section class="card" style="margin-top:16px"><div class="card-head"><h2>Request seats</h2></div><div class="card-body">' +
                      '<form data-form="create-request" data-id="' + esc(c.id) + '">' +
                        '<div class="field" style="max-width:220px"><label for="pax">Guests</label>' +
                          '<input id="pax" name="pax" type="number" min="1" max="' + c.seats + '" value="2" required /></div>' +
                        '<div class="field"><label for="notes">Notes for the supplier</label>' +
                          '<textarea id="notes" name="notes" maxlength="600" placeholder="Client name, dates, times, any special requirement."></textarea></div>' +
                        '<button class="btn" type="submit">Send request</button>' +
                      '</form>' +
                      '<p class="tiny muted" style="margin-top:10px">This creates a request, not a booking. The supplier confirms or declines it.</p>' +
                      '</div></section>'
                    : '<div class="notice amber" style="margin-top:16px"><div>Your business must be verified before you can request capacity.</div></div>')
                : '<div class="notice" style="margin-top:16px"><div>This listing is closed. You cannot request it.</div></div>'))
        : '';

      var ownerList = c.isOwner
        ? '<section class="card flush" style="margin-top:16px"><div class="card-head"><h2>Requests</h2>' +
            '<span class="small muted">' + c.requests.length + ' received · ' + c.confirmedCount + ' confirmed</span></div>' +
            '<div class="card-body" style="padding:0">' + requestRows + '</div></section>' +
            (c.status === 'posted' ? '<div style="margin-top:12px"><button class="btn secondary small" data-action="close-capacity" data-id="' + esc(c.id) + '">Close listing now</button></div>' : '')
        : '';

      var inner = '<p class="small" style="margin-bottom:12px"><a href="#/capacity">← Capacity exchange</a></p>' +
        head(c.title, esc(c.supplier.name) + ' · ' + esc(range(c.dateFrom, c.dateTo)), '') +
        '<div class="detail-grid">' +
          '<div>' +
            '<section class="card"><div class="card-head"><h2>Release details</h2>' + (c.expired ? chip('expired') : chip(c.status)) + '</div>' +
              '<div class="card-body">' + (c.notes ? '<p class="prose">' + esc(c.notes) + '</p>' : '<p class="muted small">No conditions added.</p>') + '</div></section>' +
            ownerList +
            requestForm +
          '</div>' +
          '<aside class="card"><div class="card-head"><h2>Terms</h2></div><div class="card-body">' +
            '<div class="spec">' +
              '<div><span class="k">Seats released</span><span class="num">' + c.seats + '</span></div>' +
              '<div><span class="k">Partner rate</span><span class="num">' + esc(money(c.partnerRate)) + '</span></div>' +
              (c.publicRate ? '<div><span class="k">Public rate</span><span class="num">' + esc(money(c.publicRate)) + '</span></div>' : '') +
              '<div><span class="k">Supplier</span><span>' + esc(c.supplier.name) + '</span></div>' +
              '<div><span class="k">Available</span><span>' + esc(range(c.dateFrom, c.dateTo)) + '</span></div>' +
              '<div><span class="k">Expires</span><span>' + esc(fmtDate(c.expiresAt)) + '</span></div>' +
            '</div>' +
            '<p class="tiny muted" style="margin-top:12px">The supplier is merchant of record. Zambezi Exchange records the deal and invoices its network fee. It does not hold funds.</p>' +
          '</aside>' +
        '</div>';
      return shell('capacity', inner);
    });
  }

  /* ------------------------------ network ------------------------------ */

  function viewNetwork(search) {
    var q = search || '';
    var cats = (S.meta && S.meta.categories) || [];
    var url = '/api/network' + (q ? '?q=' + encodeURIComponent(q) : '');
    return api(url).then(function (data) {
      var list = data.businesses;
      var cards = list.length
        ? list.map(function (b) {
            return '<article class="card" style="display:grid;gap:10px">' +
              '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">' +
                '<div><h3 style="font-size:16px">' + esc(b.name) + '</h3>' +
                '<div class="small muted">' + esc(b.category) + ' · ' + esc(b.town) + '</div></div>' +
                verifiedChip(b) +
              '</div>' +
              '<p class="small" style="color:var(--ink-2)">' + esc((b.about || '').slice(0, 180)) + ((b.about || '').length > 180 ? '…' : '') + '</p>' +
              '<div class="row-meta">' + (b.areas || []).slice(0, 4).map(function (a) { return '<span class="chip navy">' + esc(a) + '</span>'; }).join('') + '</div>' +
              '<div class="small muted">' + (b.contactsVisible
                ? esc(b.email || '') + ' · ' + esc(b.phone || '')
                : 'Contact details are shown to verified businesses only.') + '</div>' +
              '<div><a class="btn secondary small" href="#/network/' + esc(b.id) + '">Open profile</a></div>' +
            '</article>';
          }).join('')
        : '<div class="empty"><h3>No match</h3>Try another category or search word.</div>';

      var contactsHidden = S.user.business && S.user.business.verification.status !== 'verified';
      var hideNote = contactsHidden
        ? '<div class="notice amber" style="margin-bottom:18px"><div><strong>Contact details are hidden from you.</strong> ' +
            'Your business is waiting for verification. Until the pilot team verifies it, you see each business name, category, town, about text and services, but email and phone stay hidden. Verified businesses see your email and phone. ' +
            '<a href="#/profile">Open your profile</a> to check your details.</div></div>'
        : '';

      var inner = head('Business network',
        'Verified tourism businesses on the pilot network. Contact details are shared with verified members only. A badge means the pilot team checked the licence number and contacts.',
        '') +
        hideNote +
        '<div class="toolbar" style="margin-bottom:18px">' +
          '<form data-form="network-search" style="display:flex;gap:8px;flex:1;min-width:240px">' +
            '<input type="search" name="q" placeholder="Search name, town or service" value="' + esc(q) + '" />' +
            '<button class="btn secondary" type="submit">Search</button>' +
          '</form>' +
        '</div>' +
        '<div class="grid-2">' + cards + '</div>';
      return shell('network', inner);
    });
  }

  function viewBusiness(id) {
    return api('/api/businesses/' + encodeURIComponent(id)).then(function (data) {
      var b = data.business;
      var services = (b.services || []).length
        ? '<div>' + b.services.map(function (s) {
            return '<div class="service"><div><strong>' + esc(s.name) + '</strong>' +
              (s.description ? '<div class="small muted">' + esc(s.description) + '</div>' : '') + '</div>' +
              '<div class="price">' + (s.fromPrice ? 'from ' + esc(money(s.fromPrice)) : '') + '</div></div>';
          }).join('') + '</div>'
        : '<p class="small muted">No services listed yet.</p>';

      var ops = (b.openOpportunities || []).length
        ? '<div class="rows">' + b.openOpportunities.map(function (o) {
            return '<div class="row link" data-action="open-opp" data-id="' + esc(o.id) + '"><div><h3>' + esc(o.title) + '</h3>' +
              '<div class="row-meta"><span class="chip navy">' + esc(o.category) + '</span><span>' + esc(ago(o.createdAt)) + '</span></div></div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>Nothing open</h3>This business has no open opportunities.</div>';

      var caps = (b.liveCapacity || []).length
        ? '<div class="rows">' + b.liveCapacity.map(function (c) {
            return '<div class="row link" data-action="open-cap" data-id="' + esc(c.id) + '"><div><h3>' + esc(c.title) + '</h3>' +
              '<div class="row-meta"><span>' + esc(range(c.dateFrom, c.dateTo)) + '</span><span class="num">' + c.seats + ' seats</span>' +
              '<span class="num">' + esc(money(c.partnerRate)) + '</span></div></div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>No capacity posted</h3></div>';

      var inner = '<p class="small" style="margin-bottom:12px"><a href="#/network">← Business network</a></p>' +
        '<div class="page-head"><div><h1>' + esc(b.name) + '</h1>' +
          '<p class="sub">' + esc(b.category) + ' · ' + esc(b.town) + ' · member since ' + esc(fmtDate(b.createdAt)) + '</p></div>' +
          '<div class="head-actions">' + verifiedChip(b) + (b.isOwn ? '<a class="btn secondary" href="#/profile">Edit profile</a>' : '') + '</div></div>' +
        '<div class="detail-grid">' +
          '<div class="stack">' +
            '<section class="card"><div class="card-head"><h2>About</h2></div><div class="card-body"><p class="prose">' + esc(b.about) + '</p></div></section>' +
            '<section class="card"><div class="card-head"><h2>Services</h2></div><div class="card-body">' + services + '</div></section>' +
            '<section class="card flush"><div class="card-head"><h2>Open opportunities</h2></div><div class="card-body" style="padding:0">' + ops + '</div></section>' +
            '<section class="card flush"><div class="card-head"><h2>Capacity on the network</h2></div><div class="card-body" style="padding:0">' + caps + '</div></section>' +
          '</div>' +
          '<aside class="card"><div class="card-head"><h2>Verification</h2></div><div class="card-body">' +
            '<div class="spec">' +
              '<div><span class="k">Status</span><span>' + esc(b.verification.status === 'verified' ? 'Verified' : 'Pending') + '</span></div>' +
              '<div><span class="k">Checked</span><span>' + esc(b.verification.verifiedAt ? fmtDate(b.verification.verifiedAt) : '—') + '</span></div>' +
              '<div><span class="k">Licence</span><span class="num">' + esc(b.ztaNumber || '—') + '</span></div>' +
              '<div><span class="k">Email</span><span>' + (b.contactsVisible || b.isOwn ? esc(b.email || '—') : 'Hidden until you are verified') + '</span></div>' +
              '<div><span class="k">Phone</span><span>' + (b.contactsVisible || b.isOwn ? esc(b.phone || '—') : 'Hidden until you are verified') + '</span></div>' +
              '<div><span class="k">Web</span><span>' + esc(b.website || '—') + '</span></div>' +
            '</div>' +
            '<div class="row-meta" style="margin-top:12px">' + (b.areas || []).map(function (a) { return '<span class="chip navy">' + esc(a) + '</span>'; }).join('') + '</div>' +
            (b.contactsVisible || b.isOwn ? '' : '<p class="tiny muted" style="margin-top:12px">Email and phone are hidden until the pilot team verifies your business.</p>') +
          '</aside>' +
        '</div>';
      return shell('network', inner);
    });
  }

  /* ------------------------------ profile ------------------------------ */

  function viewProfile() {
    return api('/api/businesses/' + encodeURIComponent(S.user.businessId)).then(function (data) {
      var b = data.business;
      var areas = (S.meta && S.meta.areas) || [];
      var cats = (S.meta && S.meta.categories) || [];
      var services = (b.services || []).concat([{ name: '', description: '', fromPrice: '' }]).slice(0, 20);

      var serviceRows = services.map(function (s) {
        return '<div class="row-3 service-row" style="margin-bottom:10px">' +
          '<input name="serviceName" placeholder="Service name" value="' + esc(s.name) + '" />' +
          '<input name="serviceDescription" placeholder="Short description" value="' + esc(s.description || '') + '" />' +
          '<input name="servicePrice" type="number" min="0" step="0.01" placeholder="From (USD)" value="' + esc(s.fromPrice || '') + '" />' +
        '</div>';
      }).join('');

      var verifyNote = b.verification.status === 'verified'
        ? '<div class="notice green"><div><strong>Verified.</strong> Checked ' + esc(fmtDate(b.verification.verifiedAt)) +
            '. If you change your licence number, the badge is removed until we check it again.</div></div>'
        : '<div class="notice amber"><div><strong>Verification pending.</strong> ' +
            esc(b.verification.note || 'The pilot team checks your licence number and contact details before you can trade.') +
            ' Email your ZTA certificate to the pilot team to speed this up.</div></div>';

      var inner = head('Business profile',
        'This is what partners see. Verification covers your licence number, contact details and operating areas.',
        '') +
        verifyNote +
        '<div class="detail-grid" style="margin-top:16px">' +
          '<section class="card"><form data-form="save-profile">' +
            '<div class="field"><label for="name">Business name</label><input id="name" name="name" value="' + esc(b.name) + '" maxlength="80" required /></div>' +
            '<div class="row-2">' +
              '<div class="field"><label for="category">Category</label><select id="category" name="category">' +
                cats.map(function (c) { return '<option value="' + esc(c) + '"' + (c === b.category ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="field"><label for="town">Town</label><input id="town" name="town" value="' + esc(b.town) + '" maxlength="60" /></div>' +
            '</div>' +
            '<div class="field"><label for="about">About the business</label><textarea id="about" name="about" maxlength="1200">' + esc(b.about) + '</textarea>' +
              '<span class="hint">Say what you sell, who you serve and what you need from partners.</span></div>' +
            '<div class="row-2">' +
              '<div class="field"><label for="email">Trade email</label><input id="email" name="email" type="email" value="' + esc(b.email) + '" /></div>' +
              '<div class="field"><label for="phone">Phone</label><input id="phone" name="phone" value="' + esc(b.phone) + '" /></div>' +
            '</div>' +
            '<div class="row-2">' +
              '<div class="field"><label for="website">Website</label><input id="website" name="website" value="' + esc(b.website || '') + '" /></div>' +
              '<div class="field"><label for="ztaNumber">Licence number</label><input id="ztaNumber" name="ztaNumber" value="' + esc(b.ztaNumber || '') + '" />' +
                '<span class="hint">ZTA or equivalent.</span></div>' +
            '</div>' +
            '<div class="field"><label>Operating areas</label><div class="checkgrid">' +
              areas.map(function (a) {
                var on = (b.areas || []).indexOf(a) > -1;
                return '<label class="check"><input type="checkbox" name="areas" value="' + esc(a) + '"' + (on ? ' checked' : '') + ' />' + esc(a) + '</label>';
              }).join('') +
            '</div></div>' +
            '<hr class="rule" style="margin:8px 0 16px" />' +
            '<div class="field"><label>Services</label><span class="hint">Leave a row empty to skip it. Prices are starting prices in USD.</span>' + serviceRows + '</div>' +
            '<button class="btn" type="submit">Save profile</button>' +
          '</form></section>' +
          '<aside class="card"><div class="card-head"><h2>Account</h2></div><div class="card-body stack">' +
            '<div class="spec">' +
              '<div><span class="k">Signed in as</span><span>' + esc(S.user.email) + '</span></div>' +
              '<div><span class="k">Role</span><span>' + esc(S.user.role === 'admin' ? 'Pilot admin' : (S.user.title || 'Owner')) + '</span></div>' +
              '<div><span class="k">Member since</span><span>' + esc(fmtDate(b.createdAt)) + '</span></div>' +
            '</div>' +
            '<p class="tiny muted">Only your own business can see and edit these records. Partners see your public profile, not your transactions.</p>' +
          '</aside>' +
        '</div>';
      return shell('profile', inner);
    });
  }

  /* ------------------------------ admin ------------------------------ */

  function viewAdmin() {
    return Promise.all([api('/api/admin/pending'), api('/api/admin/invites')]).then(function (res) {
      var data = res[0];
      var invites = res[1].invites;
      var pending = data.businesses;
      var cards = pending.length
        ? '<div class="rows">' + pending.map(function (b) {
            return '<div class="row"><div>' +
              '<h3>' + esc(b.name) + '</h3>' +
              '<div class="row-meta">' +
                '<span class="chip navy">' + esc(b.category) + '</span>' +
                '<span>' + esc(b.town) + '</span>' +
                              '<span class="num">' + esc(b.ztaNumber || 'no licence given') + '</span>' +
              '<span>' + esc(b.email) + '</span>' +
              '<span>' + esc(b.phone) + '</span>' +
              (b.inviteCode ? '<span class="chip mono">' + esc(b.inviteCode) + '</span>' : '<span class="chip navy">No invite</span>') +
              '</div>' +
              '<p class="small muted" style="margin-top:6px">' + esc((b.about || '').slice(0, 200)) + '</p>' +
              '</div><div class="row-actions">' +
              '<button class="btn small" data-action="verify" data-id="' + esc(b.id) + '">Verify</button>' +
              '<button class="btn small secondary" data-action="reject" data-id="' + esc(b.id) + '">Return</button>' +
              '</div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>Nothing waiting</h3>Every business on the network is verified.</div>';

      var audit = data.audit.map(function (a) {
        return '<div class="tl-item"><time>' + esc(ago(a.at)) + '</time><div>' + esc(a.action) +
          ' · ' + esc(a.businessName) + (a.detail ? ' · ' + esc(a.detail) : '') + '</div></div>';
      }).join('');

      var inviteRows = invites.length
        ? '<div class="rows">' + invites.map(function (inv) {
            var state = inv.status === 'open'
              ? { label: 'Waiting to be used', tone: 'amber' }
              : inv.status === 'used'
                ? { label: 'Used', tone: 'navy' }
                : { label: 'Withdrawn', tone: 'red' };
            return '<div class="row"><div>' +
              '<div class="row-meta" style="margin-top:0"><span class="chip mono">' + esc(inv.code) + '</span>' +
              '<strong>' + esc(inv.note) + '</strong>' +
              (inv.email ? '<span>' + esc(inv.email) + '</span>' : '') +
              (inv.business ? '<span>Joined as ' + esc(inv.business.name) + '</span>' : '') +
              '<span>' + esc(ago(inv.createdAt)) + '</span>' +
              (inv.email
                ? '<span class="chip ' + (inv.emailStatus === 'sent' ? 'green' : inv.emailStatus === 'failed' ? 'red' : 'amber') + '">' +
                    (inv.emailStatus === 'sent' ? 'Emailed' : inv.emailStatus === 'failed' ? 'Email failed' : 'Email off') + '</span>'
                : '') +
              '</div>' +
              '</div><div class="row-actions"><span class="chip ' + state.tone + '">' + esc(state.label) + '</span>' +
              (inv.status === 'open'
                ? '<button class="btn small secondary" data-action="copy-invite" data-code="' + esc(inv.code) + '">Copy code</button>' +
                  '<button class="btn small secondary" data-action="revoke-invite" data-id="' + esc(inv.id) + '">Withdraw</button>'
                : '') +
              '</div></div>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>No invites yet</h3>Invite the first business to start the pilot.</div>';

      var inviteCard = '<section class="card" style="margin-top:16px">' +
        '<div class="card-head"><h2>Invite a business</h2><span class="small muted">One code per business</span></div>' +
        '<p class="small muted" style="margin:8px 0 14px">A business joins only with a code. It can fill in its profile at once, but it cannot post, answer or request capacity until you verify it above.</p>' +
        (S.meta && S.meta.mailReady === false
          ? '<div class="notice amber" style="margin-bottom:14px"><div><strong>Email is off.</strong> The app has no email key yet, so it cannot send codes. Add the key to the app settings to switch sending on. Until then, create the code and copy it by hand.</div></div>'
          : '') +
        '<form data-form="create-invite">' +
          '<div class="row-2">' +
            '<div class="field"><label for="note">Who is it for?</label>' +
              '<input id="note" name="note" maxlength="160" placeholder="Kasane ground handler, met at the trade show" required /></div>' +
            '<div class="field"><label for="inviteEmail">Their email (optional)</label>' +
              '<input id="inviteEmail" name="email" type="email" />' +
              '<span class="hint">If you set it, only that address can use the code, and the code goes to that address by email.</span></div>' +
          '</div>' +
          '<button class="btn secondary" type="submit">Create and send invite</button>' +
        '</form>' +
      '</section>' +
      '<section class="card flush" style="margin-top:16px"><div class="card-head"><h2>Invite codes</h2>' +
        '<span class="small muted">' + invites.filter(function (i) { return i.status === 'open'; }).length + ' waiting to be used</span></div>' +
        '<div class="card-body" style="padding:0">' + inviteRows + '</div></section>';

      var inner = head('Pilot administration',
        'Check each business before it can trade. The audit log records who did what, so commission disputes have a record.',
        '') +
        '<section class="card flush"><div class="card-head"><h2>Awaiting verification</h2><span class="small muted">' + pending.length + ' open</span></div>' +
          '<div class="card-body" style="padding:0">' + cards + '</div></section>' +
        inviteCard +
        '<section class="card" style="margin-top:16px"><div class="card-head"><h2>Audit log</h2><span class="small muted">Most recent 60</span></div>' +
          '<div class="timeline" style="margin-top:12px">' + audit + '</div></section>';
      return shell('admin', inner);
    });
  }

  /* ------------------------------ forms ------------------------------ */

  function formValues(form) {
    var fd = new FormData(form);
    var values = {};
    fd.forEach(function (value, key) {
      if (key === 'areas') {
        values.areas = values.areas || [];
        values.areas.push(value);
      } else {
        values[key] = value;
      }
    });
    return values;
  }

  function showError(form, message) {
    var old = form.querySelector('.form-error');
    if (old) old.remove();
    var div = document.createElement('div');
    div.className = 'form-error';
    div.textContent = message;
    form.insertBefore(div, form.firstChild.nextSibling || form.firstChild);
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function submit(form, action) {
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'Working…'; }
    return action().then(function (result) {
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; }
      return result;
    }).catch(function (err) {
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; }
      showError(form, err.message);
    });
  }

  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();
    var kind = form.dataset.form;

    if (kind === 'login') {
      var lv = formValues(form);
      submit(form, function () {
        return api('/api/auth/login', 'POST', lv).then(function (res) {
          S.user = res.user;
          toast('Signed in.');
          go('/');
        });
      });
      return;
    }

    if (kind === 'register') {
      var jv = formValues(form);
      jv.code = String(jv.code || '').toUpperCase().replace(/\s+/g, '');
      submit(form, function () {
        return api('/api/auth/register', 'POST', jv).then(function (res) {
          S.user = res.user;
          toast('Access requested. You can fill in your profile while the team checks it.');
          go('/');
        });
      });
      return;
    }

    if (kind === 'create-invite') {
      var iv = formValues(form);
      submit(form, function () {
        return api('/api/admin/invites', 'POST', iv).then(function (res) {
          var inv = res.invite;
          if (inv.emailStatus === 'sent') {
            toast('Invite code ' + inv.code + ' sent to ' + inv.email + '.');
          } else if (inv.emailStatus === 'failed') {
            toast('Code ' + inv.code + ' created, but the email did not send. Copy the code below.');
          } else if (inv.emailStatus === 'not-configured') {
            toast('Code ' + inv.code + ' created. Email is off, so copy the code below.');
          } else {
            toast('Invite code ' + inv.code + ' created.');
          }
          route();
        });
      });
      return;
    }

    if (kind === 'create-opportunity') {
      var ov = formValues(form);
      submit(form, function () {
        return api('/api/opportunities', 'POST', ov).then(function (res) {
          toast('Opportunity published to the network.');
          go('/opportunities/' + res.opportunity.id);
        });
      });
      return;
    }

    if (kind === 'create-response') {
      var rv = formValues(form);
      submit(form, function () {
        return api('/api/opportunities/' + form.dataset.id + '/responses', 'POST', rv).then(function () {
          toast('Answer sent.');
          route();
        });
      });
      return;
    }

    if (kind === 'create-capacity') {
      var cv = formValues(form);
      submit(form, function () {
        return api('/api/capacity', 'POST', cv).then(function (res) {
          toast('Capacity released.');
          go('/capacity/' + res.capacity.id);
        });
      });
      return;
    }

    if (kind === 'create-request') {
      var qv = formValues(form);
      submit(form, function () {
        return api('/api/capacity/' + form.dataset.id + '/requests', 'POST', qv).then(function () {
          toast('Request sent. The supplier must confirm it.');
          route();
        });
      });
      return;
    }

    if (kind === 'save-profile') {
      var pv = formValues(form);
      var names = form.querySelectorAll('input[name="serviceName"]');
      var descriptions = form.querySelectorAll('input[name="serviceDescription"]');
      var prices = form.querySelectorAll('input[name="servicePrice"]');
      pv.services = [];
      for (var i = 0; i < names.length; i += 1) {
        if (names[i].value.trim()) {
          pv.services.push({
            name: names[i].value,
            description: descriptions[i].value,
            fromPrice: prices[i].value || 0,
          });
        }
      }
      submit(form, function () {
        return api('/api/businesses/' + S.user.businessId, 'PATCH', pv).then(function (res) {
          S.user.business = res.business;
          toast('Profile saved.');
          route();
        });
      });
      return;
    }

    if (kind === 'network-search') {
      var q = formValues(form).q || '';
      go('/network?q=' + encodeURIComponent(q));
    }
  });

  /* ------------------------------ actions ------------------------------ */

  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-action]');
    if (!el) return;
    var action = el.dataset.action;

    if (action === 'logout') {
      api('/api/auth/logout', 'POST', {}).then(function () {
        S.user = null;
        go('/');
      });
      return;
    }

    if (action === 'fill-login') {
      var email = document.getElementById('email');
      var password = document.getElementById('password');
      if (email) email.value = el.dataset.email;
      if (password) password.value = 'pilot2026';
      if (password) password.focus();
      return;
    }

    if (action === 'copy-invite') {
      var code = el.dataset.code;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          toast('Code ' + code + ' copied.');
        }).catch(function () {
          toast('Copy failed. Select the code and copy it by hand.', 'error');
        });
      } else {
        toast('Code ' + code, 'error');
      }
      return;
    }

    if (action === 'revoke-invite') {
      if (!window.confirm('Withdraw this invite code? The business cannot join with it afterwards.')) return;
      api('/api/admin/invites/' + el.dataset.id + '/revoke', 'POST', {})
        .then(function () { toast('Invite withdrawn.'); route(); })
        .catch(function (err) { toast(err.message, 'error'); });
      return;
    }

    if (action === 'open-opp') { go('/opportunities/' + el.dataset.id); return; }
    if (action === 'open-cap') { go('/capacity/' + el.dataset.id); return; }

    if (action === 'respond-status') {
      api('/api/responses/' + el.dataset.id, 'PATCH', { status: el.dataset.status })
        .then(function () {
          toast(el.dataset.status === 'accepted' ? 'Answer accepted. The deal is recorded.' : 'Answer declined.');
          route();
        })
        .catch(function (err) { toast(err.message, 'error'); });
      return;
    }

    if (action === 'opp-status') {
      api('/api/opportunities/' + el.dataset.id, 'PATCH', { status: el.dataset.status })
        .then(function () { toast('Opportunity closed.'); route(); })
        .catch(function (err) { toast(err.message, 'error'); });
      return;
    }

    if (action === 'request-status') {
      var labels = {
        confirmed: 'Request confirmed. The booking is now recorded.',
        declined: 'Request declined.',
        fulfilled: 'Booking marked fulfilled.',
        cancelled: 'Request cancelled.',
      };
      api('/api/requests/' + el.dataset.id, 'PATCH', { status: el.dataset.status })
        .then(function () { toast(labels[el.dataset.status] || 'Updated.'); route(); })
        .catch(function (err) { toast(err.message, 'error'); });
      return;
    }

    if (action === 'close-capacity') {
      api('/api/capacity/' + el.dataset.id, 'PATCH', { status: 'closed' })
        .then(function () { toast('Listing closed.'); route(); })
        .catch(function (err) { toast(err.message, 'error'); });
      return;
    }

    if (action === 'verify') {
      api('/api/admin/businesses/' + el.dataset.id + '/verify', 'POST', { decision: 'approve' })
        .then(function () { toast('Business verified.'); route(); })
        .catch(function (err) { toast(err.message, 'error'); });
      return;
    }

    if (action === 'reject') {
      var note = window.prompt('Why is this business not verified yet? The note is shown to them.', 'Licence document missing or unclear.');
      if (note === null) return;
      api('/api/admin/businesses/' + el.dataset.id + '/verify', 'POST', { decision: 'reject', note: note })
        .then(function () { toast('Returned to the business.'); route(); })
        .catch(function (err) { toast(err.message, 'error'); });
    }
  });

  // Board tabs
  document.addEventListener('click', function (event) {
    var tab = event.target.closest('.tab[data-tab]');
    if (!tab) return;
    var wrap = tab.closest('.card-head');
    wrap.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
    tab.classList.add('active');
    var name = tab.dataset.tab;
    var openPanel = document.getElementById('tab-open');
    var minePanel = document.getElementById('tab-mine');
    if (openPanel && minePanel) {
      openPanel.hidden = name !== 'open';
      minePanel.hidden = name !== 'mine';
    }
  });

  /* ------------------------------ router ------------------------------ */

  function parseHash() {
    var raw = (location.hash || '#/').replace(/^#/, '');
    if (!raw) raw = '/';
    var parts = raw.split('?');
    var path = parts[0];
    var search = parts[1] || '';
    var bits = path.split('/').filter(Boolean);
    return { bits: bits, search: search, path: path };
  }

  function route() {
    var r = parseHash();
    var bits = r.bits;
    window.scrollTo(0, 0);

    if (bits[0] === 'join') { renderJoin(); return; }

    if (!S.user) { renderLogin(); return; }

    var work;
    if (bits.length === 0) work = viewDashboard();
    else if (bits[0] === 'opportunities' && bits[1] === 'new') work = viewOpportunityNew();
    else if (bits[0] === 'opportunities' && bits[1]) work = viewOpportunity(bits[1]);
    else if (bits[0] === 'opportunities') work = viewOpportunities();
    else if (bits[0] === 'capacity' && bits[1] === 'new') work = viewCapacityNew();
    else if (bits[0] === 'capacity' && bits[1]) work = viewCapacityDetail(bits[1]);
    else if (bits[0] === 'capacity') work = viewCapacity();
    else if (bits[0] === 'network' && bits[1]) work = viewBusiness(bits[1]);
    else if (bits[0] === 'network') {
      var q = '';
      if (r.search) q = decodeURIComponent((r.search.match(/q=([^&]*)/) || [])[1] || '');
      work = viewNetwork(q);
    } else if (bits[0] === 'profile') work = viewProfile();
    else if (bits[0] === 'admin') work = viewAdmin();
    else work = viewDashboard();

    app.className = 'app-loading';
    app.innerHTML = '<div class="boot"><div class="boot-mark">ZE</div><p>Loading…</p></div>';

    Promise.resolve(work).then(function (html) {
      app.className = '';
      app.innerHTML = html;
    }).catch(function (err) {
      if (err.status === 401) {
        S.user = null;
        renderLogin('Your session ended. Sign in again.');
        return;
      }
      app.className = '';
      app.innerHTML = '<div class="content"><div class="notice amber"><div><strong>Could not load this page.</strong> ' +
        esc(err.message) + ' <a href="#/">Back to dashboard</a></div></div></div>';
    });
  }

  window.addEventListener('hashchange', route);

  /* ------------------------------ boot ------------------------------ */

  Promise.all([api('/api/me'), api('/api/meta')])
    .then(function (res) {
      S.meta = res[1];
      S.user = res[0].user;
      route();
    })
    .catch(function () {
      app.className = '';
      app.innerHTML = '<div class="content"><div class="notice amber"><div><strong>The pilot server is not responding.</strong> Start it with <span class="num">npm start</span> and reload.</div></div></div>';
    });
})();
