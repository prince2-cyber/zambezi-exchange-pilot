'use strict';

// Sends email through Resend (https://resend.com).
// Set RESEND_API_KEY to switch it on. RESEND_FROM is the sender address; it
// must be on a domain that is verified in the Resend account.

function config() {
  return {
    key: process.env.RESEND_API_KEY || '',
    from: process.env.RESEND_FROM || 'Zambezi Exchange <onboarding@resend.dev>',
    endpoint: process.env.RESEND_ENDPOINT || 'https://api.resend.com/emails',
  };
}

function ready() {
  return Boolean(config().key);
}

function fromAddress() {
  return config().from;
}

// Never throws: a failed email must not stop the invite from being created.
async function sendMail({ to, subject, text }) {
  const { key, from, endpoint } = config();
  if (!key) {
    return { ok: false, status: 'not-configured', error: 'No email key is set.' };
  }
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + key,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    const body = await res.text();
    if (!res.ok) {
      return { ok: false, status: 'failed', error: 'Resend returned ' + res.status + ': ' + body.slice(0, 300) };
    }
    let id = '';
    try {
      id = JSON.parse(body).id || '';
    } catch (err) {
      id = '';
    }
    return { ok: true, status: 'sent', id };
  } catch (err) {
    return { ok: false, status: 'failed', error: err.message };
  }
}

module.exports = { ready, fromAddress, sendMail };
