import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthDialog } from '../src/auth/AuthDialog';

export async function run() {
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  const provider = (globalThis as any).authProvider.auth;
  let signedIn = 0;
  const calls: Record<string, any[]> = {};
  const result: Record<string, any> = {};
  for (const name of ['signInWithPassword', 'signUp', 'resend', 'resetPasswordForEmail', 'updateUser', 'signInWithOAuth']) {
    provider[name] = async (...args: any[]) => { (calls[name] ??= []).push(args); return result[name] ?? { data: { session: null }, error: null }; };
  }
  let key = 0;
  async function render(mode: any = 'signin', ready = false, emailActionsEnabled = true) {
    await act(async () => root.render(<AuthDialog key={++key} initialMode={mode} recoveryReady={ready} emailActionsEnabled={emailActionsEnabled} initialError={null} onClose={() => {}} onSignedIn={() => signedIn++} />));
  }
  async function input(id: string, value: string) {
    await act(async () => {
      const el = host.querySelector<HTMLInputElement>('#'+id)!;
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  async function submit() { await act(async () => { host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
  async function click(text: string) { await act(async () => { [...host.querySelectorAll('button')].find(b => b.textContent === text)!.click(); }); }
  let passed = 0;
  const pass = (name: string) => { passed++; console.log('PASS', name); };
  try {
    await render(); await input('auth-email', 'person@example.test'); await input('auth-password', 'existing-password'); await submit();
    assert.equal(signedIn, 1); assert.equal(calls.signInWithPassword[0][0].email, 'person@example.test'); pass('login delegates to Supabase');
    await render('signup'); await input('auth-email', 'new@example.test'); await input('auth-password', 'a-long-password'); await input('auth-confirm', 'different-password'); await submit();
    assert.equal(calls.signUp, undefined); assert.match(host.textContent!, /same password/); pass('mismatched passwords block registration');
    await input('auth-password', 'a-long-password'); await input('auth-confirm', 'a-long-password'); await submit();
    assert.equal(calls.signUp[0][0].options.emailRedirectTo, 'https://bonwise.test/?auth=confirmed');
    assert.match(host.textContent!, /Check your inbox/); assert.equal(signedIn, 1);
    assert.equal(host.querySelector('button[type=submit]')!.hasAttribute('disabled'), true); pass('registration waits for verification with resend cooldown');
    await render('verify'); await input('auth-email', 'new@example.test'); await submit();
    assert.equal(calls.resend[0][0].type, 'signup'); pass('verification resend uses correct type');
    await render(); result.signInWithPassword = { error: { code: 'email_not_confirmed' } };
    await input('auth-email', 'new@example.test'); await input('auth-password', 'a-long-password'); await submit();
    assert.match(host.textContent!, /Check your inbox/); assert.equal(signedIn, 1); pass('unverified login offers confirmation');
    await render('forgot'); await input('auth-email', 'person@example.test'); await submit();
    assert.equal(calls.resetPasswordForEmail[0][1].redirectTo, 'https://bonwise.test/?auth=recovery');
    assert.match(host.textContent!, /If an account exists/); pass('password reset has recovery callback and generic message');
    await render('reset'); await input('auth-password', 'a-new-long-password'); await input('auth-confirm', 'a-new-long-password'); await submit();
    assert.equal(calls.updateUser, undefined); pass('expired recovery cannot update a password');
    await render('reset', true); await input('auth-password', 'a-new-long-password'); await input('auth-confirm', 'a-new-long-password'); await submit();
    assert.equal(calls.updateUser[0][0].password, 'a-new-long-password'); assert.equal(signedIn, 2); pass('valid recovery updates password');
    await render('signup'); result.signUp = { error: { code: 'over_email_send_rate_limit', message: 'PRIVATE PROVIDER DETAIL' } };
    await input('auth-email', 'new@example.test'); await input('auth-password', 'a-long-password'); await input('auth-confirm', 'a-long-password'); await submit();
    assert.match(host.textContent!, /Too many attempts/); assert.doesNotMatch(host.textContent!, /PRIVATE PROVIDER/); pass('rate limits shown without provider details');
    await render(); await click('Create an account'); assert.match(host.textContent!, /Create your account/); pass('registration reachable from login');
    await render(); let release: (value: any) => void;
    provider.signInWithPassword = () => new Promise(resolve => { release = resolve; });
    await input('auth-email', 'person@example.test'); await input('auth-password', 'existing-password');
    await act(async () => { host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    assert.equal(host.querySelector('button[type=submit]')!.hasAttribute('disabled'), true);
    await act(async () => release!({ error: null })); pass('pending request disables repeated submissions');
    await render(); const beforeGoogle = signedIn;
    await click('Continue with Google');
    assert.deepEqual(calls.signInWithOAuth[0][0], { provider: 'google', options: { redirectTo: 'https://bonwise.test/?auth=google' } });
    assert.equal(signedIn, beforeGoogle); pass('Google redirects through Supabase without assuming a session');
    await render('signup'); assert.ok([...host.querySelectorAll('button')].some(b => b.textContent === 'Continue with Google'));
    pass('Google is available for new accounts');
    await render('reset', true); assert.ok(!host.textContent!.includes('Continue with Google'));
    pass('password recovery does not offer a competing Google flow');
    await render(); result.signInWithOAuth = { error: { message: 'PRIVATE OAUTH DETAIL' } };
    await click('Continue with Google');
    assert.match(host.textContent!, /Google sign-in could not start/); assert.doesNotMatch(host.textContent!, /PRIVATE OAUTH/);
    pass('Google startup failure is recoverable and sanitized');
    await render(); let releaseGoogle: (value: any) => void; let googleCount = 0;
    provider.signInWithOAuth = () => { googleCount++; return new Promise(resolve => { releaseGoogle = resolve; }); };
    await click('Continue with Google'); await click('Continue with Google');
    assert.equal(googleCount, 1); assert.equal(host.querySelector('input')!.disabled, true);
    await act(async () => releaseGoogle!({ error: null }));
    pass('pending Google request blocks duplicate and email submissions');
    await render('signin', false, false);
    for (const label of ['Create an account', 'Forgot password?', 'Resend verification email']) {
      assert.ok(![...host.querySelectorAll('button')].some(b => b.textContent === label));
    }
    assert.ok(host.textContent!.includes('Continue with Google'));
    assert.ok(host.querySelector('#auth-password'));
    pass('normal login keeps Google and password login without email account actions');
    await render('signup', false, false);
    assert.equal(host.querySelector('#auth-confirm'), null);
    assert.match(host.textContent!, /Welcome to Bonwise/);
    assert.ok(host.textContent!.includes('Continue with Google'));
    pass('landing registration entry opens supported sign-in instead of hidden email signup');
    await render('signin', false, false);
    provider.signInWithPassword = async () => ({ error: { code: 'email_not_confirmed' } });
    await input('auth-email', 'new@example.test'); await input('auth-password', 'a-long-password'); await submit();
    assert.match(host.textContent!, /not activated/);
    assert.ok(![...host.querySelectorAll('button')].some(b => b.textContent?.includes('Resend')));
    pass('unconfirmed email does not expose disabled resend flow');
    console.log(`${passed} authentication interaction checks passed (simulated provider; no emails sent).`);
  } finally { await act(async () => root.unmount()); host.remove(); }
}
