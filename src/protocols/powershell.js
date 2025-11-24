import pkg from 'node-powershell';
const { Client } = pkg;


class PowerShellManager {
    constructor() {
        this.ps = null;
    }

    async connect(host, username, password, options = {}) {
        try {
            const psOptions = {
                executionPolicy: 'Bypass',
                noProfile: true,
                ...options
            };

            this.ps = new Client(psOptions);

            // For remote PowerShell (WinRM)
            if (host && host !== 'localhost' && host !== '127.0.0.1') {
                const credential = `-Credential (New-Object System.Management.Automation.PSCredential('${username}', (ConvertTo-SecureString '${password}' -AsPlainText -Force)))`;
                await this.ps.addCommand(`$session = New-PSSession -ComputerName ${host} ${credential}`);
                await this.ps.addCommand('Invoke-Command -Session $session -ScriptBlock {');
            }

            return this.ps;
        } catch (error) {
            throw new Error(`PowerShell connection failed: ${error.message}`);
        }
    }

    async executeCommand(command) {
        if (!this.ps) {
            throw new Error('PowerShell not connected');
        }

        try {
            await this.ps.addCommand(command);
            const result = await this.ps.invoke();
            return {
                stdout: result,
                stderr: '',
                success: true
            };
        } catch (error) {
            return {
                stdout: '',
                stderr: error.message,
                success: false
            };
        }
    }

    async executeMultipleCommands(commands) {
        const results = {};
        
        for (const [name, command] of Object.entries(commands)) {
            try {
                const result = await this.executeCommand(command);
                results[name] = result;
            } catch (error) {
                results[name] = {
                    stdout: '',
                    stderr: error.message,
                    success: false
                };
            }
        }

        return results;
    }

    async disconnect() {
        if (this.ps) {
            // Close remote session if exists
            await this.ps.addCommand('if ($session) { Remove-PSSession $session }');
            await this.ps.dispose();
            this.ps = null;
        }
    }

    // Test WinRM connection
    async testWinRMConnection(host, username, password) {
        try {
            const testCommand = `Test-WSMan -ComputerName ${host} -ErrorAction Stop`;
            await this.connect(host, username, password);
            const result = await this.executeCommand(testCommand);
            await this.disconnect();
            return result.success;
        } catch (error) {
            return false;
        }
    }
}

// Windows system information commands
const windowsCommands = {
    'System Information': 'Get-ComputerInfo | Select-Object WindowsProductName, WindowsVersion, OsHardwareAbstractionLayer',
    'CPU Information': 'Get-WmiObject Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed',
    'Memory Information': 'Get-WmiObject Win32_ComputerSystem | Select-Object TotalPhysicalMemory | % { [math]::Round($_.TotalPhysicalMemory / 1GB, 2) }',
    'Memory Details': 'Get-WmiObject Win32_PhysicalMemory | Select-Object Capacity, Speed, Manufacturer',
    'Disk Information': 'Get-WmiObject Win32_LogicalDisk | Select-Object DeviceID, Size, FreeSpace',
    'Disk Details': 'Get-PhysicalDisk | Select-Object FriendlyName, Size, MediaType, HealthStatus',
    'Network Adapters': 'Get-NetAdapter | Where-Object {$_.Status -eq "Up"} | Select-Object Name, InterfaceDescription, LinkSpeed',
    'IP Configuration': 'Get-NetIPAddress | Where-Object {$_.AddressFamily -eq "IPv4" -and $_.IPAddress -ne "127.0.0.1"} | Select-Object IPAddress, InterfaceAlias',
    'Services': 'Get-Service | Where-Object {$_.Status -eq "Running"} | Select-Object Name, DisplayName -First 10',
    'Processes': 'Get-Process | Sort-Object CPU -Descending | Select-Object Name, CPU, WorkingSet -First 5',
    'Uptime': '(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime',
    'Hotfixes': 'Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object HotFixID, InstalledOn -First 5'
};

// PowerShell setup commands for WinRM
const winRMSetupCommands = [
    {
        description: "Enable PowerShell Remoting",
        command: "Enable-PSRemoting -Force",
        notes: "Run in PowerShell as Administrator"
    },
    {
        description: "Set WinRM service to start automatically",
        command: "Set-Service WinRM -StartMode Automatic",
        notes: "Configure WinRM to start automatically"
    },
    {
        description: "Configure WinRM listener",
        command: "winrm quickconfig -force",
        notes: "Set up WinRM listener"
    },
    {
        description: "Set execution policy",
        command: "Set-ExecutionPolicy RemoteSigned -Force",
        notes: "Allow execution of PowerShell scripts"
    },
    {
        description: "Configure firewall for WinRM",
        command: "netsh advfirewall firewall set rule group=\"Windows Remote Management\" new enable=yes",
        notes: "Open firewall for WinRM"
    },
    {
        description: "Test WinRM configuration",
        command: "Test-WSMan -ComputerName localhost",
        notes: "Verify WinRM is working"
    }
];

export {
    PowerShellManager,
    windowsCommands,
    winRMSetupCommands
};