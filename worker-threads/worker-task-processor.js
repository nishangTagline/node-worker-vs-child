/**
 * Worker Task Processor
 *
 * This worker handles CPU-intensive tasks for the Express server.
 * It receives tasks from the main thread and performs the actual processing.
 */

const { parentPort, workerData } = require('worker_threads');
const { heavyComputation, processDataArray } = require('../utils/heavy-task');

const workerId = workerData.workerId;
console.log(`👷 Worker ${workerId} started and ready to process tasks`);

// Handle messages from main thread
parentPort.on('message', async (task) => {
  console.log(`📨 Worker ${workerId} received task: ${task.id}`);

  try {
    let result;

    switch (task.type) {
      case 'processData':
        result = await processTask(task);
        break;

      case 'imageProcessing':
        result = await processImageTask(task);
        break;

      case 'computation':
        result = await processComputationTask(task);
        break;

      default:
        throw new Error(`Unknown task type: ${task.type}`);
    }

    // Send result back to main thread
    parentPort.postMessage({
      taskId: task.id,
      workerId,
      status: 'completed',
      result,
      processingTime: Date.now() - task.timestamp
    });

  } catch (error) {
    console.error(`💥 Worker ${workerId} error processing task ${task.id}:`, error.message);

    parentPort.postMessage({
      taskId: task.id,
      workerId,
      status: 'error',
      error: error.message,
      processingTime: Date.now() - task.timestamp
    });
  }
});

// Task processors
async function processTask(task) {
  const { data, iterations, complexity } = task.data;
  const startTime = Date.now();

  console.log(`🔄 Worker ${workerId} processing ${data.data.length} items...`);

  // Perform CPU-intensive data processing
  const processedData = processDataArray(data.data, complexity);

  // Additional heavy computation
  const computationResult = heavyComputation(iterations, complexity);

  const processingTime = Date.now() - startTime;

  return {
    processedItems: processedData.length,
    iterations,
    complexity,
    computationResult,
    sampleResults: processedData.slice(0, 5),
    processingTime
  };
}

async function processImageTask(task) {
  const { imageData, width, height, filters } = task.data;
  const startTime = Date.now();

  console.log(`🖼️  Worker ${workerId} processing image ${width}x${height}...`);

  // Simulate CPU-intensive image processing
  // In a real application, this would use libraries like sharp, jimp, etc.
  const processedImage = {
    originalSize: `${width}x${height}`,
    processedSize: `${width}x${height}`,
    filtersApplied: filters,
    processingTime: Date.now() - startTime
  };

  // Simulate processing time based on image size and filters
  const baseTime = (width * height) / 10000; // Base processing time
  const filterTime = filters.length * 200; // Additional time per filter
  const totalSimulatedTime = baseTime + filterTime;

  // Simulate CPU work
  const endTime = startTime + Math.min(totalSimulatedTime, 5000); // Cap at 5 seconds
  while (Date.now() < endTime) {
    // Busy wait to simulate CPU work
    Math.random() * Math.sin(Date.now());
  }

  processedImage.processingTime = Date.now() - startTime;

  return processedImage;
}

async function processComputationTask(task) {
  const { operation, parameters } = task.data;
  const startTime = Date.now();

  console.log(`🧮 Worker ${workerId} computing: ${operation}`);

  let result;

  switch (operation) {
    case 'fibonacci':
      result = fibonacci(parameters.n || 10);
      break;

    case 'prime-check':
      result = isPrime(parameters.number || 17);
      break;

    case 'matrix-multiply':
      result = simulateMatrixMultiplication(parameters.size || 50);
      break;

    case 'heavy-computation':
      result = heavyComputation(parameters.iterations || 1000000, parameters.complexity || 5);
      break;

    default:
      throw new Error(`Unknown computation operation: ${operation}`);
  }

  return {
    operation,
    parameters,
    result,
    processingTime: Date.now() - startTime
  };
}

// Mathematical helper functions
function fibonacci(n) {
  if (n <= 1) return n;
  let prev = 0, curr = 1;
  for (let i = 2; i <= n; i++) {
    const next = prev + curr;
    prev = curr;
    curr = next;
  }
  return curr;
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
  const startTime = Date.now();
  let operations = 0;

  // Simulate matrix multiplication workload
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      for (let k = 0; k < size; k++) {
        operations++;
        // Simulate actual multiplication
        const result = i * j * k;
      }
    }
  }

  return {
    size,
    operations,
    result: `Matrix multiplication completed for ${size}x${size} matrices`,
    computationTime: Date.now() - startTime
  };
}

// Signal ready state
parentPort.postMessage({
  type: 'worker_ready',
  workerId,
  timestamp: Date.now()
});
