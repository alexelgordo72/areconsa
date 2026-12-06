const express = require('express');
const path = require('path');
const app = express();
const PORT = 8082;

// Servir archivos estáticos
app.use(express.static('/home/areconsa/areconsa-system-dev/frontend'));

app.get('/', (req, res) => {
    res.redirect('/areconsa/login.html');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Frontend DESARROLLO Areconsa corriendo en puerto ${PORT}`);
});
