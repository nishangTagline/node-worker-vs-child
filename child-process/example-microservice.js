/**
 * Microservice Architecture with Child Processes
 *
 * This example demonstrates building a microservice architecture using child processes:
 * - Isolated services running in separate processes
 * - Inter-process communication via messaging
 * - Load balancing across multiple service instances
 * - Service discovery and health monitoring
 * - Graceful shutdown and cleanup
 */

const { fork } = require('child_process');
const path = require('path');
const fs = require('fs');

// Service definitions
const SERVICES = {
  AUTH: 'auth-service',
  USER: 'user-service',
  PAYMENT: 'payment-service',
  NOTIFICATION: 'notification-service'
};

// Create service scripts
function createServiceScript(serviceName, serviceLogic) {
  const script = `
    const serviceName = '${serviceName}';

    console.log(\`🚀 \${serviceName} started (PID: \${process.pid})\`);

    // Service state
    let requestCount = 0;
    let isHealthy = true;
    let startTime = Date.now();

    // Handle messages from orchestrator
    process.on('message', (message) => {
      requestCount++;

      try {
        switch (message.type) {
          case 'REQUEST':
            handleRequest(message);
            break;

          case 'HEALTH_CHECK':
            handleHealthCheck(message);
            break;

          case 'SHUTDOWN':
            handleShutdown(message);
            break;

          default:
            console.log(\`❓ \${serviceName} received unknown message: \${message.type}\`);
        }
      } catch (error) {
        console.error(\`💥 \${serviceName} error: \${error.message}\`);
        process.send({
          type: 'ERROR',
          service: serviceName,
          error: error.message,
          originalMessage: message
        });
      }
    });

    function handleRequest(message) {
      const { id, action, data } = message;

      console.log(\`📨 \${serviceName} processing request \${id}: \${action}\`);

      // Simulate processing time
      setTimeout(() => {
        let response;

        switch (action) {
          case 'login':
            response = { success: true, token: 'jwt_' + Math.random().toString(36).substr(2, 9), userId: data.username };
            break;

          case 'getProfile':
            response = { userId: data.userId, name: 'John Doe', email: 'john@example.com' };
            break;

          case 'processPayment':
            response = { transactionId: 'txn_' + Date.now(), amount: data.amount, status: 'completed' };
            break;

          case 'sendNotification':
            response = { notificationId: 'notif_' + Date.now(), type: data.type, sent: true };
            break;

          default:
            response = { error: 'Unknown action: ' + action };
        }

        process.send({
          type: 'RESPONSE',
          service: serviceName,
          requestId: id,
          response: response,
          processingTime: Date.now() - message.timestamp
        });
      }, Math.random() * 200 + 50); // Random processing time 50-250ms
    }

    function handleHealthCheck(message) {
      const uptime = Date.now() - startTime;
      const health = {
        service: serviceName,
        status: isHealthy ? 'healthy' : 'unhealthy',
        uptime: uptime,
        requestsProcessed: requestCount,
        memory: process.memoryUsage(),
        pid: process.pid
      };

      process.send({
        type: 'HEALTH_RESPONSE',
        service: serviceName,
        health: health
      });
    }

    function handleShutdown(message) {
      console.log(\`🛑 \${serviceName} shutting down...\`);
      isHealthy = false;

      // Simulate cleanup
      setTimeout(() => {
        console.log(\`✅ \${serviceName} shutdown complete\`);
        process.send({
          type: 'SHUTDOWN_COMPLETE',
          service: serviceName
        });
        process.exit(0);
      }, 500);
    }

    // Send ready signal
    process.send({ type: 'SERVICE_READY', service: serviceName });
  `;

  return script;
}

// Orchestrator class to manage services
class MicroserviceOrchestrator {
  constructor() {
    this.services = new Map();
    this.serviceInstances = new Map();
    this.requestCounter = 0;
    this.tempFiles = [];
  }

  async startService(serviceName, instanceCount = 1) {
    console.log(`🏗️  Starting ${instanceCount} instance(s) of ${serviceName}...`);

    const instances = [];

    for (let i = 0; i < instanceCount; i++) {
      const instance = await this.startServiceInstance(serviceName, i + 1);
      instances.push(instance);
    }

    this.serviceInstances.set(serviceName, instances);
    console.log(`✅ ${serviceName} service started with ${instances.length} instance(s)\n`);
  }

