import { describe, expect, it } from 'vitest';

import { isPushEndpoint } from '@/lib/push-endpoint';

describe('isPushEndpoint', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QGx',
    'https://wns2-par02p.notify.windows.com/w/?token=x',
  ])('aceita %s', (u) => expect(isPushEndpoint(u)).toBe(true));

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com.evil.example/x',
    'https://evil.example/?h=fcm.googleapis.com',
    'https://localhost/x',
    'https://169.254.169.254/latest',
    'https://fcm.googleapis.com:8443/x',
    'nada',
  ])('recusa %s', (u) => expect(isPushEndpoint(u)).toBe(false));
});
