/**
 * exec() vs spawn() Comparison Example
 *
 * This example demonstrates the key differences between exec() and spawn():
 * - exec(): Buffers entire output, good for small amounts of data
 * - spawn(): Streams output, good for large amounts of data
 * - Performance comparisons
 * - Memory usage differences
 * - Real-world use cases
 */

const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

async function compareBasicCommands() {
  console.log('🔍 Basic Command Comparison');
  console.log('=' .repeat(40));

  const command = 'echo "Hello World" && date';

  console.log(`Command: ${command}\n`);

  // Test exec()
  console.log('📝 Using exec() (buffered output):');
  const execStart = Date.now();

  await new Promise((resolve) => {
    exec(command, (error, stdout, stderr) => {
      const execTime = Date.now() - execStart;
      if (error) {
        console.error(`❌ exec() error: ${error.message}`);
        resolve();
        return;
      }

      console.log(`Output: ${stdout.trim()}`);
      if (stderr) console.log(`Stderr: ${stderr.trim()}`);
      console.log(`⏱️  Time: ${execTime}ms\n`);
      resolve();
    });
  });

  // Test spawn()
  console.log('🚀 Using spawn() (streaming output):');
  const spawnStart = Date.now();

  await new Promise((resolve) => {
    const child = spawn('sh', ['-c', command]);

    child.stdout.on('data', (data) => {
      process.stdout.write(`📄 ${data}`);
    });

    child.stderr.on('data', (data) => {
      console.error(`❌ ${data}`);
    });

    child.on('close', (code) => {
      const spawnTime = Date.now() - spawnStart;
      console.log(`⏱️  Time: ${spawnTime}ms`);
      console.log(`Exit code: ${code}\n`);
      resolve();
    });
  });
}

async function compareLargeOutput() {
  console.log('📊 Large Output Comparison');
  console.log('=' .repeat(40));

  // Create a command that generates a lot of output
  const largeOutputCommand = 'for i in {1..1000}; do echo "Line $i: $(date)"; done';

  console.log('Generating 1000 lines of output...\n');

  // Test exec() with large output
  console.log('📝 exec() with large output:');
  const execStart = Date.now();

  try {
    await new Promise((resolve, reject) => {
      exec(largeOutputCommand, { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
        const execTime = Date.now() - execStart;
        if (error) {
          console.error(`❌ exec() error: ${error.message}`);
          reject(error);
          return;
        }

        console.log(`✅ Completed in ${execTime}ms`);
        console.log(`📏 Output size: ${stdout.length} characters`);
        console.log(`📏 Last few lines: ${stdout.split('\n').slice(-3).join('\n')}\n`);
        resolve();
      });
    });
  } catch (error) {
    console.log(`💥 exec() failed: ${error.message}\n`);
  }

  // Test spawn() with large output
  console.log('🚀 spawn() with large output:');
  const spawnStart = Date.now();
  let lineCount = 0;

  await new Promise((resolve) => {
    const child = spawn('sh', ['-c', largeOutputCommand]);

    child.stdout.on('data', (data) => {
      lineCount += data.toString().split('\n').length - 1;
      // Don't print all output to avoid cluttering the console
    });

    child.stderr.on('data', (data) => {
      console.error(`❌ ${data}`);
    });

    child.on('close', (code) => {
      const spawnTime = Date.now() - spawnStart;
      console.log(`✅ Completed in ${spawnTime}ms`);
      console.log(`📏 Processed ${lineCount} lines`);
      console.log(`Exit code: ${code}\n`);
      resolve();
    });
  });
}

 