  async startServiceInstance(serviceName, instanceId) {
    const serviceLogic = createServiceScript(serviceName);
    const tempFilePath = path.join(__dirname, `temp-${serviceName}-${instanceId}.js`);

    // Write service script to temp file
    fs.writeFileSync(tempFilePath, serviceLogic);
    this.tempFiles.push(tempFilePath);

    // Fork the service
    const child = fork(tempFilePath, [], {
      stdio: ['pipe', 'pipe', 'pipe', 'ipc']
    });

    const instance = {
      child,
      serviceName,
      instanceId,
      ready: false,
      requestCount: 0,
      lastHealthCheck: null
    };

    // Handle messages from service
    child.on('message', (message) => {
      this.handleServiceMessage(instance, message);
    });

    child.on('error', (error) => {
      console.error(`💥 Service ${serviceName} instance ${instanceId} error:`, error);
    });

    child.on('exit', (code, signal) => {
      console.log(`🔚 Service ${serviceName} instance ${instanceId} exited (code: ${code}, signal: ${signal})`);
      instance.ready = false;
    });

    // Wait for service to be ready
    await new Promise((resolve) => {
      const readyHandler = (message) => {
        if (message.type === 'SERVICE_READY') {
          child.off('message', readyHandler);
          instance.ready = true;
          console.log(`🎉 ${serviceName} instance ${instanceId} ready (PID: ${child.pid})`);
          resolve();
        }
      };
      child.on('message', readyHandler);
    });

    return instance;
  }

  handleServiceMessage(instance, message) {
    switch (message.type) {
      case 'SERVICE_READY':
        // Already handled in startServiceInstance
        break;

      case 'RESPONSE':
        this.handleServiceResponse(message);
        break;

      case 'HEALTH_RESPONSE':
        instance.lastHealthCheck = message.health;
        break;

      case 'ERROR':
        console.error(`🚨 Service error from ${message.service}:`, message.error);
        break;

      case 'SHUTDOWN_COMPLETE':
        console.log(`✅ ${message.service} shutdown complete`);
        break;

      default:
        console.log(`❓ Unknown message from ${instance.serviceName}:`, message.type);
    }
  }

  handleServiceResponse(message) {
    console.log(`📬 Response from ${message.service}:`, message.response);
    console.log(`   Request ID: ${message.requestId}, Processing time: ${message.processingTime}ms\n`);
  }

  async sendRequest(serviceName, action, data = {}) {
    const instances = this.serviceInstances.get(serviceName);
    if (!instances || instances.length === 0) {
      throw new Error(`No instances available for service: ${serviceName}`);
    }

    // Simple round-robin load balancing
    const instance = instances[this.requestCounter % instances.length];
    this.requestCounter++;

    if (!instance.ready) {
      throw new Error(`Service ${serviceName} instance ${instance.instanceId} is not ready`);
    }

    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    instance.child.send({
      type: 'REQUEST',
      id: requestId,
      action,
      data,
      timestamp: Date.now()
    });

    instance.requestCount++;
    return requestId;
  }

  async checkHealth() {
    console.log('🏥 Performing health checks...');

    for (const [serviceName, instances] of this.serviceInstances) {
      for (const instance of instances) {
        if (instance.ready) {
          instance.child.send({ type: 'HEALTH_CHECK' });
        }
      }
    }

    // Wait a bit for health responses
    await new Promise(resolve => setTimeout(resolve, 100));

    // Display health status
    console.log('\n📊 Health Status:');
    for (const [serviceName, instances] of this.serviceInstances) {
      console.log(`  ${serviceName}:`);
      instances.forEach((instance, index) => {
        const health = instance.lastHealthCheck;
        if (health) {
          console.log(`    Instance ${index + 1}: ${health.status} (${health.requestsProcessed} requests, ${Math.round(health.uptime/1000)}s uptime)`);
        } else {
          console.log(`    Instance ${index + 1}: No health data`);
        }
      });
    }
    console.log('');
  }

