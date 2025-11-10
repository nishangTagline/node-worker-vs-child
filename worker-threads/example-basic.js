/**
 * Basic Worker Thread Example
 *
 * This example demonstrates the fundamental usage of Node.js worker threads:
 * - Creating worker threads
 * - Sending messages between main thread and worker
 * - Receiving responses from workers
 * - Proper cleanup and error handling
 */

const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path');

// If this is running in a worker thread
if (!isMainThread) {
  console.log('👷 Worker thread started with data:', workerData);

  // Simulate some work
  const result = performWorkerTask(workerData);

  // Send result back to main thread
  parentPort.postMessage({
    status: 'completed',
    result: result,
    workerId: workerData.workerId
  });

  // Exit the worker
  process.exit(0);
}

// Main thread code
function performWorkerTask(data) {
  const { numbers, multiplier } = data;

  console.log(`🔢 Processing ${numbers.length} numbers with multiplier ${multiplier}`);

  // Simulate processing time
  const startTime = Date.now();

  // Perform some computation
  const result = numbers.map(num => num * multiplier);

  const processingTime = Date.now() - startTime;

  return {
    processedNumbers: result,
    processingTime: processingTime,
    count: result.length
  };
}

function createWorker(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, {
      workerData: data
    });

    worker.on('message', (message) => {
      console.log(`📨 Received message from worker ${data.workerId}:`, message.status);
      resolve(message);
    });

    worker.on('error', (error) => {
      console.error(`❌ Worker ${data.workerId} error:`, error);
      reject(error);
    });

    worker.on('exit', (code) => {
      console.log(`👋 Worker ${data.workerId} exited with code ${code}`);
    });
  });
}

async function runBasicExample() {
  console.log('🚀 Starting Basic Worker Thread Example');
  console.log('=' .repeat(50));

  try {
    // Test data
    const testData = [
      { workerId: 1, numbers: [1, 2, 3, 4, 5], multiplier: 2 },
      { workerId: 2, numbers: [10, 20, 30], multiplier: 3 },
      { workerId: 3, numbers: [100, 200, 300, 400, 500], multiplier: 1.5 }
    ];

    console.log('📊 Processing data with multiple workers...\n');

    // Create and run multiple workers concurrently
    const promises = testData.map(data => createWorker(data));
    const results = await Promise.all(promises);

    console.log('\n✅ All workers completed!');
    console.log('📋 Results:');

    results.forEach((result, index) => {
      console.log(`Worker ${result.workerId}:`);
      console.log(`  - Processed ${result.result.count} numbers`);
      console.log(`  - Processing time: ${result.result.processingTime}ms`);
      console.log(`  - Sample result: [${result.result.processedNumbers.slice(0, 3).join(', ')}...]`);
      console.log('');
    });

    // Demonstrate sequential processing for comparison
    console.log('🔄 Sequential processing comparison:');
    const sequentialStart = Date.now();

    for (const data of testData) {
      performWorkerTask(data);
    }

    const sequentialTime = Date.now() - sequentialStart;
    console.log(`Sequential processing took: ${sequentialTime}ms`);

  } catch (error) {
    console.error('💥 Error in main thread:', error);
  }

  console.log('\n🏁 Basic Worker Thread Example completed');
}

// Run the example
if (isMainThread) {
  runBasicExample();
}
