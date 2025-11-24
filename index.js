#!/usr/bin/env node
import { program } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import os from 'os';

// Import your modules
import { pollDevice } from './src/poller.js';
import { validateIP } from './src/utils/validators.js';
import DeviceProfile from './src/models/DeviceProfile.js';
import MonitorProfile from './src/models/MonitorProfile.js';
import CSVService from './src/services/csvService.js';
import MonitoringService from './src/services/monitoringService.js';
import initializer from './src/initializer.js';
import mongodb from './src/database/mongodb.js';

// Configuration file path
const CONFIG_DIR = path.join(os.homedir(), '.poller');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

// Ensure config directory exists
function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

// Check if system is initialized
function isInitialized() {
  return fs.existsSync(CONFIG_FILE);
}

// Save configuration
function saveConfig(config) {
  ensureConfigDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

// Load configuration
function loadConfig() {
  if (!isInitialized()) {
    return null;
  }
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

// Initialize system
async function initializeSystem() {
  if (isInitialized()) {
    const config = loadConfig();
    console.log(chalk.green('✅ Using existing configuration from ~/.poller/config.json'));
    return true;
  }

  try {
    console.log(chalk.blue.bold('\n🚀 Initializing Device Polling Engine...\n'));
    await initializer.initialize();
    
    // Save configuration
    saveConfig({
      initialized: true,
      initializedAt: new Date().toISOString(),
      version: '1.0.0'
    });
    
    console.log(chalk.green.bold('\n✅ System initialization completed!'));
    console.log(chalk.white('   Configuration saved to: ~/.poller/config.json'));
    return true;
  } catch (error) {
    console.log(chalk.red('❌ System initialization failed:'), error.message);
    return false;
  }
}

// Interactive session
async function startInteractiveSession() {
  console.log(chalk.blue.bold('\n🔌 Connected to Device Polling Engine'));
  console.log(chalk.gray('   Type "exit" or press Ctrl+C to disconnect\n'));

  while (true) {
    try {
      const { command } = await inquirer.prompt([
        {
          type: 'list',
          name: 'command',
          message: 'What would you like to do?',
          choices: [
            { name: '📊 Poll a single device', value: 'poll' },
            { name: '🔍 Monitor device continuously', value: 'monitor' },
            { name: '👤 Manage device profiles', value: 'profiles' },
            { name: '📋 Manage monitor profiles', value: 'monitor-profiles' },
            { name: '📥 Import devices from CSV', value: 'import-csv' },
            { name: '📄 Generate CSV template', value: 'csv-template' },
            { name: '📈 View device history', value: 'device-history' },
            { name: '🩺 Check system status', value: 'system-status' },
            { name: '❌ Exit', value: 'exit' }
          ]
        }
      ]);

      if (command === 'exit') {
        console.log(chalk.yellow('👋 Goodbye!'));
        process.exit(0);
      }

      await handleCommand(command);
      
    } catch (error) {
      if (error.message === 'User force closed the prompt') {
        console.log(chalk.yellow('\n👋 Goodbye!'));
        process.exit(0);
      }
      console.log(chalk.red('❌ Error:'), error.message);
    }
  }
}

// Command handler
async function handleCommand(command) {
  switch (command) {
    case 'poll':
      await handlePoll();
      break;
    case 'monitor':
      await handleMonitor();
      break;
    case 'profiles':
      await handleProfiles();
      break;
    case 'monitor-profiles':
      await handleMonitorProfiles();
      break;
    case 'import-csv':
      await handleImportCSV();
      break;
    case 'csv-template':
      await handleCSVTemplate();
      break;
    case 'device-history':
      await handleDeviceHistory();
      break;
    case 'system-status':
      await handleSystemStatus();
      break;
  }
}

// Command handlers
async function handlePoll() {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'ip',
      message: 'Enter device IP address:',
      validate: validateIP
    },
    {
      type: 'list',
      name: 'protocol',
      message: 'Select protocol:',
      choices: [
        { name: 'SSH (Linux/Unix Systems)', value: 'ssh' },
        { name: 'PowerShell (Windows Systems)', value: 'powershell' }
      ]
    },
    {
      type: 'input',
      name: 'username',
      message: 'Enter username:',
      default: (answers) => {
        if (answers.protocol === 'ssh') return 'root';
        if (answers.protocol === 'powershell') return 'Administrator';
        return '';
      }
    },
    {
      type: 'password',
      name: 'password',
      message: 'Enter password:'
    },
    {
      type: 'input',
      name: 'port',
      message: 'Enter port:',
      default: (answers) => {
        if (answers.protocol === 'ssh') return '22';
        if (answers.protocol === 'powershell') return '5985';
        return '';
      },
      validate: (input, answers) => {
        const port = parseInt(input);
        if (isNaN(port) || port < 1 || port > 65535) {
          return 'Please enter a valid port number (1-65535)';
        }
        return true;
      }
    }
  ]);

  await pollDevice(answers);
}

