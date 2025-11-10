/**
 * Basic Child Process Example
 *
 * This example demonstrates the fundamental usage of Node.js child processes:
 * - spawn(): For streaming large amounts of data
 * - exec(): For executing shell commands and getting buffered output
 * - execFile(): For executing executable files directly
 * - fork(): For running Node.js scripts in child processes
 * - Communication between parent and child processes
 */

const { spawn, exec, execFile, fork } = require('child_process');
const path = require('path');
const fs = require('fs');

async function demonstrateSpawn() {
  console.log('🚀 Demonstrating spawn() - Streaming output');
  console.log('-'.repeat(50));

  return new Promise((resolve, reject) => {
    // Use spawn for streaming large outputs like 'ls -la'
    const ls = spawn('ls', ['-la'], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'] // stdin, stdout, stderr
    });

    console.log('📂 Listing directory contents (streaming):');

    // Handle stdout data events
    ls.stdout.on('data', (data) => {
      process.stdout.write(`📄 ${data}`);
    });

    // Handle stderr
    ls.stderr.on('data', (data) => {
      console.error(`❌ stderr: ${data}`);
    });

    // Handle process completion
    ls.on('close', (code) => {
      console.log(`✅ spawn() completed with exit code: ${code}\n`);
      resolve(code);
    });

    ls.on('error', (error) => {
      console.error(`💥 spawn() error: ${error.message}`);
      reject(error);
    });
  });
}

async function demonstrateExec() {
  console.log('🔧 Demonstrating exec() - Buffered output');
  console.log('-'.repeat(50));

  return new Promise((resolve, reject) => {
    // Use exec for commands where you want buffered output
    exec('echo "Hello from exec!" && date && uptime', (error, stdout, stderr) => {
      if (error) {
        console.error(`💥 exec() error: ${error.message}`);
        reject(error);
        return;
      }

      if (stderr) {
        console.log(`⚠️  stderr: ${stderr}`);
      }

      console.log('📝 Buffered output from exec():');
      console.log(stdout);
      console.log('✅ exec() completed successfully\n');
      resolve(stdout);
    });
  });
}

async function demonstrateExecFile() {
  console.log('⚙️  Demonstrating execFile() - Direct executable');
  console.log('-'.repeat(50));

  return new Promise((resolve, reject) => {
    // Use execFile for running executable files directly (more efficient than exec)
    const nodePath = process.execPath; // Path to current Node.js executable

    execFile(nodePath, ['-e', 'console.log("Hello from execFile!"); process.version'], (error, stdout, stderr) => {
      if (error) {
        console.error(`💥 execFile() error: ${error.message}`);
        reject(error);
        return;
      }

      if (stderr) {
        console.log(`⚠️  stderr: ${stderr}`);
      }

      console.log('🔧 Direct executable output:');
      console.log(stdout.trim());
      console.log('✅ execFile() completed successfully\n');
      resolve(stdout);
    });
  });
}

