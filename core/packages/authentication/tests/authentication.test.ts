import { describe, it, expect } from 'vitest';
import * as auth from "@pelayo2010/authentication";

const ok = <T>(value: T) => ({ ok: true as const, value });

describe('Paquete @pelayo2010/authentication', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(auth)).toHaveLength(0);
  });

  it('debería tener tipos implementables', async () => {
    // SignUpPort
    class FakeSignUpPort implements auth.SignUpPort {
      signUp(request: any) {
        return Promise.resolve(ok({
          identity: { type: "user", id: "id1" } as any,
          accessToken: "token",
          expiresAt: null
        }));
      }
    }
    const signUpFake = new FakeSignUpPort();
    expect((await signUpFake.signUp({} as any)).ok).toBe(true);

    // SessionObserverPort
    class FakeObserverPort implements auth.SessionObserverPort {
      onSessionChange(listener: any) {
        return { unsubscribe: () => {} };
      }
    }
    const observerFake = new FakeObserverPort();
    expect(typeof observerFake.onSessionChange(() => {}).unsubscribe).toBe('function');
  });
});