async function demonstrateRealWorldUseCases() {
  console.log('🌍 Real-World Use Cases');
  console.log('=' .repeat(40));

  // Use case 1: Quick status check (exec preferred)
  console.log('📋 Use case 1: System status check (exec preferred)');
  await new Promise((resolve) => {
    exec('uptime && echo "CPU cores: $(nproc)" && echo "Memory: $(free -h | grep Mem | awk \'{print $3 "/" $2}\')"', (error, stdout, stderr) => {
      if (!error) {
        console.log(stdout);
      }
      resolve();
    });
  });

  // Use case 2: Log processing (spawn preferred)
  console.log('📄 Use case 2: Large log file processing (spawn preferred)');
  const logFile = path.join(__dirname, '../utils/data.json');

  if (fs.existsSync(logFile)) {
    console.log('Processing large file with spawn()...');

    const grep = spawn('grep', ['numbers', logFile]);
    let matchCount = 0;

    grep.stdout.on('data', (data) => {
      matchCount += data.toString().split('\n').length - 1;
    });

    grep.on('close', (code) => {
      console.log(`Found ${matchCount} matches in the file\n`);
    });
  } else {
    console.log('Log file not found, skipping this test\n');
  }

  // Use case 3: Image processing (spawn preferred for large data)
  console.log('🖼️  Use case 3: Image processing simulation (spawn preferred)');

  // Simulate processing multiple images
  const imageProcessingCommand = `
    echo "Processing image 1..."
    sleep 0.1
    echo "Processing image 2..."
    sleep 0.1
    echo "Processing image 3..."
    sleep 0.1
    echo "All images processed!"
  `;

  const imageProcessor = spawn('sh', ['-c', imageProcessingCommand]);

  imageProcessor.stdout.on('data', (data) => {
    process.stdout.write(`📸 ${data}`);
  });

  imageProcessor.on('close', (code) => {
    console.log(`Image processing completed with exit code ${code}\n`);
  });

  // Wait for image processing to complete
  await new Promise(resolve => {
    imageProcessor.on('close', resolve);
  });
}

async function demonstrateErrorHandling() {
  console.log('🚨 Error Handling Comparison');
  console.log('=' .repeat(40));

  console.log('Testing exec() with command that produces stderr...');
  await new Promise((resolve) => {
    exec('node -e "console.error(\'This is stderr\'); console.log(\'This is stdout\'); process.exit(1)"', (error, stdout, stderr) => {
      console.log(`📝 exec() results:`);
      console.log(`  stdout: "${stdout.trim()}"`);
      console.log(`  stderr: "${stderr.trim()}"`);
      console.log(`  exit code: ${error ? error.code : 0}`);
      console.log(`  error: ${error ? error.message : 'none'}\n`);
      resolve();
    });
  });

  console.log('Testing spawn() with command that produces stderr...');
  await new Promise((resolve) => {
    const child = spawn('node', ['-e', 'console.error("This is stderr"); console.log("This is stdout"); process.exit(1)']);

    let stdoutData = '';
    let stderrData = '';

    child.stdout.on('data', (data) => {
      stdoutData += data;
    });

    child.stderr.on('data', (data) => {
      stderrData += data;
    });

    child.on('close', (code) => {
      console.log(`🚀 spawn() results:`);
      console.log(`  stdout: "${stdoutData.trim()}"`);
      console.log(`  stderr: "${stderrData.trim()}"`);
      console.log(`  exit code: ${code}\n`);
      resolve();
    });
  });
}

async function runExecSpawnComparison() {
  console.log('🚀 exec() vs spawn() Comparison Example');
  console.log('=' .repeat(60));
  console.log('This example compares the two most common child process methods\n');

  try {
    // Basic command comparison
    await compareBasicCommands();

    // Large output comparison
    await compareLargeOutput();

    // Real-world use cases
    await demonstrateRealWorldUseCases();

    // Error handling comparison
    await demonstrateErrorHandling();

    console.log('📚 exec() vs spawn() Summary:');
    console.log('=' .repeat(50));
    console.log('📝 exec():');
    console.log('  ✅ Simple to use, buffered output');
    console.log('  ✅ Good for small amounts of data');
    console.log('  ✅ Built-in shell command execution');
    console.log('  ❌ Buffers entire output in memory');
    console.log('  ❌ Limited by maxBuffer setting');
    console.log('  ❌ Slower for large data streams');
    console.log('');
    console.log('🚀 spawn():');
    console.log('  ✅ Streams data, memory efficient');
    console.log('  ✅ Handles large amounts of data well');
    console.log('  ✅ More control over stdio');
    console.log('  ✅ Better performance for long-running processes');
    console.log('  ❌ More complex to set up');
    console.log('  ❌ Requires manual argument parsing');
    console.log('  ❌ No built-in shell features');
    console.log('');
    console.log('💡 When to use exec():');
    console.log('  • Shell commands with small output');
    console.log('  • Simple system administration tasks');
    console.log('  • Quick status checks');
    console.log('  • Commands that fit in memory buffers');
    console.log('');
    console.log('💡 When to use spawn():');
    console.log('  • Large data processing');
    console.log('  • Long-running processes');
    console.log('  • Real-time data streaming');
    console.log('  • External tools with big output');
    console.log('  • Better performance requirements');

  } catch (error) {
    console.error('💥 Error in exec/spawn comparison:', error);
  }

  console.log('\n🏁 exec() vs spawn() Comparison Example completed');
}

// Run the comparison
runExecSpawnComparison();