async function demonstrateFork() {
  console.log('🔀 Demonstrating fork() - Node.js child processes');
  console.log('-'.repeat(50));

  return new Promise((resolve, reject) => {
    // Create a simple child script for demonstration
    const childScript = `
      console.log('👶 Child process started');
      console.log('📊 Child PID:', process.pid);
      console.log('👨 Parent PID:', process.ppid);

      // Send message to parent
      process.send({ type: 'greeting', message: 'Hello from child!', timestamp: Date.now() });

      // Listen for messages from parent
      process.on('message', (message) => {
        console.log('📨 Child received:', message);
        if (message.type === 'compute') {
          const result = message.numbers.reduce((sum, num) => sum + num, 0);
          process.send({ type: 'result', sum: result });
        }
      });

      // Exit after 2 seconds
      setTimeout(() => {
        console.log('👶 Child process exiting...');
        process.exit(0);
      }, 2000);
    `;

    // Write child script to temporary file
    const childScriptPath = path.join(__dirname, 'temp-child.js');
    fs.writeFileSync(childScriptPath, childScript);

    // Fork the child process
    const child = fork(childScriptPath);

    console.log('👨 Parent process started child');

    // Listen for messages from child
    child.on('message', (message) => {
      console.log('📨 Parent received from child:', message);
    });

    // Send message to child
    child.send({ type: 'instruction', message: 'Please compute this sum', numbers: [1, 2, 3, 4, 5] });

    // Handle child process events
    child.on('close', (code, signal) => {
      console.log(`✅ Child process exited with code: ${code}, signal: ${signal}`);

      // Clean up temporary file
      try {
        fs.unlinkSync(childScriptPath);
      } catch (err) {
        console.warn('⚠️  Could not clean up temp file:', err.message);
      }

      resolve(code);
    });

    child.on('error', (error) => {
      console.error(`💥 Child process error: ${error.message}`);
      reject(error);
    });

    // Handle child exit signal
    child.on('exit', (code, signal) => {
      console.log(`🔚 Child process exit event - code: ${code}, signal: ${signal}`);
    });
  });
}

async function demonstrateErrorHandling() {
  console.log('🚨 Demonstrating error handling');
  console.log('-'.repeat(50));

  console.log('Testing spawn with invalid command...');
  const invalid = spawn('nonexistentcommand123', []);

  return new Promise((resolve) => {
    invalid.on('error', (error) => {
      console.log(`✅ Expected error caught: ${error.message}`);
      resolve();
    });
  });
}

async function demonstrateDetachedProcess() {
  console.log('🔗 Demonstrating detached child process');
  console.log('-'.repeat(50));

  return new Promise((resolve) => {
    // Create a detached child process that continues running after parent exits
    const detachedChild = spawn('node', ['-e', `
      console.log('🔗 Detached child started, PID:', process.pid);
      setInterval(() => {
        console.log('🔗 Detached child still running at', new Date().toISOString());
      }, 1000);
    `], {
      detached: true,  // Run independently of parent
      stdio: 'ignore'  // Ignore stdio to prevent hanging
    });

    console.log(`🔗 Started detached child process with PID: ${detachedChild.pid}`);

    // Unref the child so parent can exit while child continues
    detachedChild.unref();

    // Give it a moment to start, then resolve
    setTimeout(() => {
      console.log('🔗 Parent process continuing while child runs detached...');
      console.log('💡 The detached child will continue running even after this script exits\n');
      resolve();
    }, 500);
  });
}

async function runBasicChildProcessExample() {
  console.log('🚀 Basic Child Process Example');
  console.log('=' .repeat(60));
  console.log('This example demonstrates the four main ways to create child processes in Node.js\n');

  try {
    // Demonstrate spawn()
    await demonstrateSpawn();

    // Demonstrate exec()
    await demonstrateExec();

    // Demonstrate execFile()
    await demonstrateExecFile();

    // Demonstrate fork()
    await demonstrateFork();

    // Demonstrate error handling
    await demonstrateErrorHandling();

    // Demonstrate detached processes
    await demonstrateDetachedProcess();

    console.log('📚 Child Process Methods Summary:');
    console.log('• spawn(): Best for streaming large data, custom stdio handling');
    console.log('• exec(): Best for shell commands, buffered output, simple operations');
    console.log('• execFile(): Best for direct executable files, better performance than exec()');
    console.log('• fork(): Best for running Node.js scripts, IPC communication');
    console.log('• detached: Run processes independently of parent lifecycle');

    console.log('\n💡 When to use child processes:');
    console.log('• Running external commands or scripts');
    console.log('• CPU-intensive tasks (when worker threads aren\'t suitable)');
    console.log('• Isolating risky operations');
    console.log('• Creating microservices or background services');
    console.log('• Running different Node.js versions');

  } catch (error) {
    console.error('💥 Error in basic child process example:', error);
  }

  console.log('\n🏁 Basic Child Process Example completed');
}

// Run the example
runBasicChildProcessExample();
