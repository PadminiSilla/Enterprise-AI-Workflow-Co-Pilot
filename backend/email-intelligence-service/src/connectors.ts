export type EmailMessage = {
  id: string;
  subject: string;
  from: string;
  body: string;
  receivedAt: string;
};

export interface EmailConnector {
  provider: "imap" | "gmail";
  fetchMessage(messageId: string): Promise<EmailMessage>;
}

export class ImapConnector implements EmailConnector {
  provider = "imap" as const;

  async fetchMessage(messageId: string): Promise<EmailMessage> {
    return {
      id: messageId,
      subject: "IMAP message placeholder",
      from: "imap@example.com",
      body: "IMAP connector abstraction is ready for node-imap or vendor SDK integration.",
      receivedAt: new Date().toISOString()
    };
  }
}

export class GmailConnector implements EmailConnector {
  provider = "gmail" as const;

  async fetchMessage(messageId: string): Promise<EmailMessage> {
    return {
      id: messageId,
      subject: "Gmail message placeholder",
      from: "gmail@example.com",
      body: "Gmail connector abstraction is ready for Google API integration.",
      receivedAt: new Date().toISOString()
    };
  }
}
