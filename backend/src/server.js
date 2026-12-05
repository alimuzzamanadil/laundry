import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { initSocket } from './shared/utils/socket.js';

const PORT = env.PORT;
const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.log(`🧺 Laundry System Server running in ${env.NODE_ENV} mode on port ${PORT}`);
});
