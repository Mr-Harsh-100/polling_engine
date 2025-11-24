import chalk from 'chalk';
import os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';
import { connectSSH, executeSSHCommand } from './protocols/ssh.js';
import { PowerShellManager, windowsCommands, winRMSetupCommands } from './protocols/powershell.js';
import { getSetupCommands } from './commands/setup-commands.js';

const execAsync = promisify(exec);

async function pollDevice(config) {
  const { ip, protocol, username, password, timeout = 5000, sshPort = 22, winrmPort = 5985 } = config;

  console.log(chalk.blue.bold(`\n🔍 Checking availability of ${chalk.cyan(ip)}...`));

  // Check if device is reachable
  const isAlive = await checkDeviceAvailability(ip);
  
  if (!isAlive) {
    console.log(chalk.red.bold('❌ Device is not reachable'));
    console.log(chalk.yellow('💡 Please check:'));
    console.log(chalk.white('  • Network connectivity'));
    console.log(chalk.white('  • IP address configuration'));
    console.log(chalk.white('  • Firewall settings'));
    console.log(chalk.white('  • Device power status'));
    return;
  }

  console.log(chalk.green.bold('✅ Device is reachable'));

  // Check protocol availability
  try {
    if (protocol === 'ssh') {
      await pollViaSSH(ip, username, password, sshPort, timeout);
    } else if (protocol === 'powershell') {
      await pollViaPowerShell(ip, username, password, winrmPort, timeout);
    }
  } catch (error) {
    console.log(chalk.red.bold(`❌ ${protocol.toUpperCase()} connection failed: ${error.message}`));
    provideSetupInstructions(ip, protocol, username, password);
  }
}

async function checkDeviceAvailability(ip) {
  try {
    console.log(chalk.gray('  Testing connectivity...'));
    
    // Method 1: Using native OS ping command
    const isReachable = await pingWithOS(ip);
    
    if (isReachable) {
      console.log(chalk.green('  ✅ Ping successful'));
      return true;
    }

    // Method 2: Try TCP port scan for common ports
    console.log(chalk.yellow('  ⚠️  Ping failed, checking common ports...'));
    const commonPorts = protocol === 'ssh' ? [22, 80, 443] : [5985, 5986, 80, 443];
    
    for (const port of commonPorts) {
      if (await checkPort(ip, port)) {
        console.log(chalk.green(`  ✅ Port ${port} is open`));
        return true;
      }
    }

    console.log(chalk.red('  ❌ All connectivity tests failed'));
    return false;
    
  } catch (error) {
    console.log(chalk.red(`  ❌ Error during availability check: ${error.message}`));
    return false;
  }
}

async function pingWithOS(ip) {
  try {
    const platform = os.platform();
    let command;

    if (platform === 'win32') {
      // Windows
      command = `ping -n 2 -w 2000 ${ip}`;
    } else {
      // Linux/macOS
      command = `ping -c 2 -W 2 ${ip}`;
    }

    const { stdout } = await execAsync(command);
    
    // Check ping output for success indicators
    if (platform === 'win32') {
      return stdout.includes('Reply from') || stdout.includes('bytes=');
    } else {
      return stdout.includes('bytes from') || stdout.includes('ttl=');
    }
  } catch (error) {
    return false;
  }
}

async function checkPort(ip, port) {
  return new Promise((resolve) => {
    import('net').then(net => {
      const socket = new net.Socket();
      let timeoutId;

      const cleanup = () => {
        clearTimeout(timeoutId);
        socket.destroy();
      };

      timeoutId = setTimeout(() => {
        cleanup();
        resolve(false);
      }, 2000);

      socket.on('connect', () => {
        cleanup();
        resolve(true);
      });

      socket.on('error', () => {
        cleanup();
        resolve(false);
      });

      socket.on('timeout', () => {
        cleanup();
        resolve(false);
      });

      socket.connect(port, ip);
    }).catch(() => resolve(false));
  });
}

