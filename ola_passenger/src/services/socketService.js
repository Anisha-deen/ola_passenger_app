
import { io } from 'socket.io-client';
import { API_CONFIG } from '../config/apiConfig';

class SocketService {
  
  constructor() {
    this.socket = null;
  }

  connect() {
    if (!this.socket) {
      this.socket = io(API_CONFIG.SOCKET_URL, {
        transports: ['websocket'], // Use websocket for better performance in React Native
      });

      this.socket.on('connect', () => {
        console.log('Connected to Socket.IO Server');
      });

      this.socket.on('disconnect', () => {
        console.log('Disconnected from Socket.IO Server');
      });

      this.socket.on('connect_error', (error) => {
        // console.warn('Socket Connection Error:', error);
      });
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  emit(event, data) {
    if (this.socket) {
      this.socket.emit(event, data);
    } else {
      console.warn(`Socket not connected. Could not emit event: ${event}`);
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event) {
    if (this.socket) {
      this.socket.off(event);
    }
  }
}

const socketService = new SocketService();
export default socketService;
