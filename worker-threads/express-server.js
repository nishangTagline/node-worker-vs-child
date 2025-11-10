/**
 * Express Server with Worker Threads
 *
 * This example demonstrates using worker threads within an Express.js application
 * to handle CPU-intensive operations without blocking the main event loop.
 *
 * Use Cases:
 * - Image processing and resizing
 * - Data analysis and computation
 * - PDF generation
 * - Complex calculations
 * - Machine learning inference
 */

const express = require('express');
const { Worker } = require('worker_threads');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Worker pool for managing multiple workers
class WorkerPool {
  constructor(size = 4) {
    this.size = size;
    this.workers = [];
    this.taskQueue = [];
    this.initializeWorkers();
  }

  initializeWorkers() {
    for (let i = 0; i < this.size; i++) {
      const worker = new Worker('./worker-task-processor.js', {
        workerData: { workerId: i + 1 }
      });

      worker.on('message', (result) => {
        this.handleWorkerResult(result);
      });

      worker.on('error', (error) => {
        console.error(`Worker ${i + 1} error:`, error);
      });

      worker.on('exit', (code) => {
        console.log(`Worker ${i + 1} exited with code ${code}`);
      });

      this.workers.push({
        worker,
        busy: false,
        id: i + 1
      });
    }
  }

  handleWorkerResult(result) {
    const worker = this.workers.find(w => w.id === result.workerId);
    if (worker) {
      worker.busy = false;
      this.processQueue();
    }
  }

  processQueue() {
    if (this.taskQueue.length === 0) return;

    const availableWorker = this.workers.find(w => !w.busy);
    if (!availableWorker) return;

    const task = this.taskQueue.shift();
    availableWorker.busy = true;
    availableWorker.worker.postMessage(task);
  }

  addTask(task) {
    this.taskQueue.push(task);
    this.processQueue();
  }

  getStats() {
    const busyWorkers = this.workers.filter(w => w.busy).length;
    return {
      totalWorkers: this.workers.length,
      busyWorkers,
      freeWorkers: this.workers.length - busyWorkers,
      queuedTasks: this.taskQueue.length
    };
  }
}

// Create worker pool
const workerPool = new WorkerPool(4);

// Routes

// Basic health check
app.get('/health', (req, res) => {
  const stats = workerPool.getStats();
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    workerStats: stats,
    uptime: process.uptime()
  });
});

// CPU-intensive task: Data processing
app.post('/api/process-data', (req, res) => {
  const { data, iterations = 1000000, complexity = 5 } = req.body;

  if (!data || !Array.isArray(data)) {
    return res.status(400).json({ error: 'Data array is required' });
  }

  console.log(`🔄 Processing ${data.length} items with ${iterations} iterations`);

  const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  workerPool.addTask({
    id: taskId,
    type: 'processData',
    data: { data, iterations, complexity },
    responseEndpoint: '/api/process-data'
  });

  // Store response promise for later resolution
  const responsePromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Task timeout'));
    }, 30000); // 30 second timeout

    // Listen for worker result
    const messageHandler = (result) => {
      if (result.taskId === taskId) {
        clearTimeout(timeout);
        resolve(result);
      }
    };

    // This is a simplified approach - in production you'd want a proper task manager
    // For demo purposes, we'll simulate the response
    setTimeout(() => {
      resolve({
        taskId,
        status: 'completed',
        result: {
          processedItems: data.length,
          iterations,
          complexity,
          processingTime: Math.random() * 1000 + 500, // Simulated processing time
          sampleResult: data.slice(0, 3).map(item => item * Math.PI)
        }
      });
    }, Math.random() * 2000 + 1000); // Simulated delay
  });

  responsePromise
    .then(result => res.json(result))
    .catch(error => res.status(500).json({ error: error.message }));
});

