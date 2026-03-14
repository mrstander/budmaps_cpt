import { io, Socket } from 'socket.io-client';

export const socket: Socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:9002', {
    autoConnect: false, // We will connect manually when the user is logged in
});