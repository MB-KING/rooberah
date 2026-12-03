import { randomInt } from "crypto";

/** Negative id so a deleted row keeps its history without holding the real Telegram id. */
export function releasedTelegramId() {
  const value = BigInt(randomInt(1, 2 ** 31 - 1)) * 1_000_000_000n + BigInt(Date.now());
  return -value;
}
