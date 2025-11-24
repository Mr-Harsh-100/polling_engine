import net from 'net';

function checkRDP(host, port = 3389, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    
    socket.setTimeout(timeout);
    
    socket.on('connect', () => {
      // RDP connection successful
      resolve({
        status: 'Available',
        host,
        port,
        protocol: 'RDP'
      });
      socket.destroy();
    });
    
    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('RDP connection timeout'));
    });
    
    socket.on('error', (err) => {
      socket.destroy();
      reject(err);
    });
    
    socket.connect(port, host);
  });
}

// Basic RDP protocol check (simplified)
async function checkRDPProtocol(host, port = 3389) {
  try {
    const result = await checkRDP(host, port);
    return result;
  } catch (error) {
    throw new Error(`RDP service not available: ${error.message}`);
  }
}



export { checkRDP, checkRDPProtocol };