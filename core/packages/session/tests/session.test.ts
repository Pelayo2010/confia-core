import { describe, it, expect, expectTypeOf } from 'vitest';
import * as session from "@pelayo2010/session";
import type { UUID } from "@pelayo2010/types";

describe('Paquete @pelayo2010/session', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(session)).toHaveLength(0);
  });

  it('debería tener tipos implementables (SessionSummaryPort)', async () => {
    const summary: session.UniversalSessionSummary = {
      id: "s1" as any,
      status: "completed" as any,
      startedAt: "2023-01-01T00:00:00Z" as any,
      disciplineId: "d1" as any,
    };

    class FakeSummaryPort implements session.SessionSummaryPort {
      listSummaries(): session.PortResult<any> {
        return Promise.resolve({
          ok: true,
          value: { items: [summary] }
        });
      }
    }

    const fake = new FakeSummaryPort();
    const result = await fake.listSummaries({} as any);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.items).toHaveLength(1);
    }
  });

  it('debería validar tipos de UniversalSession', () => {
    expectTypeOf<session.UniversalSession>().toBeObject();
    expectTypeOf<session.SessionId>().toBeString();
  });
});
