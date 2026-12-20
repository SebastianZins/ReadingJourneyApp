export type TJob = { run: () => Promise<void>; fail: (reason: unknown) => void };
