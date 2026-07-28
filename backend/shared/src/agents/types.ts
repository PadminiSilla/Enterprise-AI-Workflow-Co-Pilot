export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  type: string;
  payload?: any;
  timestamp: string;
}

export interface AgentIdentity {
  id: string;
  name: string;
}
