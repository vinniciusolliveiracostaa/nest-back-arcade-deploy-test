export interface AuthenticatedSocket {
  id: string;
  userId?: string;
  handshake: {
    address: string;
    auth?: { token?: string };
    headers?: { authorization?: string };
    query?: { token?: string };
  };
  emit: (event: string, data: any) => void;
  disconnect: () => void;
  join: (room: string) => void;
  leave: (room: string) => void;
  rooms: Set<string>;
}
