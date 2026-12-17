import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { base_url } from '../../../layout/Title';
import { isNativeApp } from '../../../nativeApp';
import { Capacitor, registerPlugin } from '@capacitor/core';

// The app's WebView has no passkeys of its own, so Android uses our native plugin. The iPhone app has none yet.
const androidApp = Capacitor.getPlatform() === 'android';
const Passkey = registerPlugin('Passkey');
export const passkeysSupported = () => androidApp || (!isNativeApp && browserSupportsWebAuthn());

const ask = async (action, options, inBrowser) => {
      if (!androidApp) return inBrowser({ optionsJSON: options });
      try {
            const { response } = await Passkey[action]({ request: JSON.stringify(options) });
            return JSON.parse(response);
      } catch (e) {
            throw Object.assign(new Error(e.message), { name: e.code || 'Error' });
      }
};

const call = async (path, { method = 'GET', body } = {}) => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${base_url}/passkey${path}`, {
            method,
            headers: { 'content-type': 'application/json', author: 'bright_future_soft', ...(androidApp ? { 'x-passkey-app': 'android' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: body && JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'Passkeys are not available on the server yet.');
      return json;
};

// The browser reports a closed or timed-out prompt as an error; say that in plain words.
export const passkeyMessage = (e) =>
      e.name === 'NotAllowedError' || e.name === 'AbortError' ? 'Passkey request was cancelled.'
            : e.name === 'InvalidStateError' ? 'This device already has a passkey for your account.'
                  : e.message;

export const signInWithPasskey = async () => {
      const { data } = await call('/login-options', { method: 'POST' });
      const response = await ask('get', data.options, startAuthentication);
      return call('/login', { method: 'POST', body: { challengeId: data.challengeId, response } });
};

export const addPasskey = async (password, name) => {
      const { data } = await call('/register-options', { method: 'POST', body: { password } });
      const response = await ask('create', data.options, startRegistration);
      await call('/register', { method: 'POST', body: { challengeId: data.challengeId, response, name } });
};

export const listPasskeys = async () => (await call('/')).data;
export const removePasskey = (id) => call(`/${id}`, { method: 'DELETE' });