async function handleMonitor() {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'ip',
      message: 'Enter device IP address:',
      validate: validateIP
    },
    {
      type: 'list',
      name: 'protocol',
      message: 'Select protocol:',
      choices: [
        { name: 'SSH (Linux/Unix Systems)', value: 'ssh' },
        { name: 'PowerShell (Windows Systems)', value: 'powershell' }
      ]
    },
    {
      type: 'input',
      name: 'username',
      message: 'Enter username:',
      default: (answers) => {
        if (answers.protocol === 'ssh') return 'root';
        if (answers.protocol === 'powershell') return 'Administrator';
        return '';
      }
    },
    {
      type: 'password',
      name: 'password',
      message: 'Enter password:'
    },
    {
      type: 'input',
      name: 'port',
      message: 'Enter port:',
      default: (answers) => {
        if (answers.protocol === 'ssh') return '22';
        if (answers.protocol === 'powershell') return '5985';
        return '';
      },
      validate: (input, answers) => {
        const port = parseInt(input);
        if (isNaN(port) || port < 1 || port > 65535) {
          return 'Please enter a valid port number (1-65535)';
        }
        return true;
      }
    },
    {
      type: 'input',
      name: 'interval',
      message: 'Polling interval (seconds):',
      default: '60',
      validate: (input) => !isNaN(input) && input > 0 || 'Please enter a valid number'
    }
  ]);

  console.log(chalk.blue(`Starting continuous monitoring of ${answers.ip} via ${answers.protocol.toUpperCase()}...`));
  console.log(chalk.yellow('Press Ctrl+C to stop monitoring\n'));

  const monitor = async () => {
    try {
      await pollDevice(answers);
      console.log(chalk.gray(`Next poll in ${answers.interval} seconds...\n`));
    } catch (error) {
      console.error(chalk.red('Polling error:'), error.message);
    }
  };

  // Initial poll
  await monitor();

  // Set up interval
  const intervalId = setInterval(monitor, answers.interval * 1000);

  // Handle graceful shutdown for this specific monitor
  const stopMonitor = () => {
    clearInterval(intervalId);
    console.log(chalk.yellow('\nMonitoring stopped.'));
    process.removeListener('SIGINT', stopMonitor);
  };
  
  process.on('SIGINT', stopMonitor);

  // Wait for user to stop monitoring
  await new Promise(() => {}); // Keep running until interrupted
}

async function handleProfiles() {
  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'Device Profile Management:',
      choices: [
        'List all profiles',
        'Create new profile',
        'Delete profile',
        'Back to main menu'
      ]
    }
  ]);

  switch (action) {
    case 'List all profiles':
      await listProfiles();
      break;
    case 'Create new profile':
      await createProfile();
      break;
    case 'Delete profile':
      await deleteProfile();
      break;
  }
}

async function handleMonitorProfiles() {
  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'Monitor Profile Management:',
      choices: [
        'List monitor profiles',
        'Create monitor profile',
        'Start monitoring',
        'Stop monitoring',
        'Back to main menu'
      ]
    }
  ]);

  switch (action) {
    case 'List monitor profiles':
      await listMonitorProfiles();
      break;
    case 'Create monitor profile':
      await createMonitorProfile();
      break;
    case 'Start monitoring':
      await startMonitoring();
      break;
    case 'Stop monitoring':
      await stopMonitoring();
      break;
  }
}

async function handleImportCSV() {
  const { filePath } = await inquirer.prompt([
    {
      type: 'input',
      name: 'filePath',
      message: 'Enter CSV file path:',
      validate: (input) => fs.existsSync(input) || 'File does not exist'
    }
  ]);

  console.log(chalk.blue('📥 Importing devices from CSV...'));
  const results = await CSVService.importDevicesFromCSV(filePath);
  
  console.log(chalk.green(`✅ Import completed: ${results.successful} successful, ${results.failed} failed`));
  
  if (results.errors.length > 0) {
    console.log(chalk.yellow('\n⚠️  Import errors:'));
    results.errors.forEach(error => {
      console.log(chalk.red(`  • ${error.device}: ${error.error}`));
    });
  }
}