async function pollViaSSH(ip, username, password, port, timeout) {
  console.log(chalk.blue.bold(`\n🔌 Attempting SSH connection to ${chalk.cyan(ip)}:${chalk.yellow(port)}...`));
  
  const conn = await connectSSH(ip, username, password, port, timeout);
  
  console.log(chalk.green.bold('✅ SSH connection established'));

  // Enhanced system information commands
  const commands = {
    '🖥️  System Information': 'uname -a',
    '⚡ CPU Information': `echo "Cores: $(nproc)" && lscpu 2>/dev/null | grep -E "Model name|CPU MHz|Architecture" || cat /proc/cpuinfo | grep "model name" | head -1`,
    '💾 Memory Usage': 'free -h && echo "" && echo "Detailed:" && cat /proc/meminfo | grep -E "MemTotal|MemFree|MemAvailable"',
    '💿 Disk Storage': 'df -h | grep -v tmpfs',
    '🔄 System Uptime': 'uptime && echo "" && echo "Load Average:" && cat /proc/loadavg',
    '🌐 Network Interfaces': 'ip addr show 2>/dev/null | grep -E "inet |state" || ifconfig | grep -E "inet |flags"',
    '📊 Running Processes': 'ps aux --sort=-%cpu | head -5',
    '👥 Logged Users': 'who',
    '📅 System Date/Time': 'date && timedatectl status 2>/dev/null | grep -E "Time zone|Network" || echo "Timezone: $(date +%Z)"'
  };

  console.log(chalk.blue.bold('\n📊 Gathering comprehensive system information...\n'));

  for (const [description, command] of Object.entries(commands)) {
    try {
      const result = await executeSSHCommand(conn, command);
      console.log(chalk.cyan.bold(description));
      
      if (result.stdout && result.stdout.trim()) {
        const output = result.stdout.trim().split('\n');
        output.forEach(line => {
          if (line.includes('error') || line.includes('Error') || line.includes('failed')) {
            console.log(chalk.red(`  ${line}`));
          } else if (line.includes('warning') || line.includes('Warning')) {
            console.log(chalk.yellow(`  ${line}`));
          } else {
            console.log(chalk.white(`  ${line}`));
          }
        });
      } else {
        console.log(chalk.gray('  No data available'));
      }
      console.log('');
    } catch (error) {
      console.log(chalk.yellow(`⚠️  Could not retrieve: ${description}`));
    }
  }

  conn.end();
  console.log(chalk.green.bold('🎉 SSH polling completed successfully!'));
}

async function pollViaPowerShell(ip, username, password, port, timeout) {
  console.log(chalk.blue.bold(`\n🔌 Attempting PowerShell Remoting to ${chalk.cyan(ip)}:${chalk.yellow(port)}...`));
  
  const psManager = new PowerShellManager();
  
  try {
    // Test WinRM connection first
    console.log(chalk.blue('  Testing WinRM service...'));
    const isWinRMAvailable = await psManager.testWinRMConnection(ip, username, password);
    
    if (!isWinRMAvailable) {
      throw new Error('WinRM service not enabled or accessible on target device');
    }

    console.log(chalk.green('  ✅ WinRM service is available'));
    
    // Connect properly for command execution
    await psManager.connect(ip, username, password, { port });
    console.log(chalk.green.bold('✅ PowerShell Remoting connection established'));

    // Execute comprehensive Windows system information commands
    console.log(chalk.blue.bold('\n📊 Gathering comprehensive Windows system information...\n'));
    
    const results = await psManager.executeMultipleCommands(windowsCommands);

    // Display results in formatted way
    for (const [description, result] of Object.entries(results)) {
      console.log(chalk.cyan.bold(description));
      if (result.success && result.stdout && result.stdout.trim()) {
        const output = result.stdout.trim().split('\n');
        output.forEach(line => {
          if (line.includes('Error') || line.includes('Exception') || line.includes('Failed')) {
            console.log(chalk.red(`  ${line}`));
          } else if (line.includes('Warning') || line.includes('warning')) {
            console.log(chalk.yellow(`  ${line}`));
          } else if (line.match(/\d+\.\d+GB|\d+%|Running|Online/)) {
            console.log(chalk.green(`  ${line}`));
          } else {
            console.log(chalk.white(`  ${line}`));
          }
        });
      } else {
        console.log(chalk.yellow(`  ⚠️  Could not retrieve: ${result.stderr || 'No data available'}`));
      }
      console.log('');
    }

    console.log(chalk.green.bold('🎉 Windows polling completed successfully!'));

  } finally {
    await psManager.disconnect();
  }
}

function provideSetupInstructions(ip, protocol, username, password) {
  console.log(chalk.yellow.bold('\n🔧 Setup Instructions:'));
  
  const commands = getSetupCommands(protocol);
  
  console.log(chalk.white.bold(`\nTo enable ${protocol.toUpperCase()} on ${chalk.cyan(ip)}, run these commands:\n`));
  
  commands.forEach((cmd, index) => {
    console.log(chalk.cyan.bold(`${index + 1}. ${cmd.description}`));
    console.log(chalk.white(`   Command: ${cmd.command}`));
    if (cmd.notes) {
      console.log(chalk.gray(`   Note: ${cmd.notes}`));
    }
    console.log('');
  });

  // Protocol-specific guidance
  if (protocol === 'powershell') {
    console.log(chalk.magenta.bold('🎯 Additional PowerShell Configuration:'));
    console.log(chalk.white('• Ensure Windows Remote Management (WinRM) service is running'));
    console.log(chalk.white('• Configure TrustedHosts if needed:'));
    console.log(chalk.white('  Set-Item WSMan:\\localhost\\Client\\TrustedHosts -Value "*" -Force'));
    console.log(chalk.white('• WinRM should be listening on port 5985 (HTTP) or 5986 (HTTPS)'));
  } else if (protocol === 'ssh') {
    console.log(chalk.magenta.bold('🎯 Additional SSH Configuration:'));
    console.log(chalk.white('• Ensure SSH daemon is running: systemctl status ssh'));
    console.log(chalk.white('• Check firewall rules: ufw status or firewall-cmd --list-all'));
  }
}

export {
  pollDevice,
  checkDeviceAvailability
};