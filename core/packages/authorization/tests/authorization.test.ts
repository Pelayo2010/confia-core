import { describe, it, expect } from 'vitest';
import * as authz from "@pelayo2010/authorization";

describe('Paquete @pelayo2010/authorization', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(authz)).toHaveLength(0);
  });

  it('debería tener tipos implementables (RoleCheckPort)', async () => {
    class FakeRoleCheckPort implements authz.RoleCheckPort {
      hasRole(query: any) {
        return Promise.resolve({ ok: true as const, value: true });
      }
      decide(query: any) {
        return Promise.resolve({ ok: true as const, value: { allowed: true } });
      }
    }

    const fake = new FakeRoleCheckPort();
    const result = await fake.hasRole({ actorId: "a", action: "b", resource: "c" } as any);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe(true);
    }
  });

  it('debería validar tipos de ScopedRole', () => {
    const role: authz.ScopedRole = {
      name: "admin" as any,
      scope: "global"
    };
    expect(role.name).toBe("admin");
    expect(role.scope).toBe("global");
  });
});