  async shutdown() {
    console.log('🛑 Shutting down all services...');

    const shutdownPromises = [];

    for (const [serviceName, instances] of this.serviceInstances) {
      for (const instance of instances) {
        if (instance.ready) {
          shutdownPromises.push(new Promise((resolve) => {
            const shutdownHandler = (message) => {
              if (message.type === 'SHUTDOWN_COMPLETE') {
                instance.child.off('message', shutdownHandler);
                resolve();
              }
            };
            instance.child.on('message', shutdownHandler);

            instance.child.send({ type: 'SHUTDOWN' });
          }));
        }
      }
    }

    await Promise.all(shutdownPromises);
    console.log('✅ All services shut down');

    // Clean up temp files
    this.tempFiles.forEach(filePath => {
      try {
        fs.unlinkSync(filePath);
      } catch (error) {
        console.warn(`⚠️  Could not clean up ${filePath}:`, error.message);
      }
    });

    console.log('🧹 Cleanup complete');
  }
}

async function simulateUserJourney(orchestrator) {
  console.log('👤 Simulating user journey...');

  try {
    // User login
    console.log('🔐 User logging in...');
    const loginRequest = await orchestrator.sendRequest(SERVICES.AUTH, 'login', { username: 'john_doe' });
    await new Promise(resolve => setTimeout(resolve, 300));

    // Get user profile
    console.log('👤 Fetching user profile...');
    const profileRequest = await orchestrator.sendRequest(SERVICES.USER, 'getProfile', { userId: 'john_doe' });
    await new Promise(resolve => setTimeout(resolve, 300));

    // Process payment
    console.log('💳 Processing payment...');
    const paymentRequest = await orchestrator.sendRequest(SERVICES.PAYMENT, 'processPayment', { amount: 99.99 });
    await new Promise(resolve => setTimeout(resolve, 300));

    // Send notification
    console.log('📧 Sending notification...');
    const notificationRequest = await orchestrator.sendRequest(SERVICES.NOTIFICATION, 'sendNotification', { type: 'payment_success' });
    await new Promise(resolve => setTimeout(resolve, 500));

    console.log('✅ User journey completed\n');

  } catch (error) {
    console.error('💥 Error in user journey:', error.message);
  }
}

async function simulateLoadBalancing(orchestrator) {
  console.log('⚖️  Testing load balancing...');

  const requests = [];
  for (let i = 0; i < 10; i++) {
    requests.push(orchestrator.sendRequest(SERVICES.USER, 'getProfile', { userId: `user_${i}` }));
  }

  await Promise.all(requests);
  console.log('✅ Load balancing test completed\n');
}

async function runMicroserviceExample() {
  console.log('🚀 Microservice Architecture Example');
  console.log('=' .repeat(60));
  console.log('Demonstrating microservices using child processes\n');

  const orchestrator = new MicroserviceOrchestrator();

  try {
    // Start services with multiple instances for load balancing
    await orchestrator.startService(SERVICES.AUTH, 2);
    await orchestrator.startService(SERVICES.USER, 3);
    await orchestrator.startService(SERVICES.PAYMENT, 2);
    await orchestrator.startService(SERVICES.NOTIFICATION, 1);

    console.log('🎯 All services started! Testing microservice architecture...\n');

    // Perform health check
    await orchestrator.checkHealth();

    // Simulate user journey
    await simulateUserJourney(orchestrator);

    // Test load balancing
    await simulateLoadBalancing(orchestrator);

    // Final health check
    await orchestrator.checkHealth();

    console.log('📚 Microservice Architecture Benefits:');
    console.log('• 🔒 Isolation: Services run in separate processes');
    console.log('• 📈 Scalability: Multiple instances per service');
    console.log('• ⚖️  Load Balancing: Round-robin distribution');
    console.log('• 🏥 Health Monitoring: Service health checks');
    console.log('• 🔄 Resilience: Failure isolation between services');
    console.log('• 🚀 Performance: Parallel processing across cores');
    console.log('• 🛡️  Security: Process-level isolation');

    console.log('\n💡 When to use microservices with child processes:');
    console.log('• Complex applications with multiple domains');
    console.log('• Need for fault isolation between components');
    console.log('• Horizontal scaling requirements');
    console.log('• Mixed technology stacks');
    console.log('• High availability requirements');

  } catch (error) {
    console.error('💥 Error in microservice example:', error);
  } finally {
    // Clean shutdown
    await orchestrator.shutdown();
  }

  console.log('\n🏁 Microservice Architecture Example completed');
}

// Run the example
runMicroserviceExample();
