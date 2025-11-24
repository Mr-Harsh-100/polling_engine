# Simple Polling Engine

A versatile device polling engine that supports multiple protocols (SSH, RDP, PowerShell) for monitoring and managing network devices. This tool allows you to create device profiles, set up monitoring configurations, and collect data from various network devices using different protocols.

## Features

- **Multi-Protocol Support**
  - SSH for Linux/Unix devices
  - PowerShell for Windows devices
  - RDP capability for remote desktop connections

- **Flexible Device Management**
  - Create and manage device profiles
  - Configure monitoring parameters
  - Support for multiple device types

- **Database Integration**
  - MongoDB support for document storage
  - PostgreSQL integration for relational data
  - Flexible database configuration

- **CSV Import/Export**
  - Import device profiles from CSV files
  - Export monitoring data and results

- **Monitoring Capabilities**
  - Custom monitoring profiles
  - Configurable polling intervals
  - Real-time device status monitoring

## Project Structure

```
├── src/
│   ├── commands/        # CLI command definitions
│   ├── config/          # Configuration files
│   ├── database/        # Database connectors
│   ├── models/          # Data models
│   ├── protocols/       # Protocol implementations
│   ├── services/        # Business logic services
│   └── utils/           # Utility functions
├── docker-compose.yml   # Docker configuration
└── index.js            # Application entry point
```

## Prerequisites

- Node.js (Latest LTS version recommended)
- MongoDB
- PostgreSQL
- Docker (optional, for containerized deployment)

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure your database settings in `src/config/database.js`

## Usage

### Basic Commands

Start the polling engine:
```bash
npm start
```

### Device Profile Management

Create a new device profile:
```bash
dp profile create
```

Import profiles from CSV:
```bash
dp import --file profiles.csv
```

### Monitoring Configuration

Set up monitoring profile:
```bash
dp monitor setup
```

Start monitoring:
```bash
dp monitor start
```

View monitoring status:
```bash
dp monitor status
```

## Docker Support

To run the application using Docker:

```bash
docker-compose up -d
```

## Environment Configuration

Configure the following environment variables:

- `MONGODB_URI`: MongoDB connection string
- `POSTGRES_CONNECTION`: PostgreSQL connection string
- `DEFAULT_POLLING_INTERVAL`: Default polling interval in seconds

## Technical Stack

- **Runtime**: Node.js
- **Database**: MongoDB, PostgreSQL
- **Key Dependencies**:
  - `commander`: CLI interface
  - `mongodb`: MongoDB driver
  - `pg`: PostgreSQL client
  - `ssh2`: SSH protocol support
  - `node-powershell`: PowerShell integration
  - `csv-parse`: CSV file processing