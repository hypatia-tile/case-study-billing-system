import { openDatabase } from "./db/connection";
import { applySchema, Store } from "./db/store";
import { systemClock } from "./clock";
import { SimulatedPaymentProcessor } from "./processor/simulator";
import type { AppContext } from "@/application/context";

const globalRuntime = globalThis as typeof globalThis & {
  __billingContext?: AppContext;
};

export function getAppContext(): AppContext {
  if (!globalRuntime.__billingContext) {
    const db = openDatabase();
    applySchema(db);
    globalRuntime.__billingContext = {
      store: new Store(db),
      clock: systemClock,
      processor: new SimulatedPaymentProcessor(),
    };
  }
  return globalRuntime.__billingContext;
}
