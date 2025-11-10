/**
 * CPU-Intensive Worker Thread Example
 *
 * This example demonstrates using worker threads for CPU-intensive tasks:
 * - Parallel processing of heavy computations
 * - Performance comparison between single-threaded and multi-threaded approaches
 * - Load distribution across multiple CPU cores
 * - Real-world performance benefits
 */

const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const path = require('path');
const { heavyComputation, processDataArray, generateLargeDataset } = require('../utils/heavy-task');

// Worker thread code
if (!isMainThread) {
  const { taskId, taskType, data, params } = workerData;

  console.log(`👷 Worker ${taskId} starting ${taskType} task...`);

  try {
    let result;
    const startTime = Date.now();

    switch (taskType) {
      case 'heavyComputation':
        result = heavyComputation(params.iterations, params.complexity);
        break;

      case 'processDataArray':
        result = processDataArray(data, params.complexity);
        break;

      case 'multiTask':
        // Perform multiple heavy computations
        result = {
          computation1: heavyComputation(params.iterations, params.complexity),
          computation2: heavyComputation(params.iterations * 0.8, params.complexity + 1),
          dataProcessing: processDataArray(data.slice(0, 100), params.complexity)
        };
        break;

      default:
        throw new Error(`Unknown task type: ${taskType}`);
    }

    const processingTime = Date.now() - startTime;

    parentPort.postMessage({
      taskId,
      status: 'completed',
      result,
      processingTime,
      workerId: taskId
    });

  } catch (error) {
    parentPort.postMessage({
      taskId,
      status: 'error',
      error: error.message,
      workerId: taskId
    });
  }

  process.exit(0);
}

// Main thread functions
function createWorker(taskData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, {
      workerData: taskData
    });

    worker.on('message', (message) => {
      resolve(message);
    });

    worker.on('error', (error) => {
      reject(error);
    });

    worker.on('exit', (code) => {
      if (code !== 0) {
        console.log(`⚠️  Worker ${taskData.taskId} exited with code ${code}`);
      }
    });
  });
}

async function runSingleThreadedBenchmark(tasks) {
  console.log('🔄 Running single-threaded benchmark...');

  const startTime = Date.now();
  const results = [];

  for (const task of tasks) {
    const taskStart = Date.now();

    let result;
    switch (task.taskType) {
      case 'heavyComputation':
        result = heavyComputation(task.params.iterations, task.params.complexity);
        break;
      case 'processDataArray':
        result = processDataArray(task.data, task.params.complexity);
        break;
      case 'multiTask':
        result = {
          computation1: heavyComputation(task.params.iterations, task.params.complexity),
          computation2: heavyComputation(task.params.iterations * 0.8, task.params.complexity + 1),
          dataProcessing: processDataArray(task.data.slice(0, 100), task.params.complexity)
        };
        break;
    }

    const taskTime = Date.now() - taskStart;
    results.push({
      taskId: task.taskId,
      result,
      processingTime: taskTime
    });
  }

  const totalTime = Date.now() - startTime;
  return { results, totalTime };
}

async function runMultiThreadedBenchmark(tasks) {
  console.log('🔀 Running multi-threaded benchmark...');

  const startTime = Date.now();

  // Create workers for each task
  const workerPromises = tasks.map(task => createWorker(task));
  const results = await Promise.all(workerPromises);

  const totalTime = Date.now() - startTime;
  return { results, totalTime };
}

async function runCpuIntensiveExample() {
  console.log('🚀 CPU-Intensive Worker Thread Example');
  console.log('=' .repeat(60));
  console.log(`System has ${os.cpus().length} CPU cores available`);
  console.log('');

  // Generate test data
  const largeDataset = generateLargeDataset(1000);

  // Define CPU-intensive tasks
  const tasks = [
    {
      taskId: 'task_1',
      taskType: 'heavyComputation',
      data: [],
      params: { iterations: 2000000, complexity: 80 }
    },
    {
      taskId: 'task_2',
      taskType: 'processDataArray',
      data: largeDataset.slice(0, 200),
      params: { complexity: 60 }
    },
    {
      taskId: 'task_3',
      taskType: 'heavyComputation',
      data: [],
      params: { iterations: 1500000, complexity: 100 }
    },
    {
      taskId: 'task_4',
      taskType: 'processDataArray',
      data: largeDataset.slice(200, 400),
      params: { complexity: 70 }
    },
    {
      taskId: 'task_5',
      taskType: 'multiTask',
      data: largeDataset.slice(400, 600),
      params: { iterations: 1000000, complexity: 50 }
    },
    {
      taskId: 'task_6',
      taskType: 'heavyComputation',
      data: [],
      params: { iterations: 1800000, complexity: 90 }
    }
  ];

  try {
    console.log('📊 Task Summary:');
    tasks.forEach(task => {
      console.log(`  - ${task.taskId}: ${task.taskType} (${task.params.iterations || task.data.length} items)`);
    });
    console.log('');

    // Run single-threaded benchmark
    console.log('⏱️  Phase 1: Single-threaded processing');
    const singleResult = await runSingleThreadedBenchmark(tasks);
    console.log(`   Total time: ${singleResult.totalTime}ms`);
    console.log(`   Average task time: ${(singleResult.totalTime / tasks.length).toFixed(2)}ms`);
    console.log('');

    // Run multi-threaded benchmark
    console.log('⚡ Phase 2: Multi-threaded processing');
    const multiResult = await runMultiThreadedBenchmark(tasks);
    console.log(`   Total time: ${multiResult.totalTime}ms`);
    console.log(`   Average task time: ${(multiResult.totalTime / tasks.length).toFixed(2)}ms`);
    console.log('');

    // Calculate performance improvement
    const improvement = ((singleResult.totalTime - multiResult.totalTime) / singleResult.totalTime * 100).toFixed(2);
    const speedup = (singleResult.totalTime / multiResult.totalTime).toFixed(2);

    console.log('📈 Performance Results:');
    console.log(`   Improvement: ${improvement}% faster`);
    console.log(`   Speedup factor: ${speedup}x`);
    console.log('');

    // Show individual task results
    console.log('📋 Individual Task Results:');
    multiResult.results.forEach(result => {
      console.log(`   ${result.taskId}: ${result.processingTime}ms`);
    });

    console.log('');
    console.log('💡 Key Insights:');
    console.log('   - Worker threads can significantly improve CPU-intensive task performance');
    console.log('   - Parallel processing utilizes multiple CPU cores effectively');
    console.log('   - Overhead of thread creation is offset by parallel computation benefits');
    console.log('   - Best suited for tasks that are truly CPU-bound, not I/O-bound');

  } catch (error) {
    console.error('💥 Error in CPU-intensive example:', error);
  }

  console.log('\n🏁 CPU-Intensive Worker Thread Example completed');
}

// Run the example
if (isMainThread) {
  runCpuIntensiveExample();
}
