import { describe, it, expect } from 'vitest';
import * as identity from "@pelayo2010/identity";
import type { UUID } from "@pelayo2010/types";

describe('Paquete @pelayo2010/identity', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(identity)).toHaveLength(0);
  });

  it('debería tener tipos implementables (CoreIdentityPort)', async () => {
    const mockIdentity: identity.CoreIdentity = {
      id: "id1" as any,
      status: "active",
      profile: { firstName: "Test", lastName: "User" },
      roles: []
    };

    class FakeIdentityPort implements identity.CoreIdentityPort {
      getCurrentIdentity() {
        return Promise.resolve({ ok: true as const, value: mockIdentity });
      }
      getIdentityById(id: any) {
        return Promise.resolve({ ok: true as const, value: mockIdentity });
      }
    }

    const fake = new FakeIdentityPort();
    const result = await fake.getCurrentIdentity();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value?.profile.firstName).toBe("Test");
    }
  });
});
