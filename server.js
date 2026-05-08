const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.static('public')); // Serve the frontend

// Configure Multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'obj-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Read the database
const readData = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error("Error leyendo data.json:", error);
        return null; // Fallback handled by the frontend or 500 error
    }
};

// Write to database
const writeData = (data) => {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error("Error escribiendo en data.json:", error);
        return false;
    }
};

// Obtener el estado del árbol de conocimientos (Read)
app.get('/api/tree', (req, res) => {
    const data = readData();
    if (data) {
        res.json(data);
    } else {
        res.status(500).json({ error: "No se pudo leer el árbol base." });
    }
});

// Función de ayuda para recorrer y modificar el árbol in-memory
function insertNodeAtPath(tree, pathArr, newObjectStr, newQuestionStr, answerIsYes, imagePath) {
    let current = tree;
    
    // Recorrer hasta el nodo justo antes de reemplazarlo
    for (let i = 0; i < pathArr.length; i++) {
        let direction = pathArr[i];
        
        if (i === pathArr.length - 1) {
            // Llegamos; "current" contiene el objeto viejo en la rama dictada por "direction"
            const oldLeaf = current[direction]; 
            
            const newNode = {
                type: 'nodo',
                pregunta: newQuestionStr,
                si: null,
                no: null
            };
            
            const newLeaf = {
                type: 'hoja',
                objeto: newObjectStr,
                imagen: imagePath
            };

            // La respuesta asigna las ramas del nuevo nodo
            if (answerIsYes === 'si' || answerIsYes === 'true' || answerIsYes === true) {
                newNode.si = newLeaf;
                newNode.no = oldLeaf;
            } else {
                newNode.si = oldLeaf;
                newNode.no = newLeaf;
            }

            // Sustituimos la hoja anterior con el nuevo nodo (el cual las contiene a ambas)
            current[direction] = newNode;
            return true;
        }
        
        current = current[direction];
    }
    
    // Manejar caso límite: reemplazar raíz (si no hubiere preguntas anteriores)
    if (pathArr.length === 0) {
        // En nuestro diseño la raíz siempre es un nodo, así que este flujo es extra.
        return false; 
    }

    return false;
}

// Endpoint para aprender un nuevo objeto
app.post('/api/learn', upload.single('imagen'), (req, res) => {
    try {
        const { path: pathStr, newObject, newQuestion, answerIsYes } = req.body;
        // La URL de carga (vía pública para src del img html)
        const imagePath = req.file ? '/uploads/' + req.file.filename : '';

        // El frontend pasará un array en formato string, ej. '["no", "si", "si"]'
        let pathArr = [];
        if (pathStr) {
            try {
                pathArr = JSON.parse(pathStr);
            } catch(e) {
                return res.status(400).json({ error: "Formato de ruta inválido." });
            }
        }

        const tree = readData();
        if (!tree) return res.status(500).json({ error: "Fallo interno en base de datos" });

        const success = insertNodeAtPath(tree, pathArr, newObject, newQuestion, answerIsYes, imagePath);

        if (success) {
            writeData(tree);
            res.json({ message: "¡Conocimiento actualizado exitosamente!" });
        } else {
            res.status(400).json({ error: "Fallo al insertar nodo. Verifique la ruta." });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error en el servidor en el proceso de aprendizaje." });
    }
});

app.listen(PORT, () => {
    console.log(`Atete Smash Backend ejecutándose en http://localhost:${PORT}`);
});
