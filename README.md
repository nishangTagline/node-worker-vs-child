# Node.js Concurrency Playground

A comprehensive demonstration of Node.js concurrency patterns using Worker Threads and Child Processes. This project showcases when and how to use different concurrency approaches for optimal performance.

## Project Structure

```
node-concurrency-playground/
├── README.md
├── package.json
├── worker-threads/
│   ├── README.md                 # Worker threads documentation
│   ├── express-server.js         # Express server with worker threads
│   ├── worker-task-processor.js  # Worker task processor
│   ├── example-basic.js          # Basic worker thread usage
│   ├── example-cpu-intensive.js  # CPU-intensive tasks with workers
│   └── example-communication.js  # Inter-thread communication
├── child-process/
│   ├── README.md                 # Child processes documentation
│   ├── express-server.js         # Express server with child processes
│   ├── example-basic.js          # Basic child process usage
│   ├── example-exec-spawn.js     # exec() vs spawn() comparison
│   └── example-microservice.js   # Microservice architecture
├── benchmarks/
│   ├── cpu-intensive-test.js     # Performance benchmarks
│   └── io-intensive-test.js      # I/O performance tests
└── utils/
    ├── heavy-task.js            # Shared CPU-intensive operations
    └── data.json               # Test data for examples
```

## Worker Threads vs Child Processes

For detailed documentation on each approach, see:
- **[Worker Threads Guide](./worker-threads/README.md)** - Complete worker threads documentation
- **[Child Processes Guide](./child-process/README.md)** - Complete child processes documentation

### Choosing the Right Concurrency Model

| Aspect | Worker Threads | Child Processes |
|--------|----------------|-----------------|
| **Best For** | CPU-intensive tasks | I/O-intensive tasks, system integration |
| **Memory** | Shared memory possible | Isolated memory spaces |
| **Communication** | Fast (shared buffers + messages) | Slower (message passing only) |
| **Overhead** | Low (same process) | High (separate processes) |
| **Isolation** | Thread-level | Process-level (complete) |
| **Use Cases** | Data processing, algorithms | External commands, microservices |
| **Performance** | High for CPU tasks | High for I/O tasks |
| **Complexity** | Moderate (thread safety) | Low to moderate |

### When to Use Worker Threads
- **CPU-intensive computations**: Mathematical calculations, data processing, image manipulation
- **Parallel algorithms**: Multi-core utilization for computational tasks
- **Shared memory needs**: Large datasets that benefit from memory sharing
- **Real-time processing**: Low-latency parallel processing requirements
- **JavaScript-heavy workloads**: Pure computation without external dependencies

### When to Use Child Processes
- **External command execution**: Running shell commands, scripts, or system utilities
- **I/O-bound operations**: File processing, network operations, database tasks
- **Security isolation**: Sandboxing untrusted code or operations
- **Legacy system integration**: Interfacing with existing command-line tools
- **Resource management**: Setting memory/CPU limits per operation
- **Microservice architecture**: Running separate services as isolated processes

## Getting Started

```bash
# Install dependencies
npm install

# Run worker thread examples
npm run worker:basic       # Basic worker usage
npm run worker:cpu         # CPU-intensive tasks
npm run worker:comm        # Thread communication
npm run worker:express     # Express server with workers

# Run child process examples
npm run child:basic        # Basic child process usage
npm run child:exec-spawn   # exec() vs spawn() comparison
npm run child:microservice # Microservice architecture
npm run child:express      # Express server with child processes

# Run examples directly
node worker-threads/example-basic.js
node worker-threads/express-server.js
node child-process/example-basic.js
node child-process/express-server.js
```

## Examples Overview

### Worker Threads

1. **Basic Example** (`worker-threads/example-basic.js`)
   - Creating and managing worker threads
   - Basic message passing
   - Error handling

2. **CPU Intensive** (`worker-threads/example-cpu-intensive.js`)
   - Parallel processing of heavy computations
   - Performance comparison with single-threaded approach
   - Load balancing across cores

3. **Communication** (`worker-threads/example-communication.js`)
   - Advanced message passing patterns
   - Shared memory usage
   - Event-driven communication

4. **Express Server** (`worker-threads/express-server.js`)
   - Express.js integration with worker threads
   - CPU-intensive API endpoints
   - Worker pool management for web servers

### Child Processes

1. **Basic Example** (`child-process/example-basic.js`)
   - All four child process methods: `spawn()`, `exec()`, `execFile()`, `fork()`
   - Error handling and detached processes
   - Process lifecycle management

2. **exec() vs spawn() Comparison** (`child-process/example-exec-spawn.js`)
   - Performance comparison between buffered and streaming approaches
   - Memory usage analysis for different data sizes
   - Real-world use cases (system monitoring, log processing)

3. **Microservice Architecture** (`child-process/example-microservice.js`)
   - Service orchestration with multiple instances
   - Load balancing and health monitoring
   - Inter-process communication patterns
   - Graceful shutdown and service discovery

4. **Express Server** (`child-process/express-server.js`)
   - Express.js integration with child processes
   - I/O-intensive API endpoints
   - Process pool management for system operations

## Performance Considerations

- Worker threads share memory but have overhead for thread creation
- Child processes provide isolation but have higher memory footprint
- Always benchmark your specific use case
- Consider the number of CPU cores available
