import { describe, it, expect, expectTypeOf } from 'vitest';
import * as ports from "@pelayo2010/ports";
import type { AsyncResult, UUID } from "@pelayo2010/types";

const ok = <T>(value: T) => ({ ok: true as const, value });

describe('Paquete @pelayo2010/ports', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(ports)).toHaveLength(0);
  });

  it('implementa un doble para cada interfaz de puerto principal', async () => {
    // IdentityPort
    const identityFake: ports.IdentityPort<any> = {
      getCurrentIdentity: () => Promise.resolve(ok(null)),
      getIdentityById: () => Promise.resolve(ok(null)),
    };
    expect((await identityFake.getCurrentIdentity()).ok).toBe(true);

    // AuthenticationPort
    const authFake: ports.AuthenticationPort<any> = {
      signIn: () => Promise.resolve(ok({})),
      signOut: () => Promise.resolve(ok(undefined)),
      getSession: () => Promise.resolve(ok(null)),
      refresh: () => Promise.resolve(ok({})),
    };
    expect((await authFake.signOut()).ok).toBe(true);

    // AuthorizationPort
    const authzFake: ports.AuthorizationPort<any> = {
      can: () => Promise.resolve(ok(true)),
      getRoles: () => Promise.resolve(ok([])),
    };
    expect((await authzFake.can({} as any)).ok).toBe(true);

    // RelationshipAuthorizationPort
    const raFake: ports.RelationshipAuthorizationPort<any> = {
      canActOnBehalfOf: () => Promise.resolve(ok(true)),
      listRelationships: () => Promise.resolve(ok([])),
    };
    expect((await raFake.canActOnBehalfOf({} as any)).ok).toBe(true);

    // SessionRepositoryPort
    const sessionRepoFake: ports.SessionRepositoryPort<any> = {
      findById: () => Promise.resolve(ok(null)),
      list: () => Promise.resolve(ok({ items: [] })),
      save: (s) => Promise.resolve(ok(s)),
      delete: () => Promise.resolve(ok(undefined)),
    };
    expect((await sessionRepoFake.list({})).ok).toBe(true);

    // StoragePort
    const storageFake: ports.StoragePort = {
      upload: (ref) => Promise.resolve(ok(ref)),
      download: () => Promise.resolve(ok(new ArrayBuffer(0))),
      remove: () => Promise.resolve(ok(undefined)),
      getMetadata: () => Promise.resolve(ok({ size: 0 })),
      createSignedUrl: () => Promise.resolve(ok('')),
    };
    expect((await storageFake.getMetadata({} as any)).ok).toBe(true);

    // RealtimePort
    const realtimeFake: ports.RealtimePort = {
      subscribe: () => Promise.resolve(ok({ unsubscribe: () => {} })),
      publish: () => Promise.resolve(ok(undefined)),
    };
    expect((await realtimeFake.publish({} as any)).ok).toBe(true);

    // VisionPort
    const visionFake: ports.VisionPort<any, any> = {
      analyze: () => Promise.resolve(ok({})),
      analyzeSequence: () => Promise.resolve(ok([])),
    };
    expect((await visionFake.analyze({})).ok).toBe(true);

    // JointCuePort
    const jointCueFake: ports.JointCuePort<any, any> = {
      getCue: () => Promise.resolve(ok(null)),
    };
    expect((await jointCueFake.getCue({} as any)).ok).toBe(true);
  });

  it('debería definir correctamente la estructura de Page y PageRequest', () => {
    const request: ports.PageRequest = { limit: 10, cursor: 'abc' };
    const page: ports.Page<string> = { items: ['a', 'b'], nextCursor: 'def' };
    expect(request.limit).toBe(10);
    expect(page.items).toContain('a');
    expectTypeOf<ports.Page<number>>().toMatchTypeOf<{ items: readonly number[], nextCursor?: string }>();
  });

  it('debería validar tipos de AuthorizationPort', () => {
    expectTypeOf<ports.AuthorizationPort<string>>().toMatchTypeOf<{
      can: (query: ports.AuthorizationQuery) => ports.PortResult<boolean>;
      getRoles: (actorId: ports.ActorId) => ports.PortResult<readonly string[]>;
    }>();
  });
});
