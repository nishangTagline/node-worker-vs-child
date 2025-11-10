/**
 * Utility functions for CPU-intensive operations
 * These simulate heavy computational tasks that benefit from parallel processing
 */

/**
 * Performs a computationally intensive mathematical operation
 * Simulates a complex calculation that would block the event loop
 * @param {number} iterations - Number of computation iterations
 * @param {number} complexity - Complexity factor (higher = more CPU intensive)
 * @returns {number} Result of the computation
 */
function heavyComputation(iterations = 1000000, complexity = 10) {
  let result = 0;
  for (let i = 0; i < iterations; i++) {
    // Simulate complex mathematical operations
    result += Math.sin(i) * Math.cos(i) * Math.tan(i / (complexity + 1));
    result += Math.sqrt(Math.abs(Math.sin(i * complexity)));
    result += Math.pow(Math.sin(i), 2) + Math.pow(Math.cos(i), 2); // Should equal 1
  }
  return result;
}

/**
 * Processes an array of numbers with heavy computations
 * @param {number[]} data - Array of numbers to process
 * @param {number} complexity - Computation complexity factor
 * @returns {number[]} Array of processed results
 */
function processDataArray(data, complexity = 5) {
  return data.map((num, index) => {
    // Simulate data processing with heavy calculations
    let result = num;
    for (let i = 0; i < complexity * 1000; i++) {
      result += Math.sin(num + i) * Math.cos(num - i);
      result = Math.sqrt(Math.abs(result)) * Math.sin(result);
    }
    return result + index; // Add index to make each result unique
  });
}

/**
 * Simulates a matrix multiplication operation (CPU intensive)
 * @param {number[][]} matrixA - First matrix
 * @param {number[][]} matrixB - Second matrix
 * @returns {number[][]} Result matrix
 */
function matrixMultiplication(matrixA, matrixB) {
  const result = [];
  for (let i = 0; i < matrixA.length; i++) {
    result[i] = [];
    for (let j = 0; j < matrixB[0].length; j++) {
      let sum = 0;
      for (let k = 0; k < matrixA[0].length; k++) {
        sum += matrixA[i][k] * matrixB[k][j];
      }
      result[i][j] = sum;
    }
  }
  return result;
}

/**
 * Generates a large dataset for testing
 * @param {number} size - Size of the dataset
 * @returns {number[]} Array of random numbers
 */
function generateLargeDataset(size = 10000) {
  const data = [];
  for (let i = 0; i < size; i++) {
    data.push(Math.random() * 1000);
  }
  return data;
}

/**
 * Performs multiple rounds of heavy computations
 * @param {number} rounds - Number of computation rounds
 * @param {number} iterations - Iterations per round
 * @returns {number[]} Array of results from each round
 */
function multiRoundComputation(rounds = 10, iterations = 500000) {
  const results = [];
  for (let round = 0; round < rounds; round++) {
    let result = 0;
    for (let i = 0; i < iterations; i++) {
      result += Math.sin(i + round) * Math.cos(i - round);
      result += Math.exp(Math.sin(i * 0.01)) / Math.exp(Math.cos(i * 0.01));
    }
    results.push(result);
  }
  return results;
}

module.exports = {
  heavyComputation,
  processDataArray,
  matrixMultiplication,
  generateLargeDataset,
  multiRoundComputation
};
