const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let gameRecords = [];

app.post('/api/record', (req, res) => {
  const { score, time } = req.body;
  if (score === undefined || time === undefined) {
    return res.status(400).json({ error: 'Score and time are required' });
  }
  
  const record = {
    score,
    time,
    date: new Date().toISOString()
  };
  
  gameRecords.push(record);
  console.log('Game record saved:', record);
  
  res.status(200).json({ success: true, message: 'Record saved successfully' });
});

app.get('/api/records', (req, res) => {
  res.status(200).json({ records: gameRecords });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Air Traffic Control server is running on http://localhost:${PORT}`);
  console.log(`Open your browser and visit http://localhost:${PORT} to play the game`);
});
