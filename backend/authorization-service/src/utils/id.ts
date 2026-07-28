import crypto from "node:crypto";

export function id(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}