async function handleCSVTemplate() {
  const template = CSVService.generateCSVTemplate();
  console.log(chalk.blue('📋 CSV Template:'));
  console.log(chalk.white(template));
}

async function handleDeviceHistory() {
  const devices = await DeviceProfile.getAll();
  
  if (devices.length === 0) {
    console.log(chalk.yellow('📋 No device profiles found.'));
    return;
  }

  const { deviceId, limit } = await inquirer.prompt([
    {
      type: 'list',
      name: 'deviceId',
      message: 'Select device:',
      choices: devices.map(device => ({
        name: `${device.name} (${device.ip_address})`,
        value: device.id
      }))
    },
    {
      type: 'input',
      name: 'limit',
      message: 'Number of records to show:',
      default: '10',
      validate: (input) => !isNaN(input) && input > 0 || 'Please enter a valid number'
    }
  ]);

  const history = await mongodb.getDeviceHistory(parseInt(deviceId), parseInt(limit));
  
  if (history.length === 0) {
    console.log(chalk.yellow('📋 No polling history found for this device.'));
    return;
  }

  const device = await DeviceProfile.getById(parseInt(deviceId));
  console.log(chalk.blue.bold(`\n📊 Polling History for: ${device ? device.name : 'Unknown Device'} (ID: ${deviceId})`));
  
  history.forEach(record => {
    console.log(chalk.cyan(`\n🕒 ${new Date(record.timestamp).toLocaleString()}`));
    
    if (record.cpu_usage) {
      console.log(chalk.white(`   CPU: ${record.cpu_usage}`));
    }
    if (record.memory_usage) {
      console.log(chalk.white(`   Memory: ${record.memory_usage}`));
    }
    if (record.disk_usage) {
      console.log(chalk.white(`   Disk: ${record.disk_usage}`));
    }
  });
}

async function handleSystemStatus() {
  const status = await initializer.getSystemStatus();
  
  console.log(chalk.blue.bold('\n📊 System Status Report\n'));
  
  // PostgreSQL Status
  console.log(chalk.cyan.bold('🗄️  PostgreSQL:'));
  console.log(chalk.white(`   Status: ${status.postgres.connected ? chalk.green('Connected') : chalk.red('Disconnected')}`));
  console.log(chalk.white(`   Tables: ${status.postgres.tables.length > 0 ? status.postgres.tables.join(', ') : chalk.red('None')}`));
  
  // MongoDB Status
  console.log(chalk.cyan.bold('\n🍃 MongoDB:'));
  console.log(chalk.white(`   Status: ${status.mongodb.connected ? chalk.green('Connected') : chalk.red('Disconnected')}`));
  console.log(chalk.white(`   Collections: ${status.mongodb.collections.length > 0 ? status.mongodb.collections.join(', ') : chalk.red('None')}`));
  
  // Data Status
  console.log(chalk.cyan.bold('\n📝 Data:'));
  console.log(chalk.white(`   Device Profiles: ${chalk.yellow(status.data.deviceProfiles)}`));
  console.log(chalk.white(`   Monitor Profiles: ${chalk.yellow(status.data.monitorProfiles)}`));
  
  // Overall Status
  const isHealthy = status.postgres.connected && status.mongodb.connected;
  console.log(chalk.cyan.bold('\n🎯 Overall System Health:'));
  console.log(chalk.white(`   Status: ${isHealthy ? chalk.green.bold('HEALTHY') : chalk.red.bold('UNHEALTHY')}`));
}

// Helper functions (same as before)
async function listProfiles() {
  const profiles = await DeviceProfile.getAll();
  
  console.log(chalk.blue.bold('\n📋 Device Profiles:'));
  profiles.forEach(profile => {
    console.log(chalk.cyan(`\n🔹 ${profile.name}`));
    console.log(chalk.white(`   IP: ${profile.ip_address}`));
    console.log(chalk.white(`   Protocol: ${profile.protocol}`));
    console.log(chalk.white(`   Username: ${profile.username}`));
    console.log(chalk.white(`   Port: ${profile.port}`));
    console.log(chalk.gray(`   Tags: ${profile.tags?.join(', ') || 'None'}`));
  });
}

