import { describe, it, expect } from 'vitest';
import * as storage from "@pelayo2010/storage";

describe('Paquete @pelayo2010/storage', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(storage)).toHaveLength(0);
  });

  it('debería tener tipos implementables (CoreStoragePort)', async () => {
    const ref: storage.StorageObjectRef = { bucket: "b1", path: "p1" };

    class FakeStoragePort implements storage.CoreStoragePort {
      getUrl(ref: storage.StorageObjectRef) {
        return Promise.resolve({ ok: true as const, value: { url: "http://example.com" } });
      }
      upload(ref: storage.StorageObjectRef, body: any) {
        return Promise.resolve({ ok: true as const, value: { ref } });
      }
      removeMany(refs: readonly storage.StorageObjectRef[]) {
        return Promise.resolve({ ok: true as const, value: refs });
      }
    }

    const fake = new FakeStoragePort();
    const result = await fake.getUrl(ref);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.url).toBe("http://example.com");
    }
  });
});
