const fs = require('fs');
const path = require('path');

const dataFilePath = path.join(__dirname, '..', 'data', 'data.json');

function readData() {
  const raw = fs.readFileSync(dataFilePath, 'utf-8');
  return JSON.parse(raw);
}

function writeData(nextData) {
  fs.writeFileSync(dataFilePath, JSON.stringify(nextData, null, 2));
}

module.exports = {
  readData,
  writeData,
};
