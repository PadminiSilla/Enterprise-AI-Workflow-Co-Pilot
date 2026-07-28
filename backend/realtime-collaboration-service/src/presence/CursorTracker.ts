import { PresenceManager } from "./PresenceManager";
import type { CursorState } from "../types";

export class CursorTracker {
  constructor(private readonly presence = new PresenceManager()) {}

  async move(roomId: string, userId: string, cursor: CursorState) {
    await this.presence.cursor(roomId, userId, cursor);
  }
}
