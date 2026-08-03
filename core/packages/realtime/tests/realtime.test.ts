import { describe, it, expect } from 'vitest';
import * as realtime from "@pelayo2010/realtime";

describe('Paquete @pelayo2010/realtime', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(realtime)).toHaveLength(0);
  });

  it('debería tener tipos implementables (CoreRealtimePort)', async () => {
    class FakeRealtimePort implements realtime.CoreRealtimePort {
      subscribeChannel(channel: any, specs: any, onChange: any) {
        return Promise.resolve({
          ok: true as const,
          value: { unsubscribe: () => {} }
        });
      }
    }

    const fake = new FakeRealtimePort();
    const result = await fake.subscribeChannel("test" as any, [], () => {});
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(typeof result.value.unsubscribe).toBe('function');
    }
  });

  it('debería validar tipos de RealtimeSubscriptionSpec', () => {
    const spec: realtime.RealtimeSubscriptionSpec = {
      table: "users",
      event: "INSERT"
    };
    expect(spec.table).toBe("users");
  });
});
