export type Clock = {
  now(): Date;
  today(): string;
  timestamp(): string;
};

export const systemClock: Clock = {
  now() {
    return new Date();
  },
  today() {
    return this.now().toISOString().slice(0, 10);
  },
  timestamp() {
    return this.now().toISOString();
  },
};

export function fixedClock(isoDate: string, isoTimestamp = `${isoDate}T09:00:00.000Z`): Clock {
  return {
    now() {
      return new Date(isoTimestamp);
    },
    today() {
      return isoDate;
    },
    timestamp() {
      return isoTimestamp;
    },
  };
}
