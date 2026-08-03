// Adaptador del dominio Realtime. El transporte concreto (WebSocket del
// proveedor) se inyecta como forma estructural: IMPORT_RULES R-5 prohíbe
// importar `@supabase/*` dentro de `packages/**` (incidencia I-46).

import type { AsyncResult } from "@pelayo2010/types";
import type {
  CoreRealtimePort,
  RealtimeChangeListener,
  RealtimeChannelHandle,
  RealtimeChannelName,
  RealtimeError,
  RealtimeSubscriptionSpec,
} from "@pelayo2010/realtime";
import { coreError, err, messageOf, ok } from "../result.js";

/** Canal del proveedor. */
export interface RealtimeChannelClient {
  on(
    event: string,
    filter: Readonly<Record<string, string | undefined>>,
    listener: (payload: unknown) => void,
  ): RealtimeChannelClient;
  subscribe(): RealtimeChannelClient;
  unsubscribe(): void | Promise<void>;
}

/** Cliente de tiempo real del proveedor. */
export interface RealtimeClient {
  channel(name: string): RealtimeChannelClient;
}

/** Nombre del evento de cambios de tabla en el proveedor. */
const CHANGE_EVENT = "postgres_changes";

/** Construye un `CoreRealtimePort` sobre el cliente inyectado. */
export function createRealtimePortAdapter(client: RealtimeClient): CoreRealtimePort {
  const subscribeChannel = async (
    channel: RealtimeChannelName,
    subscriptions: readonly RealtimeSubscriptionSpec[],
    onChange: RealtimeChangeListener,
  ): AsyncResult<RealtimeChannelHandle, RealtimeError> => {
    if (subscriptions.length === 0) {
      return err(
        coreError<RealtimeError["code"]>(
          "realtime/subscription-rejected",
          "at least one subscription is required",
          { channel },
        ),
      );
    }
    try {
      let handle = client.channel(channel);
      for (const spec of subscriptions) {
        handle = handle.on(
          CHANGE_EVENT,
          {
            event: spec.event ?? "*",
            schema: spec.schema ?? "public",
            table: spec.table,
            filter: spec.filter,
          },
          (payload) => {
            onChange(payload);
          },
        );
      }
      const subscribed = handle.subscribe();
      return ok({
        unsubscribe: () => {
          void Promise.resolve(subscribed.unsubscribe()).catch(() => undefined);
        },
      });
    } catch (cause) {
      return err(
        coreError<RealtimeError["code"]>(
          "realtime/provider-unavailable",
          `subscribe threw: ${messageOf(cause)}`,
          { channel },
        ),
      );
    }
  };

  return { subscribeChannel };
}