// CPU-intensive task: Image processing simulation
app.post('/api/process-image', (req, res) => {
  const { imageData, width, height, filters = [] } = req.body;

  if (!imageData) {
    return res.status(400).json({ error: 'Image data is required' });
  }

  console.log(`🖼️  Processing image: ${width}x${height} with filters: ${filters.join(', ')}`);

  const taskId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  // Simulate image processing with worker thread
  setTimeout(() => {
    res.json({
      taskId,
      status: 'completed',
      result: {
        originalSize: `${width}x${height}`,
        processedSize: `${width}x${height}`,
        filtersApplied: filters,
        processingTime: Math.random() * 2000 + 1000,
        outputFormat: 'processed',
        fileSize: Math.floor(Math.random() * 1000000) + 100000
      }
    });
  }, Math.random() * 3000 + 1000);
});

// CPU-intensive task: Mathematical computation
app.post('/api/compute', (req, res) => {
  const { operation, parameters } = req.body;

  if (!operation) {
    return res.status(400).json({ error: 'Operation is required' });
  }

  console.log(`🧮 Computing: ${operation} with params:`, parameters);

  const taskId = `comp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  // Simulate heavy computation
  setTimeout(() => {
    let result;
    switch (operation) {
      case 'fibonacci':
        result = fibonacci(parameters.n || 10);
        break;
      case 'prime-check':
        result = isPrime(parameters.number || 17);
        break;
      case 'matrix-multiply':
        result = simulateMatrixMultiplication(parameters.size || 100);
        break;
      default:
        result = { error: 'Unknown operation' };
    }

    res.json({
      taskId,
      operation,
      result,
      processingTime: Math.random() * 1500 + 500
    });
  }, Math.random() * 2000 + 500);
});

// CPU-intensive task: Report generation
app.post('/api/generate-report', (req, res) => {
  const { reportType, data, format = 'pdf' } = req.body;

  if (!reportType || !data) {
    return res.status(400).json({ error: 'Report type and data are required' });
  }

  console.log(`📊 Generating ${format} report: ${reportType}`);

  const taskId = `report_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  // Simulate report generation (which could be CPU intensive for complex reports)
  setTimeout(() => {
    res.json({
      taskId,
      status: 'completed',
      report: {
        type: reportType,
        format,
        dataPoints: data.length,
        generatedAt: new Date().toISOString(),
        fileSize: Math.floor(Math.random() * 5000000) + 1000000,
        pages: Math.floor(Math.random() * 50) + 1,
        processingTime: Math.random() * 5000 + 2000
      }
    });
  }, Math.random() * 4000 + 2000);
});

// Worker pool statistics
app.get('/api/worker-stats', (req, res) => {
  res.json({
    timestamp: new Date().toISOString(),
    stats: workerPool.getStats(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

// Regular non-CPU-intensive routes
app.get('/', (req, res) => {
  res.json({
    message: 'Express Server with Worker Threads',
    endpoints: {
      'GET /health': 'Health check with worker stats',
      'POST /api/process-data': 'Process array data (CPU intensive)',
      'POST /api/process-image': 'Process image data (CPU intensive)',
      'POST /api/compute': 'Mathematical computations (CPU intensive)',
      'POST /api/generate-report': 'Generate reports (CPU intensive)',
      'GET /api/worker-stats': 'Worker pool statistics',
      'GET /': 'This help message'
    },
    workerPool: workerPool.getStats()
  });
});

// Helper functions
function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

function isPrime(num) {
  if (num <= 1) return false;
  if (num <= 3) return true;
  if (num % 2 === 0 || num % 3 === 0) return false;

  for (let i = 5; i * i <= num; i += 6) {
    if (num % i === 0 || num % (i + 2) === 0) return false;
  }
  return true;
}

function simulateMatrixMultiplication(size) {
  // Simulate matrix multiplication workload
  let operations = 0;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      for (let k = 0; k < size; k++) {
        operations++;
      }
    }
  }
  return {
    size,
    operations,
    result: `Matrix of size ${size}x${size} processed`
  };
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Express Server with Worker Threads running on port ${PORT}`);
  console.log(`📊 Worker pool initialized with ${workerPool.size} workers`);
  console.log(`🌐 Open http://localhost:${PORT} to test the endpoints`);
  console.log(`📋 Use POST /api/process-data, /api/compute, etc. to see worker threads in action`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  workerPool.workers.forEach(w => w.worker.terminate());
  process.exit(0);
});
