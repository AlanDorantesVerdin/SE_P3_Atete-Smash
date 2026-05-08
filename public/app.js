let treeData = null;
let currentNode = null;
let pathTraversed = [];
let oldObjectToReplace = "";

const views = {
    start: document.getElementById('view-start'),
    game: document.getElementById('view-game'),
    guess: document.getElementById('view-guess'),
    win: document.getElementById('view-win'),
    learn: document.getElementById('view-learn')
};

function showView(viewId) {
    Object.values(views).forEach(v => {
        v.classList.remove('active');
        setTimeout(() => v.classList.add('hidden'), 300);
    });
    setTimeout(() => {
        Object.values(views).forEach(v => v.style.display = 'none');
        views[viewId].style.display = 'flex';
        // forced reflow
        void views[viewId].offsetWidth;
        views[viewId].classList.remove('hidden');
        views[viewId].classList.add('active');
    }, 300);
}

async function fetchTree() {
    try {
        const res = await fetch('/api/tree');
        if (!res.ok) throw new Error('Falló la red');
        treeData = await res.json();
    } catch (e) {
        console.error("Error al cargar data", e);
        alert("No se pudo conectar al servidor. Asegúrate de tener Node.js encendido.");
    }
}

document.getElementById('btn-start').addEventListener('click', async () => {
    await fetchTree();
    if (!treeData) return;
    
    currentNode = treeData;
    pathTraversed = [];
    renderNode();
    showView('game');
});

function renderNode() {
    if (currentNode.type === 'nodo') {
        document.getElementById('question-text').textContent = currentNode.pregunta;
        showView('game');
    } else {
        // Es una hoja: adivinar
        document.getElementById('guess-text').textContent = currentNode.objeto;
        const imgEl = document.getElementById('guess-image');
        if (currentNode.imagen) {
            imgEl.src = currentNode.imagen;
            imgEl.style.display = 'block';
        } else {
            imgEl.src = '';
            imgEl.style.display = 'none';
        }
        oldObjectToReplace = currentNode.objeto;
        showView('guess');
    }
}

document.getElementById('btn-yes').addEventListener('click', () => {
    pathTraversed.push('si');
    currentNode = currentNode.si;
    renderNode();
});

document.getElementById('btn-no').addEventListener('click', () => {
    pathTraversed.push('no');
    currentNode = currentNode.no;
    renderNode();
});

document.getElementById('btn-guess-yes').addEventListener('click', () => {
    showView('win');
});

document.querySelectorAll('.btn-restart').forEach(btn => {
    btn.addEventListener('click', () => {
        showView('start');
    });
});

document.getElementById('btn-guess-no').addEventListener('click', () => {
    document.getElementById('learn-old-obj').textContent = oldObjectToReplace;
    document.getElementById('learn-form').reset();
    document.getElementById('learn-new-obj').textContent = "tu objeto";
    showView('learn');
});

document.getElementById('input-object').addEventListener('input', (e) => {
    const val = e.target.value.trim();
    document.getElementById('learn-new-obj').textContent = val ? val : "tu objeto";
});

document.getElementById('learn-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const newObject = document.getElementById('input-object').value;
    const newQuestion = document.getElementById('input-question').value;
    const imageFile = document.getElementById('input-image').files[0];
    const answerIsYes = document.querySelector('input[name="answer"]:checked').value;

    const btnSubmit = document.getElementById('btn-submit-learn');
    btnSubmit.textContent = "Enviando...";
    btnSubmit.disabled = true;

    try {
        const formData = new FormData();
        formData.append('path', JSON.stringify(pathTraversed));
        formData.append('newObject', newObject);
        formData.append('newQuestion', newQuestion);
        formData.append('answerIsYes', answerIsYes);
        if (imageFile) {
            formData.append('imagen', imageFile);
        }

        const res = await fetch('/api/learn', {
            method: 'POST',
            body: formData
        });

        if (res.ok) {
            showView('start');
        } else {
            alert("Hubo un error al actualizar el conocimiento.");
        }
    } catch(e) {
        alert("Fallo la conexión con el servidor.");
    } finally {
        btnSubmit.textContent = "Enseñar a la IA";
        btnSubmit.disabled = false;
    }
});

// Init setup
// showView('start') ya está en el html por defecto
