import { describe, it, expect } from 'vitest';
import * as ra from "@pelayo2010/relationship-authorization";
import type { Timestamp } from "@pelayo2010/types";

describe('Paquete @pelayo2010/relationship-authorization', () => {
  describe('Tipos', () => {
    it('debería tener tipos de puerto implementables', async () => {
      class FakeRAPort implements ra.CoreRelationshipAuthorizationPort {
        canActOnBehalfOf(query: ra.RelationshipAuthorizationQuery) {
          return Promise.resolve({ ok: true as const, value: true });
        }
        listRelationships(actorId: any) {
          return Promise.resolve({ ok: true as const, value: [] });
        }
      }
      const fake = new FakeRAPort();
      const res = await fake.canActOnBehalfOf({ actorId: "a" as any, subjectId: "b" as any, capability: "c" });
      expect(res.ok).toBe(true);
    });

    it('debería exportar funciones de runtime', () => {
      expect(typeof ra.sameEntity).toBe('function');
      expect(typeof ra.evaluatePermission).toBe('function');
    });
  });

  describe('sameEntity', () => {
    it('debería devolver true para entidades iguales', () => {
      const e1 = { type: 'User', id: '1' };
      const e2 = { type: 'User', id: '1' };
      expect(ra.sameEntity(e1, e2)).toBe(true);
    });

    it('debería devolver false para tipos distintos', () => {
      const e1 = { type: 'User', id: '1' };
      const e2 = { type: 'Admin', id: '1' };
      expect(ra.sameEntity(e1, e2)).toBe(false);
    });

    it('debería devolver false para ids distintos', () => {
      const e1 = { type: 'User', id: '1' };
      const e2 = { type: 'User', id: '2' };
      expect(ra.sameEntity(e1, e2)).toBe(false);
    });
  });

  describe('normalizeScope', () => {
    it('debería convertir undefined a null', () => {
      expect(ra.normalizeScope(undefined)).toBeNull();
    });

    it('debería mantener null como null', () => {
      expect(ra.normalizeScope(null)).toBeNull();
    });

    it('debería mantener el valor del ámbito', () => {
      expect(ra.normalizeScope('org:123')).toBe('org:123');
    });
  });

  describe('scopeMatches', () => {
    it('debería devolver true si la concesión no tiene ámbito (comodín)', () => {
      expect(ra.scopeMatches(null, 'any')).toBe(true);
      expect(ra.scopeMatches(undefined, 'any')).toBe(true);
    });

    it('debería devolver true si los ámbitos coinciden exactamente', () => {
      expect(ra.scopeMatches('a', 'a')).toBe(true);
    });

    it('debería devolver false si los ámbitos son distintos y la concesión tiene uno', () => {
      expect(ra.scopeMatches('a', 'b')).toBe(false);
      expect(ra.scopeMatches('a', null)).toBe(false);
    });
  });

  describe('isGrantActive', () => {
    const now = 1000 as Timestamp;
    const baseGrant: ra.PermissionGrant = {
      id: 'g1' as any,
      actorId: 'a1' as any,
      subject: { type: 'T', id: 'S' },
      permission: 'P',
      grantedAt: 500 as Timestamp,
    };

    it('debería ser activa si no ha expirado ni revocado', () => {
      expect(ra.isGrantActive(baseGrant, now)).toBe(true);
    });

    it('debería ser inactiva si fue revocada', () => {
      expect(ra.isGrantActive({ ...baseGrant, revokedAt: 800 as Timestamp }, now)).toBe(false);
    });

    it('debería ser inactiva si ha expirado', () => {
      expect(ra.isGrantActive({ ...baseGrant, expiresAt: 900 as Timestamp }, now)).toBe(false);
      expect(ra.isGrantActive({ ...baseGrant, expiresAt: 1000 as Timestamp }, now)).toBe(false);
    });

    it('debería ser inactiva si aún no ha comenzado', () => {
      expect(ra.isGrantActive({ ...baseGrant, grantedAt: 1100 as Timestamp }, now)).toBe(false);
    });
  });

  describe('grantMatchesQuery', () => {
    const at = 1000 as Timestamp;
    const actorId = 'a1' as any;
    const subject = { type: 'T', id: 'S' };
    const permission = 'P';
    
    const grant: ra.PermissionGrant = {
      id: 'g1' as any,
      actorId,
      subject,
      permission,
      grantedAt: 500 as Timestamp,
      scope: 'S1'
    };

    const query: ra.PermissionQuery = { actorId, subject, permission, scope: 'S1' };

    it('debería coincidir si todos los campos coinciden', () => {
      expect(ra.grantMatchesQuery(grant, query, at)).toBe(true);
    });

    it('debería coincidir si el grant es comodín (scope null)', () => {
      expect(ra.grantMatchesQuery({ ...grant, scope: null }, query, at)).toBe(true);
    });

    it('debería fallar si el actor es distinto', () => {
      expect(ra.grantMatchesQuery(grant, { ...query, actorId: 'other' as any }, at)).toBe(false);
    });

    it('debería fallar si el permiso es distinto', () => {
      expect(ra.grantMatchesQuery(grant, { ...query, permission: 'other' }, at)).toBe(false);
    });

    it('debería fallar si el subject es distinto', () => {
      expect(ra.grantMatchesQuery(grant, { ...query, subject: { type: 'T', id: 'other' } }, at)).toBe(false);
    });

    it('debería fallar si el scope es distinto y el grant no es comodín', () => {
      expect(ra.grantMatchesQuery(grant, { ...query, scope: 'other' }, at)).toBe(false);
    });
  });

  describe('evaluatePermission', () => {
    const at = 1000 as Timestamp;
    const actorId = 'a1' as any;
    const subject = { type: 'T', id: 'S' };
    const query: ra.PermissionQuery = { actorId, subject, permission: 'P' };

    it('debería permitir si hay un grant que coincida', () => {
      const grants: ra.PermissionGrant[] = [{
        id: 'g1' as any,
        actorId,
        subject,
        permission: 'P',
        grantedAt: 500 as Timestamp,
      }];
      const result = ra.evaluatePermission(grants, query, at);
      expect(result.allowed).toBe(true);
      expect(result.matchedGrant?.id).toBe('g1');
    });

    it('debería denegar si no hay grants', () => {
      expect(ra.evaluatePermission([], query, at).allowed).toBe(false);
    });

    it('debería denegar si ninguno de los grants coincide', () => {
      const grants: ra.PermissionGrant[] = [{
        id: 'g1' as any,
        actorId: 'other' as any,
        subject,
        permission: 'P',
        grantedAt: 500 as Timestamp,
      }];
      expect(ra.evaluatePermission(grants, query, at).allowed).toBe(false);
    });
  });
});
