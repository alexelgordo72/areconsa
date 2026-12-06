const API_URL = `/api/operativa`;
const token = localStorage.getItem('token');

// Verificar autenticación
if (!token) {
    alert('Sesión no válida o expirada. Por favor inicie sesión.');
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', () => {
    cargarListaProyectos();
});

// 1. Cargar lista de proyectos en el selector principal
async function cargarListaProyectos() {
    try {
        const res = await fetch(`${API_URL}/proyectos`, {
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (res.status === 401 || res.status === 403) {
            alert('Tu sesión ha expirado. Por favor, vuelve a iniciar sesión.');
            window.location.href = 'login.html';
            return;
        }

        const data = await res.json();

        if (!res.ok || !Array.isArray(data)) {
            console.error('Error devuelto por la API:', data);
            return;
        }

        const select = document.getElementById('selectProyecto');
        select.innerHTML = '<option value="">-- Selecciona un Proyecto --</option>';
        
        data.forEach(p => {
            select.innerHTML += `<option value="${p.id}">${p.codigo} - ${p.nombre} (${p.dias_transcurridos || 0} días ejec.)</option>`;
        });
    } catch (err) {
        console.error('Error al cargar proyectos:', err);
    }
}

// 2. Renderizar el Diagrama de Gantt
let ganttInstance = null;
async function cargarGanttProyecto(proyectoId) {
    if (!proyectoId) {
        document.getElementById('gantt').innerHTML = '';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/proyectos/${proyectoId}/gantt`, {
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!res.ok) {
            console.error('Error al obtener datos del Gantt');
            return;
        }

        const actividades = await res.json();

        if (!Array.isArray(actividades) || actividades.length === 0) {
            document.getElementById('gantt').innerHTML = '<p style="padding: 15px; color: #666;">No hay actividades programadas para este proyecto.</p>';
            return;
        }

        // Formatear datos para la librería Frappe Gantt
        const tasks = actividades.map(act => ({
            id: String(act.id),
            name: (act.es_adicional ? '[MLO] ' : '[MCO] ') + act.nombre_actividad,
            start: act.fecha_inicio.split('T')[0],
            end: act.fecha_fin.split('T')[0],
            progress: act.progreso || 0,
            custom_class: act.es_adicional ? 'bar-adicional' : 'bar-programado'
        }));

        document.getElementById('gantt').innerHTML = '';
        ganttInstance = new Gantt("#gantt", tasks, {
            view_mode: 'Day',
            language: 'es'
        });

    } catch (err) {
        console.error('Error al cargar Gantt:', err);
    }
}

// 3. Control de Modales
function mostrarModalNuevoProyecto() {
    document.getElementById('modalProyecto').style.display = 'flex';
}

function mostrarModalNuevoAdicional() {
    const proyectoId = document.getElementById('selectProyecto').value;
    if (!proyectoId) {
        alert('Por favor selecciona un proyecto primero.');
        return;
    }
    document.getElementById('a_es_adicional').value = 'true';
    document.getElementById('modalActividadTitulo').innerText = 'Registrar Adicional / Imprevisto (MLO)';
    document.getElementById('modalActividad').style.display = 'flex';
}

function cerrarModales() {
    document.getElementById('modalProyecto').style.display = 'none';
    document.getElementById('modalActividad').style.display = 'none';
    document.getElementById('formProyecto').reset();
    document.getElementById('formActividad').reset();
}

// 4. Petición POST: Guardar Proyecto (MCO)
async function guardarProyecto(e) {
    e.preventDefault();
    const data = {
        codigo: document.getElementById('p_codigo').value,
        nombre: document.getElementById('p_nombre').value,
        solicitado_por: document.getElementById('p_solicitado').value,
        fecha_inicio: document.getElementById('p_f_inicio').value,
        fecha_fin_estimada: document.getElementById('p_f_fin').value
    };

    try {
        const res = await fetch(`${API_URL}/proyectos`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            cerrarModales();
            cargarListaProyectos();
            alert('Proyecto creado con éxito.');
        } else {
            const errData = await res.json();
            alert(`Error al guardar el proyecto: ${errData.error || 'Error indeterminado'}`);
        }
    } catch (err) {
        console.error('Error al guardar proyecto:', err);
    }
}

// 5. Petición POST: Guardar Actividad Programada o Adicional Imprevista
async function guardarActividad(e) {
    e.preventDefault();
    const proyectoId = document.getElementById('selectProyecto').value;
    const data = {
        proyecto_id: parseInt(proyectoId),
        nombre_actividad: document.getElementById('a_nombre').value,
        fecha_inicio: document.getElementById('a_f_inicio').value,
        fecha_fin: document.getElementById('a_f_fin').value,
        costo_estimado: parseFloat(document.getElementById('a_costo').value) || 0,
        es_adicional: document.getElementById('a_es_adicional').value === 'true'
    };

    try {
        const res = await fetch(`${API_URL}/actividades`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            cerrarModales();
            cargarGanttProyecto(proyectoId);
            alert('Actividad registrada correctamente.');
        } else {
            const errData = await res.json();
            alert(`Error al registrar la actividad: ${errData.error || 'Error indeterminado'}`);
        }
    } catch (err) {
        console.error('Error al guardar actividad:', err);
    }
}