async function createProfile() {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Profile name:',
      validate: (input) => input ? true : 'Name is required'
    },
    {
      type: 'input',
      name: 'ip',
      message: 'IP address:',
      validate: validateIP
    },
    {
      type: 'list',
      name: 'protocol',
      message: 'Protocol:',
      choices: ['ssh', 'powershell']
    },
    {
      type: 'input',
      name: 'username',
      message: 'Username:'
    },
    {
      type: 'password',
      name: 'password',
      message: 'Password:'
    },
    {
      type: 'input',
      name: 'port',
      message: 'Port:',
      default: (answers) => answers.protocol === 'ssh' ? '22' : '5985'
    },
    {
      type: 'input',
      name: 'tags',
      message: 'Tags (comma separated):'
    }
  ]);

  try {
    const profile = await DeviceProfile.create({
      ...answers,
      tags: answers.tags ? answers.tags.split(',').map(tag => tag.trim()) : []
    });
    
    console.log(chalk.green(`✅ Profile "${profile.name}" created successfully!`));
  } catch (error) {
    console.log(chalk.red('❌ Failed to create profile:'), error.message);
  }
}

async function deleteProfile() {
  try {
    const profiles = await DeviceProfile.getAll();
    
    if (profiles.length === 0) {
      console.log(chalk.yellow('📋 No device profiles found.'));
      return;
    }

    const { profileId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'profileId',
        message: 'Select profile to delete:',
        choices: profiles.map(profile => ({
          name: `${profile.name} (${profile.ip_address} - ${profile.protocol})`,
          value: profile.id
        }))
      }
    ]);

    const profileToDelete = profiles.find(p => p.id === profileId);
    
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Are you sure you want to delete profile "${profileToDelete.name}"?`,
        default: false
      }
    ]);

    if (confirm) {
      await DeviceProfile.delete(profileId);
      console.log(chalk.green(`✅ Profile "${profileToDelete.name}" deleted successfully!`));
    } else {
      console.log(chalk.yellow('ℹ️  Deletion cancelled.'));
    }

  } catch (error) {
    console.log(chalk.red('❌ Failed to delete profile:'), error.message);
  }
}

async function listMonitorProfiles() {
  try {
    const profiles = await MonitorProfile.getAll();
    
    if (profiles.length === 0) {
      console.log(chalk.yellow('📋 No monitor profiles found.'));
      return;
    }

    console.log(chalk.blue.bold('\n📋 Monitor Profiles:'));
    profiles.forEach(profile => {
      console.log(chalk.cyan(`\n🔹 ${profile.name}`));
      console.log(chalk.white(`   ID: ${profile.id}`));
      console.log(chalk.white(`   Description: ${profile.description || 'No description'}`));
      console.log(chalk.white(`   Poll Interval: ${profile.poll_interval} seconds`));
      console.log(chalk.white(`   Devices: ${profile.devices ? profile.devices.length : 0} devices`));
      console.log(chalk.white(`   Status: ${profile.is_active ? chalk.green('Active') : chalk.red('Inactive')}`));
      console.log(chalk.gray(`   Created: ${new Date(profile.created_at).toLocaleString()}`));
    });

    const activeMonitors = MonitoringService.getActiveMonitors();
    if (activeMonitors.length > 0) {
      console.log(chalk.green.bold('\n🚀 Currently Active Monitors:'));
      activeMonitors.forEach(profileId => {
        const activeProfile = profiles.find(p => p.id === profileId);
        if (activeProfile) {
          console.log(chalk.green(`   • ${activeProfile.name} (ID: ${activeProfile.id})`));
        }
      });
    }
  } catch (error) {
    console.log(chalk.red('❌ Error listing monitor profiles:'), error.message);
  }
}

async function createMonitorProfile() {
  try {
    const devices = await DeviceProfile.getAll();
    
    if (devices.length === 0) {
      console.log(chalk.yellow('⚠️  No device profiles found. Please create device profiles first.'));
      return;
    }

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'name',
        message: 'Monitor profile name:',
        validate: (input) => input ? true : 'Name is required'
      },
      {
        type: 'input',
        name: 'description',
        message: 'Description (optional):'
      },
      {
        type: 'number',
        name: 'poll_interval',
        message: 'Poll interval (seconds):',
        default: 60,
        validate: (input) => input > 0 ? true : 'Poll interval must be greater than 0'
      },
      {
        type: 'checkbox',
        name: 'device_ids',
        message: 'Select devices to monitor:',
        choices: devices.map(device => ({
          name: `${device.name} (${device.ip_address} - ${device.protocol})`,
          value: device.id
        })),
        validate: (input) => input.length > 0 ? true : 'Select at least one device'
      },
      {
        type: 'confirm',
        name: 'is_active',
        message: 'Activate profile immediately?',
        default: true
      }
    ]);

    const profile = await MonitorProfile.create({
      name: answers.name,
      description: answers.description,
      devices: answers.device_ids,
      poll_interval: answers.poll_interval,
      is_active: answers.is_active
    });

    console.log(chalk.green(`✅ Monitor profile "${profile.name}" created successfully!`));
    console.log(chalk.white(`   Devices: ${profile.devices.length}`));
    console.log(chalk.white(`   Poll Interval: ${profile.poll_interval} seconds`));

    if (answers.is_active) {
      console.log(chalk.blue('🚀 Starting monitoring...'));
      await MonitoringService.startMonitorProfile(profile.id);
    }

  } catch (error) {
    console.log(chalk.red('❌ Failed to create monitor profile:'), error.message);
  }
}

async function startMonitoring() {
  try {
    const profiles = await MonitorProfile.getAll();
    
    if (profiles.length === 0) {
      console.log(chalk.yellow('📋 No monitor profiles found.'));
      return;
    }

    const { profileId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'profileId',
        message: 'Select monitor profile to start:',
        choices: profiles.map(profile => ({
          name: `${profile.name} (${profile.devices.length} devices, ${profile.poll_interval}s interval)`,
          value: profile.id
        }))
      }
    ]);

    const profile = profiles.find(p => p.id === profileId);
    
    if (!profile.is_active) {
      console.log(chalk.yellow('⚠️  Profile is not active. Activating...'));
      await MonitorProfile.update(profileId, { is_active: true });
    }

    await MonitoringService.startMonitorProfile(profileId);
    console.log(chalk.green(`✅ Started monitoring profile: ${profile.name}`));

  } catch (error) {
    console.log(chalk.red('❌ Failed to start monitoring:'), error.message);
  }
}

async function stopMonitoring() {
  try {
    const activeMonitors = MonitoringService.getActiveMonitors();
    
    if (activeMonitors.length === 0) {
      console.log(chalk.yellow('📋 No active monitors found.'));
      return;
    }

    const profiles = await MonitorProfile.getAll();
    const activeProfiles = profiles.filter(p => activeMonitors.includes(p.id));

    const { profileId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'profileId',
        message: 'Select monitor profile to stop:',
        choices: [
          ...activeProfiles.map(profile => ({
            name: `${profile.name} (${profile.devices.length} devices)`,
            value: profile.id
          })),
          {
            name: '🛑 Stop ALL active monitors',
            value: 'all'
          }
        ]
      }
    ]);

    if (profileId === 'all') {
      MonitoringService.stopAllMonitors();
      console.log(chalk.green('✅ All monitors stopped.'));
    } else {
      await MonitoringService.stopMonitorProfile(profileId);
      const profile = profiles.find(p => p.id === profileId);
      console.log(chalk.green(`✅ Stopped monitoring profile: ${profile.name}`));
    }

  } catch (error) {
    console.log(chalk.red('❌ Failed to stop monitoring:'), error.message);
  }
}

// ==================== COMMAND DEFINITIONS ====================

program
  .version('1.0.0')
  .description('Device Polling Engine - Interactive CLI Tool');

// Init Command
program
  .command('init')
  .description('Initialize the system and database configuration')
  .action(async () => {
    if (isInitialized()) {
      console.log(chalk.yellow('⚠️  System already initialized.'));
      const { reinit } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'reinit',
          message: 'Do you want to reinitialize?',
          default: false
        }
      ]);
      
      if (!reinit) {
        console.log(chalk.blue('Using existing configuration.'));
        return;
      }
    }

    const success = await initializeSystem();
    if (success) {
      console.log(chalk.green('\n🎉 Ready to use! Run "device-poller connect" to start.'));
    } else {
      process.exit(1);
    }
  });

// Connect Command
program
  .command('connect')
  .description('Connect to interactive polling session')
  .action(async () => {
    if (!isInitialized()) {
      console.log(chalk.red('❌ System not initialized. Please run "device-poller init" first.'));
      process.exit(1);
    }

    // Initialize system with stored config
    try {
      await initializer.initialize();
      await startInteractiveSession();
    } catch (error) {
      console.log(chalk.red('❌ Failed to connect:'), error.message);
      process.exit(1);
    }
  });

// Help examples
program.on('--help', () => {
  console.log('');
  console.log('Examples:');
  console.log('  $ device-poller init     # First-time setup');
  console.log('  $ device-poller connect  # Start interactive session');
  console.log('  $ device-poller --help   # Show this help');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n👋 Goodbye!'));
  process.exit(0);
});

// Show help if no arguments provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
  console.log('');
}

program.parse(process.argv);