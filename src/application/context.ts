import type { Clock } from "@/infrastructure/clock";
import type { PaymentProcessor } from "@/infrastructure/processor/simulator";
import type { Store } from "@/infrastructure/db/store";

export type AppContext = {
  store: Store;
  clock: Clock;
  processor: PaymentProcessor;
};
