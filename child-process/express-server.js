/**
 * Express Server with Child Processes
 *
 * This example demonstrates using child processes within an Express.js application
 * to handle I/O-intensive operations, external commands, and microservice communication.
 *
 * Use Cases:
 * - File processing and conversion
 * - External command execution
 * - Image/video processing with system tools
 * - Database operations and migrations
 * - System monitoring and administration
 * - Microservice communication
 */

const express = require('express');
const { spawn, exec, fork } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

const app = express();
const PORT = 3001; // Different port from worker threads example

// Middleware
app.use(express.json({ limit: '50mb' })); // Allow large file uploads
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Child process pool for managing external commands
class ChildProcessPool {
  constructor(maxProcesses = 5) {
    this.maxProcesses = maxProcesses;
    this.activeProcesses = new Map();
    this.queue = [];
  }

  async execute(command, args = [], options = {}) {
    return new Promise((resolve, reject) => {
      const task = { command, args, options, resolve, reject };
      this.queue.push(task);
      this.processQueue();
    });
  }

  processQueue() {
    if (this.queue.length === 0 || this.activeProcesses.size >= this.maxProcesses) {
      return;
    }

    const task = this.queue.shift();
    const processId = crypto.randomBytes(8).toString('hex');

    console.log(`🚀 Starting child process ${processId}: ${task.command} ${task.args.join(' ')}`);

    const child = spawn(task.command, task.args, {
      ...task.options,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.activeProcesses.set(processId, {
      child,
      task,
      startTime: Date.now(),
      processId
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code, signal) => {
      const duration = Date.now() - this.activeProcesses.get(processId).startTime;
      console.log(`✅ Child process ${processId} completed in ${duration}ms (code: ${code})`);

      this.activeProcesses.delete(processId);

      if (code === 0) {
        task.resolve({ stdout, stderr, code, signal, duration });
      } else {
        const error = new Error(`Process exited with code ${code}`);
        error.stdout = stdout;
        error.stderr = stderr;
        error.code = code;
        error.signal = signal;
        task.reject(error);
      }

      // Process next item in queue
      this.processQueue();
    });

    child.on('error', (error) => {
      console.error(`💥 Child process ${processId} error:`, error.message);
      this.activeProcesses.delete(processId);
      task.reject(error);
      this.processQueue();
    });
  }

  getStats() {
    return {
      activeProcesses: this.activeProcesses.size,
      maxProcesses: this.maxProcesses,
      queuedTasks: this.queue.length
    };
  }
}

// Create child process pool
const processPool = new ChildProcessPool(5);

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    processStats: processPool.getStats(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

// I/O-intensive: File processing
app.post('/api/process-file', async (req, res) => {
  const { filePath, operation } = req.body;

  if (!filePath || !operation) {
    return res.status(400).json({ error: 'File path and operation are required' });
  }

  try {
    console.log(`📁 Processing file: ${filePath} with operation: ${operation}`);

    let result;
    switch (operation) {
      case 'analyze':
        result = await analyzeFile(filePath);
        break;
      case 'compress':
        result = await compressFile(filePath);
        break;
      case 'convert':
        result = await convertFile(filePath);
        break;
      default:
        return res.status(400).json({ error: `Unknown operation: ${operation}` });
    }

    res.json({
      operation,
      filePath,
      result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('File processing error:', error);
    res.status(500).json({
      error: 'File processing failed',
      details: error.message
    });
  }
});

// I/O-intensive: Image processing with system tools
app.post('/api/process-image', async (req, res) => {
  const { imagePath, operations = [] } = req.body;

  if (!imagePath) {
    return res.status(400).json({ error: 'Image path is required' });
  }

  try {
    console.log(`🖼️  Processing image: ${imagePath} with operations: ${operations.join(', ')}`);

    // Check if file exists
    await fs.access(imagePath);

    const results = {};

    for (const op of operations) {
      switch (op) {
        case 'resize':
          results.resize = await processPool.execute('convert', [imagePath, '-resize', '50%', '/tmp/resized.jpg']);
          break;
        case 'grayscale':
          results.grayscale = await processPool.execute('convert', [imagePath, '-colorspace', 'Gray', '/tmp/gray.jpg']);
          break;
        case 'info':
          results.info = await processPool.execute('identify', ['-verbose', imagePath]);
          break;
        case 'thumbnail':
          results.thumbnail = await processPool.execute('convert', [imagePath, '-thumbnail', '100x100', '/tmp/thumb.jpg']);
          break;
      }
    }

    res.json({
      imagePath,
      operations: operations,
      results,
      processedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Image processing error:', error);
    res.status(500).json({
      error: 'Image processing failed',
      details: error.message
    });
  }
});

// I/O-intensive: System monitoring
app.get('/api/system-info', async (req, res) => {
  try {
    console.log('📊 Gathering system information...');

    const [cpuInfo, memoryInfo, diskInfo, networkInfo] = await Promise.all([
      processPool.execute('top', ['-bn1']),
      processPool.execute('free', ['-h']),
      processPool.execute('df', ['-h']),
      processPool.execute('ss', ['-tuln'])
    ]);

    res.json({
      cpu: parseTopOutput(cpuInfo.stdout),
      memory: parseFreeOutput(memoryInfo.stdout),
      disk: parseDfOutput(diskInfo.stdout),
      network: parseSsOutput(networkInfo.stdout),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('System info error:', error);
    res.status(500).json({
      error: 'Failed to gather system information',
      details: error.message
    });
  }
});

// I/O-intensive: Database operations (simulated)
app.post('/api/database-operation', async (req, res) => {
  const { operation, table, data } = req.body;

  if (!operation || !table) {
    return res.status(400).json({ error: 'Operation and table are required' });
  }

  try {
    console.log(`🗄️  Executing DB operation: ${operation} on table: ${table}`);

    // Simulate database operation using child process
    // In reality, this might call pg_dump, mysql, mongodump, etc.
    let result;
    switch (operation) {
      case 'backup':
        result = await processPool.execute('echo', [`Backing up table ${table} at $(date)`]);
        break;
      case 'restore':
        result = await processPool.execute('echo', [`Restoring table ${table} from backup`]);
        break;
      case 'analyze':
        result = await processPool.execute('echo', [`Analyzing table ${table} with ${data?.records || 0} records`]);
        break;
      default:
        return res.status(400).json({ error: `Unknown operation: ${operation}` });
    }

    res.json({
      operation,
      table,
      result: result.stdout.trim(),
      duration: result.duration,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Database operation error:', error);
    res.status(500).json({
      error: 'Database operation failed',
      details: error.message
    });
  }
});

// Microservice communication: Call external service
app.post('/api/external-service', async (req, res) => {
  const { serviceUrl, method = 'GET', data } = req.body;

  if (!serviceUrl) {
    return res.status(400).json({ error: 'Service URL is required' });
  }

  try {
    console.log(`🌐 Calling external service: ${method} ${serviceUrl}`);

    // Use curl to call external service
    const curlArgs = [serviceUrl];
    if (method !== 'GET') {
      curlArgs.unshift('-X', method);
    }
    if (data && method !== 'GET') {
      curlArgs.push('-d', JSON.stringify(data), '-H', 'Content-Type: application/json');
    }

    const result = await processPool.execute('curl', curlArgs, { timeout: 10000 });

    res.json({
      serviceUrl,
      method,
      response: result.stdout,
      status: 'success',
      duration: result.duration
    });
  } catch (error) {
    console.error('External service call error:', error);
    res.status(500).json({
      error: 'External service call failed',
      details: error.message
    });
  }
});

// Child process statistics
app.get('/api/process-stats', (req, res) => {
  res.json({
    timestamp: new Date().toISOString(),
    stats: processPool.getStats(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

// Regular route
app.get('/', (req, res) => {
  res.json({
    message: 'Express Server with Child Processes',
    description: 'Demonstrates I/O-intensive operations using child processes',
    endpoints: {
      'GET /health': 'Health check with process stats',
      'POST /api/process-file': 'File processing operations (analyze/compress/convert)',
      'POST /api/process-image': 'Image processing with ImageMagick',
      'GET /api/system-info': 'System monitoring (CPU, memory, disk, network)',
      'POST /api/database-operation': 'Database operations (backup/restore/analyze)',
      'POST /api/external-service': 'Call external APIs with curl',
      'GET /api/process-stats': 'Child process pool statistics',
      'GET /': 'This help message'
    },
    processPool: processPool.getStats()
  });
});

// Helper functions for I/O operations
async function analyzeFile(filePath) {
  const stats = await fs.stat(filePath);
  const mimeType = await processPool.execute('file', ['-b', '--mime-type', filePath]);

  return {
    path: filePath,
    size: stats.size,
    modified: stats.mtime,
    mimeType: mimeType.stdout.trim(),
    permissions: stats.mode.toString(8)
  };
}

async function compressFile(filePath) {
  const compressedPath = `${filePath}.gz`;
  const result = await processPool.execute('gzip', ['-c', filePath], {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  // Write compressed data to file
  await fs.writeFile(compressedPath, result.stdout);

  const originalStats = await fs.stat(filePath);
  const compressedStats = await fs.stat(compressedPath);

  return {
    originalPath: filePath,
    compressedPath,
    originalSize: originalStats.size,
    compressedSize: compressedStats.size,
    compressionRatio: ((originalStats.size - compressedStats.size) / originalStats.size * 100).toFixed(2) + '%'
  };
}

async function convertFile(filePath) {
  // Example: Convert text file to uppercase
  const result = await processPool.execute('tr', ['a-z', 'A-Z'], {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  // Read file and pipe through tr command
  const fileContent = await fs.readFile(filePath, 'utf8');
  const converted = fileContent.toUpperCase(); // Simplified conversion

  return {
    originalPath: filePath,
    convertedContent: converted.substring(0, 200) + '...',
    conversionType: 'uppercase',
    processedChars: fileContent.length
  };
}

// Parsing functions for system commands
function parseTopOutput(output) {
  // Simplified parsing - in production you'd use proper parsers
  const lines = output.split('\n');
  return {
    raw: lines.slice(0, 10).join('\n'),
    summary: 'CPU and process information'
  };
}

function parseFreeOutput(output) {
  const lines = output.split('\n');
  const memLine = lines.find(line => line.startsWith('Mem:'));
  if (!memLine) return { raw: output };

  const parts = memLine.split(/\s+/);
  return {
    total: parts[1],
    used: parts[2],
    free: parts[3],
    shared: parts[4],
    buff_cache: parts[5],
    available: parts[6]
  };
}

function parseDfOutput(output) {
  const lines = output.split('\n').filter(line => line.trim());
  return {
    filesystems: lines.slice(1).map(line => {
      const parts = line.split(/\s+/);
      return {
        filesystem: parts[0],
        size: parts[1],
        used: parts[2],
        available: parts[3],
        usePercent: parts[4],
        mountedOn: parts[5]
      };
    })
  };
}

function parseSsOutput(output) {
  const lines = output.split('\n').filter(line => line.trim() && !line.startsWith('State'));
  return {
    connections: lines.length,
    listening: lines.filter(line => line.includes('LISTEN')).length,
    established: lines.filter(line => line.includes('ESTAB')).length
  };
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Express Server with Child Processes running on port ${PORT}`);
  console.log(`📊 Child process pool initialized with max ${processPool.maxProcesses} processes`);
  console.log(`🌐 Open http://localhost:${PORT} to test the endpoints`);
  console.log(`📋 Use POST /api/process-file, /api/system-info, etc. to see child processes in action`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});
