// backend/utils/fileOperations.js
const fs = require('fs/promises'); // For async file operations
const path = require('path');

// Data storage directory
const dataDir = path.join(__dirname, '..', 'data'); // Assuming 'data' folder at backend root

// Ensure data directory exists
async function ensureDataDirectory() {
    try {
        await fs.mkdir(dataDir, { recursive: true });
    } catch (error) {
        console.error('Error creating data directory:', error);
        throw error;
    }
}

// Function to read data from a JSON file
async function readData(fileName) {
    const filePath = path.join(dataDir, `${fileName}.json`);
    try {
        await fs.access(filePath); // Check if file exists
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') { // File not found
            return []; // Return empty array if file doesn't exist
        }
        console.error(`Error reading ${fileName}.json:`, error);
        throw error;
    }
}

// Function to write data to a JSON file
async function writeData(fileName, data) {
    const filePath = path.join(dataDir, `${fileName}.json`);
    try {
        await ensureDataDirectory(); // Ensure directory exists before writing
        await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
        console.error(`Error writing to ${fileName}.json:`, error);
        throw error;
    }
}

// Generate a simple unique ID (for new records)
function generateUniqueId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

module.exports = {
    readData,
    writeData,
    generateUniqueId,
};