const express = require('express');
const app = express();

app.get('/', (req, res) => {
    res.json({ message: 'To jest mój darmowy backend na Vercel!' });
});

app.get('/api/test', (req, res) => {
    res.json({ 
        status: 'ok', 
        data: ['item1', 'item2', 'item3'],
        czas: new Date().toISOString()
    });
});

module.exports = app;