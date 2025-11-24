import { winRMSetupCommands } from "../protocols/powershell.js";

function getSetupCommands(protocol) {
  const commands = {
    ssh: [
      {
        description: "Install SSH server (Ubuntu/Debian)",
        command: "sudo apt update && sudo apt install openssh-server -y",
        notes: "For Ubuntu/Debian based systems"
      },
      {
        description: "Install SSH server (CentOS/RHEL)",
        command: "sudo yum install openssh-server -y",
        notes: "For CentOS/RHEL based systems"
      },
      {
        description: "Start SSH service",
        command: "sudo systemctl start ssh",
        notes: "Start the SSH service immediately"
      },
      {
        description: "Enable SSH on boot",
        command: "sudo systemctl enable ssh",
        notes: "Enable SSH to start on system boot"
      },
      {
        description: "Check SSH status",
        command: "sudo systemctl status ssh",
        notes: "Verify SSH service is running"
      },
      {
        description: "Configure firewall for SSH",
        command: "sudo ufw allow 22/tcp",
        notes: "For systems using ufw firewall"
      }
    ],
    rdp: [
      {
        description: "Install xrdp (Ubuntu/Debian)",
        command: "sudo apt update && sudo apt install xrdp -y",
        notes: "For Ubuntu/Debian based systems"
      },
      {
        description: "Start xrdp service",
        command: "sudo systemctl start xrdp",
        notes: "Start the xrdp service immediately"
      },
      {
        description: "Enable xrdp on boot",
        command: "sudo systemctl enable xrdp",
        notes: "Enable xrdp to start on system boot"
      },
      {
        description: "Configure firewall for RDP",
        command: "sudo ufw allow 3389/tcp",
        notes: "Allow RDP port through firewall"
      },
      {
        description: "Windows - Enable RDP via PowerShell",
        command: "Set-ItemProperty -Path 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server' -Name 'fDenyTSConnections' -Value 0",
        notes: "Run in PowerShell as Administrator"
      },
      {
        description: "Windows - Configure firewall",
        command: "Enable-NetFirewallRule -DisplayGroup 'Remote Desktop'",
        notes: "Allow RDP through Windows Firewall"
      }
    ],
    powershell: winRMSetupCommands
  };

  return commands[protocol] || [];
}


export { getSetupCommands };