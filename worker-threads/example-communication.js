/**
 * Advanced Worker Thread Communication Example
 *
 * This example demonstrates sophisticated communication patterns between worker threads:
 * - Bidirectional message passing
 * - Shared memory using SharedArrayBuffer
 * - Event-driven communication
 * - Complex data structures
 * - Error handling and recovery
 * - Worker-to-worker communication through main thread
 */

const { Worker, isMainThread, parentPort, workerData, MessageChannel } = require('worker_threads');
const path = require('path');

// Worker thread implementation
if (!isMainThread) {
  const { workerId, sharedBuffer, taskType } = workerData;

  console.log(`👷 Worker ${workerId} initialized (${taskType})`);

  let messageCount = 0;
  let isProcessing = false;

  // Shared memory operations
  const sharedArray = new Int32Array(sharedBuffer);

  // Handle messages from main thread
  parentPort.on('message', (message) => {
    messageCount++;
    console.log(`📨 Worker ${workerId} received: ${message.type} (msg #${messageCount})`);

    try {
      switch (message.type) {
        case 'START_PROCESSING':
          handleStartProcessing(message);
          break;

        case 'SHARED_MEMORY_UPDATE':
          handleSharedMemoryUpdate(message);
          break;

        case 'BIDIRECTIONAL_TEST':
          handleBidirectionalTest(message);
          break;

        case 'COMPLEX_DATA':
          handleComplexData(message);
          break;

        case 'WORKER_TO_WORKER':
          handleWorkerToWorker(message);
          break;

        case 'ERROR_TEST':
          handleErrorTest(message);
          break;

        case 'STOP':
          console.log(`🛑 Worker ${workerId} stopping...`);
          parentPort.postMessage({ type: 'STOPPED', workerId, messageCount });
          process.exit(0);
          break;

        default:
          console.log(`❓ Worker ${workerId} received unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error(`💥 Worker ${workerId} error:`, error.message);
      parentPort.postMessage({
        type: 'ERROR',
        workerId,
        error: error.message,
        originalMessage: message
      });
    }
  });

  function handleStartProcessing(message) {
    isProcessing = true;
    console.log(`▶️  Worker ${workerId} starting processing task: ${message.task}`);

    // Simulate processing with periodic updates
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      parentPort.postMessage({
        type: 'PROGRESS',
        workerId,
        progress,
        task: message.task
      });

      if (progress >= 100) {
        clearInterval(interval);
        isProcessing = false;
        parentPort.postMessage({
          type: 'PROCESSING_COMPLETE',
          workerId,
          task: message.task,
          result: `Task ${message.task} completed by worker ${workerId}`
        });
      }
    }, 200);
  }

  function handleSharedMemoryUpdate(message) {
    const { index, value } = message;
    const oldValue = Atomics.load(sharedArray, index);

    // Atomic operation for thread safety
    Atomics.store(sharedArray, index, value);

    console.log(`🔄 Worker ${workerId} updated shared memory [${index}]: ${oldValue} → ${value}`);

    parentPort.postMessage({
      type: 'SHARED_MEMORY_UPDATED',
      workerId,
      index,
      oldValue,
      newValue: value,
      timestamp: Date.now()
    });
  }

  function handleBidirectionalTest(message) {
    console.log(`🔄 Worker ${workerId} handling bidirectional test`);

    // Send multiple responses to test bidirectional communication
    setTimeout(() => {
      parentPort.postMessage({
        type: 'BIDIRECTIONAL_RESPONSE_1',
        workerId,
        data: message.data,
        timestamp: Date.now()
      });
    }, 100);

    setTimeout(() => {
      parentPort.postMessage({
        type: 'BIDIRECTIONAL_RESPONSE_2',
        workerId,
        data: message.data * 2,
        timestamp: Date.now()
      });
    }, 200);
  }

  function handleComplexData(message) {
    const { data } = message;
    console.log(`📊 Worker ${workerId} processing complex data:`, data.description);

    // Process complex data structure
    const processed = {
      ...data,
      processedBy: workerId,
      processingTime: Date.now(),
      result: data.numbers.map(n => n * workerId)
    };

    parentPort.postMessage({
      type: 'COMPLEX_DATA_PROCESSED',
      workerId,
      processed
    });
  }

  function handleWorkerToWorker(message) {
    console.log(`👥 Worker ${workerId} relaying message to other workers via main thread`);

    // This demonstrates worker-to-worker communication through the main thread
    parentPort.postMessage({
      type: 'RELAY_TO_OTHERS',
      fromWorker: workerId,
      message: message.payload,
      timestamp: Date.now()
    });
  }

  function handleErrorTest(message) {
    console.log(`💥 Worker ${workerId} simulating error...`);

    // Simulate different types of errors
    if (message.errorType === 'reference_error') {
      nonExistentVariable; // ReferenceError
    } else if (message.errorType === 'type_error') {
      null.faultyMethod(); // TypeError
    } else {
      throw new Error(`Simulated error from worker ${workerId}`);
    }
  }

  // Send ready signal
  parentPort.postMessage({ type: 'READY', workerId });
}

// Main thread implementation
async function runCommunicationExample() {
  console.log('🚀 Advanced Worker Thread Communication Example');
  console.log('=' .repeat(70));

  const workers = [];
  const workerCount = 3;

  // Create shared memory buffer
  const sharedBuffer = new SharedArrayBuffer(1024); // 1KB shared buffer
  const sharedArray = new Int32Array(sharedBuffer);

  // Initialize shared memory
  for (let i = 0; i < sharedArray.length; i++) {
    sharedArray[i] = i * 10;
  }

  console.log('🔧 Setting up workers...');

  // Create workers
  for (let i = 0; i < workerCount; i++) {
    const worker = new Worker(__filename, {
      workerData: {
        workerId: i + 1,
        sharedBuffer,
        taskType: i === 0 ? 'producer' : i === 1 ? 'consumer' : 'processor'
      }
    });

    workers.push({
      worker,
      id: i + 1,
      messagesReceived: 0,
      ready: false
    });
  }

  // Set up message handlers
  workers.forEach(({ worker, id }) => {
    worker.on('message', (message) => {
      workers[id - 1].messagesReceived++;
      handleWorkerMessage(message, id, workers);
    });

    worker.on('error', (error) => {
      console.error(`❌ Worker ${id} error:`, error);
    });

    worker.on('exit', (code) => {
      console.log(`👋 Worker ${id} exited with code ${code}`);
    });
  });

  // Wait for all workers to be ready
  await waitForWorkersReady(workers);

  console.log('\n📡 Starting communication tests...\n');

  // Test 1: Basic processing
  console.log('🧪 Test 1: Basic Processing');
  workers.forEach(({ worker, id }) => {
    worker.postMessage({
      type: 'START_PROCESSING',
      task: `Task_${id}`
    });
  });

  await sleep(3000); // Wait for processing to complete

  // Test 2: Shared memory operations
  console.log('\n🧪 Test 2: Shared Memory Operations');
  workers[0].worker.postMessage({
    type: 'SHARED_MEMORY_UPDATE',
    index: 0,
    value: 999
  });

  workers[1].worker.postMessage({
    type: 'SHARED_MEMORY_UPDATE',
    index: 1,
    value: 888
  });

  await sleep(1000);

  // Test 3: Bidirectional communication
  console.log('\n🧪 Test 3: Bidirectional Communication');
  workers[0].worker.postMessage({
    type: 'BIDIRECTIONAL_TEST',
    data: 42
  });

  await sleep(500);

  // Test 4: Complex data structures
  console.log('\n🧪 Test 4: Complex Data Structures');
  const complexData = {
    description: 'Test data structure',
    numbers: [1, 2, 3, 4, 5],
    metadata: {
      created: Date.now(),
      version: '1.0'
    }
  };

  workers[2].worker.postMessage({
    type: 'COMPLEX_DATA',
    data: complexData
  });

  await sleep(1000);

  // Test 5: Worker-to-worker communication
  console.log('\n🧪 Test 5: Worker-to-Worker Communication');
  workers[0].worker.postMessage({
    type: 'WORKER_TO_WORKER',
    payload: 'Hello from worker 1!'
  });

  await sleep(1000);

  // Test 6: Error handling
  console.log('\n🧪 Test 6: Error Handling');
  workers[1].worker.postMessage({
    type: 'ERROR_TEST',
    errorType: 'custom_error'
  });

  await sleep(1000);

  // Cleanup
  console.log('\n🧹 Cleaning up...');
  workers.forEach(({ worker }) => {
    worker.postMessage({ type: 'STOP' });
  });

  // Wait for workers to stop
  await sleep(500);

  console.log('\n📊 Communication Test Summary:');
  workers.forEach(({ id, messagesReceived }) => {
    console.log(`   Worker ${id}: ${messagesReceived} messages processed`);
  });

  console.log('\n💡 Communication Patterns Demonstrated:');
  console.log('   ✓ Bidirectional message passing');
  console.log('   ✓ Shared memory with atomic operations');
  console.log('   ✓ Complex data structure serialization');
  console.log('   ✓ Event-driven communication');
  console.log('   ✓ Error handling and recovery');
  console.log('   ✓ Worker-to-worker communication via main thread');

  console.log('\n🏁 Advanced Communication Example completed');
}

function handleWorkerMessage(message, workerId, allWorkers) {
  switch (message.type) {
    case 'READY':
      console.log(`✅ Worker ${workerId} is ready`);
      break;

    case 'PROGRESS':
      console.log(`📊 Worker ${workerId} progress: ${message.progress}% (${message.task})`);
      break;

    case 'PROCESSING_COMPLETE':
      console.log(`✅ Worker ${workerId} completed: ${message.result}`);
      break;

    case 'SHARED_MEMORY_UPDATED':
      console.log(`🔄 Shared memory updated by worker ${workerId}: [${message.index}] ${message.oldValue} → ${message.newValue}`);
      break;

    case 'BIDIRECTIONAL_RESPONSE_1':
    case 'BIDIRECTIONAL_RESPONSE_2':
      console.log(`🔄 Bidirectional response from worker ${workerId}: ${message.data}`);
      break;

    case 'COMPLEX_DATA_PROCESSED':
      console.log(`📊 Worker ${workerId} processed complex data: ${message.processed.result.length} items`);
      break;

    case 'RELAY_TO_OTHERS':
      console.log(`👥 Worker ${workerId} relaying: ${message.message}`);
      // Relay to other workers
      allWorkers.forEach(({ worker, id }) => {
        if (id !== workerId) {
          worker.postMessage({
            type: 'RELAYED_MESSAGE',
            fromWorker: workerId,
            message: message.message,
            timestamp: message.timestamp
          });
        }
      });
      break;

    case 'RELAYED_MESSAGE':
      console.log(`📬 Worker ${workerId} received relayed message from worker ${message.fromWorker}: ${message.message}`);
      break;

    case 'ERROR':
      console.log(`💥 Worker ${workerId} reported error: ${message.error}`);
      break;

    case 'STOPPED':
      console.log(`🛑 Worker ${workerId} stopped (processed ${message.messageCount} messages)`);
      break;

    default:
      console.log(`❓ Unknown message type from worker ${workerId}: ${message.type}`);
  }
}

async function waitForWorkersReady(workers) {
  const readyPromises = workers.map(({ worker, id }) =>
    new Promise(resolve => {
      const handler = (message) => {
        if (message.type === 'READY') {
          worker.off('message', handler);
          resolve();
        }
      };
      worker.on('message', handler);
    })
  );

  await Promise.all(readyPromises);
  console.log('🎉 All workers are ready!');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Run the example
if (isMainThread) {
  runCommunicationExample().catch(console.error);
}
