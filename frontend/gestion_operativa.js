const API_BASE_URL = `${window.location.protocol}//${window.location.hostname}/api/operativa`;
let listaCatalogoGlobal = [];
let duracionActividadSeleccionadaDias = 1;
let actividadesGlobalesProyectoActual = [];
let listaRecibosGlobal = [];

document.addEventListener("DOMContentLoaded", () => {
    verificarToken();
    cargarListaProyectos();
    cargarCatalogoActividades();
    cargarRecursosDisponibles();
    cargarCatalogosRecibosObra();

    if(document.getElementById("a_inicio")) document.getElementById("a_inicio").addEventListener("change", calcularFechaFinAutomatica);
    if(document.getElementById("r_fecha")) document.getElementById("r_fecha").valueAsDate = new Date();
});

function verificarToken() {
    const token = localStorage.getItem("token");
    if (!token) window.location.href = "login.html";
}

function cerrarSesion() {
    localStorage.removeItem("token");
    window.location.href = "login.html";
}

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("token")}`
    };
}

function formatearFechaISO(fechaObj) {
    if (!fechaObj) return "";
    const d = new Date(fechaObj);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

// ==========================================
// CONCILIACIÓN, EDICIÓN Y ELIMINACIÓN DE RECIBOS
// ==========================================
async function cargarTablaRecibosObra() {
    const tbody = document.getElementById("tablaRecibosBody");
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted">Cargando recibos registrados...</td></tr>';

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra`, { headers: getHeaders() });
        if (!res.ok) throw new Error("Error al obtener recibos");
        listaRecibosGlobal = await res.json();

        poblarFiltrosRecibos(listaRecibosGlobal);
        renderizarTablaRecibos(listaRecibosGlobal);

    } catch (err) {
        console.error("Error:", err);
        tbody.innerHTML = '<tr><td colspan="10" class="text-center text-danger">Error al cargar recibos.</td></tr>';
    }
}

function poblarFiltrosRecibos(recibos) {
    const fProj = document.getElementById("filtro_proyecto");
    const fOp = document.getElementById("filtro_operador");
    const fEq = document.getElementById("filtro_equipo");

    if (!fProj || !fOp || !fEq) return;

    const proyectos = [...new Set(recibos.map(r => r.proyecto_nombre || r.cliente_contratante).filter(Boolean))];
    const operadores = [...new Set(recibos.map(r => r.operador_nombre).filter(Boolean))];
    const equipos = [...new Set(recibos.map(r => r.equipo_nombre).filter(Boolean))];

    fProj.innerHTML = '<option value="">-- Todas las Obras / Proyectos --</option>';
    proyectos.forEach(p => fProj.innerHTML += `<option value="${p}">${p}</option>`);

    fOp.innerHTML = '<option value="">-- Todos los Conductores --</option>';
    operadores.forEach(o => fOp.innerHTML += `<option value="${o}">${o}</option>`);

    fEq.innerHTML = '<option value="">-- Todos los Equipos --</option>';
    equipos.forEach(e => fEq.innerHTML += `<option value="${e}">${e}</option>`);
}

function filtrarTablaRecibos() {
    const numRecibo = document.getElementById("filtro_numero_recibo").value.toLowerCase().trim();
    const numPlanilla = document.getElementById("filtro_planilla").value.toLowerCase().trim();
    const proj = document.getElementById("filtro_proyecto").value;
    const op = document.getElementById("filtro_operador").value;
    const eq = document.getElementById("filtro_equipo").value;

    const filtrados = listaRecibosGlobal.filter(r => {
        const matchRecibo = !numRecibo || (r.numero_recibo && r.numero_recibo.toLowerCase().includes(numRecibo));
        const matchPlanilla = !numPlanilla || (r.numero_planilla && r.numero_planilla.toLowerCase().includes(numPlanilla));
        const matchProj = !proj || (r.proyecto_nombre === proj || r.cliente_contratante === proj);
        const matchOp = !op || r.operador_nombre === op;
        const matchEq = !eq || r.equipo_nombre === eq;

        return matchRecibo && matchPlanilla && matchProj && matchOp && matchEq;
    });

    renderizarTablaRecibos(filtrados);
}

function renderizarTablaRecibos(recibos) {
    const tbody = document.getElementById("tablaRecibosBody");
    tbody.innerHTML = "";

    if (recibos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted">No se encontraron recibos con los filtros aplicados.</td></tr>';
        return;
    }

    recibos.forEach(r => {
        let badgeEstado = r.estado === "APROBADO" 
            ? '<span class="badge bg-success"><i class="bi bi-check-all"></i> CONCILIADO</span>' 
            : '<span class="badge bg-warning text-dark"><i class="bi bi-clock-history"></i> PENDIENTE</span>';

        let btnConciliar = r.estado === "PENDIENTE" 
            ? `<button class="btn btn-sm btn-success fw-bold p-1 px-2" title="Conciliar con Planilla" onclick="abrirModalAprobarPlanilla(${r.id}, '${r.numero_recibo}')"><i class="bi bi-check-circle"></i></button>`
            : '<span class="text-success fw-bold small me-1"><i class="bi bi-patch-check-fill"></i></span>';

        tbody.innerHTML += `
            <tr>
                <td class="fw-bold">N° ${r.numero_recibo}</td>
                <td>${r.numero_planilla ? '<code>' + r.numero_planilla + '</code>' : '<span class="text-muted">-</span>'}</td>
                <td>${r.fecha}</td>
                <td><b>${r.equipo_nombre || 'N/A'}</b> ${r.equipo_placa ? '(' + r.equipo_placa + ')' : ''}</td>
                <td>${r.operador_nombre || 'N/A'}</td>
                <td>${r.proyecto_codigo ? '<b>' + r.proyecto_codigo + '</b>' : r.cliente_contratante || 'Lugar: ' + r.lugar_obra}</td>
                <td>${r.material || r.tipo_actividad || '-'}</td>
                <td class="fw-bold text-primary">${r.cantidad_m3 > 0 ? r.cantidad_m3 + ' m³' : (r.horas_trabajadas > 0 ? r.horas_trabajadas + ' hrs' : '-')}</td>
                <td>${badgeEstado}</td>
                <td>
                    <div class="d-flex align-items-center gap-1">
                        ${btnConciliar}
                        <button class="btn btn-sm btn-outline-primary p-1 px-2" title="Editar Recibo" onclick="abrirModalEditarRecibo(${r.id})"><i class="bi bi-pencil-square"></i></button>
                        <button class="btn btn-sm btn-outline-danger p-1 px-2" title="Eliminar Recibo" onclick="eliminarReciboObra(${r.id}, '${r.numero_recibo}')"><i class="bi bi-trash"></i></button>
                    </div>
                </td>
            </tr>`;
    });
}

function abrirModalEditarRecibo(id) {
    const r = listaRecibosGlobal.find(item => item.id === id);
    if (!r) return;

    document.getElementById("edit_recibo_id").value = r.id;
    document.getElementById("edit_r_numero").value = r.numero_recibo || '';
    document.getElementById("edit_r_planilla").value = r.numero_planilla || '';
    
    // --- INICIO REPARACIÓN FECHA ---
    const fInput = document.getElementById("edit_r_fecha");
    if (fInput) {
        if (r.fecha) {
            // Recortamos la fecha de PostgreSQL para que al HTML5 le guste (YYYY-MM-DD)
            fInput.value = typeof r.fecha === "string" ? r.fecha.split("T")[0] : new Date(r.fecha).toISOString().split("T")[0];
        } else {
            fInput.value = "";
        }
        // Lo bloqueamos por trazabilidad y quitamos la alerta molesta
        fInput.removeAttribute("required");
        fInput.readOnly = true;
        fInput.style.backgroundColor = "#e9ecef";
        fInput.style.pointerEvents = "none";
    }
    // --- FIN REPARACIÓN FECHA ---

    document.getElementById("edit_r_cantidad").value = r.cantidad_m3 || r.horas_trabajadas || 0;

    document.getElementById("edit_r_equipo_select").innerHTML = document.getElementById("r_equipo_select").innerHTML;
    document.getElementById("edit_r_operador_select").innerHTML = document.getElementById("r_operador_select").innerHTML;
    document.getElementById("edit_r_proyecto_select").innerHTML = document.getElementById("r_proyecto_select").innerHTML;
    document.getElementById("edit_r_proveedor_select").innerHTML = document.getElementById("r_proveedor_select").innerHTML;
    document.getElementById("edit_r_material_select").innerHTML = document.getElementById("r_material_select").innerHTML;
    document.getElementById("edit_r_actividad_select").innerHTML = document.getElementById("r_actividad_select").innerHTML;
    setTimeout(() => {
        const modal = document.getElementById("modalEditarRecibo");
        if (modal && r.fecha) {
            const dateInput = Array.from(modal.querySelectorAll("input")).find(el => el.type === "date" || el.id.toLowerCase().includes("fecha"));
            if (dateInput) {
                dateInput.value = typeof r.fecha === "string" ? r.fecha.split("T")[0] : new Date(r.fecha).toISOString().split("T")[0];
            }
        }
    }, 300);
    
    setTimeout(() => {
        const valAct = r.actividad_resuelta || r.tipo_actividad || r.actividad || r.nombre_actividad || r.id_actividad;
        const selAct = document.getElementById("edit_r_actividad_select");
        if (valAct && selAct) {
            selAct.value = valAct;
            if (!selAct.value) {
                for (let opt of selAct.options) {
                    if (opt.text.toLowerCase().includes(String(valAct).toLowerCase()) || opt.value == valAct) {
                        selAct.value = opt.value;
                        break;
                    }
                }
            }
        }
    }, 50);

    if (r.equipo_id) document.getElementById("edit_r_equipo_select").value = r.equipo_id;
    if (r.operador_id) document.getElementById("edit_r_operador_select").value = r.operador_id;
    if (r.proyecto_id) document.getElementById("edit_r_proyecto_select").value = r.proyecto_id;
    if (r.cliente_contratante) document.getElementById("edit_r_proveedor_select").value = r.cliente_contratante;
    if (r.material) document.getElementById("edit_r_material_select").value = r.material;
    

    
    // --- INICIO FECHA ---
    setTimeout(() => {
        const modales = document.querySelectorAll('.modal');
        modales.forEach(modal => {
            const inputsFecha = modal.querySelectorAll('input[type="date"], input[name="fecha"]');
            inputsFecha.forEach(input => {
                // Quitamos el bloqueo del navegador de inmediato
                input.removeAttribute('required');
                // Lo bloqueamos visualmente para trazabilidad
                input.readOnly = true;
                input.style.backgroundColor = '#e9ecef';
                input.style.pointerEvents = 'none';
                
                // Asignamos la fecha exacta del registro
                if (r && r.fecha) {
                    try {
                        const dateStr = typeof r.fecha === 'string' ? r.fecha : new Date(r.fecha).toISOString();
                        input.value = dateStr.substring(0, 10);
                    } catch(e) {
                        console.error('Error formateando fecha:', e);
                    }
                }
            });
        });
    }, 100);
    // --- FIN FECHA ---
    // Bloque robusto para asegurar la selección de la actividad sin importar el nombre de la propiedad
    const actVal = r.actividad_resuelta || r.tipo_actividad || r.actividad || r.nombre_actividad || r.tipo || r.nombre;
    const selAct = document.getElementById("edit_r_actividad_select");
    if (selAct) {
        if (actVal) {
            selAct.value = actVal;
        }
        // Si aún no se selecciona por valor exacto, buscamos por coincidencia de texto
        if (!selAct.value && selAct.options.length > 0) {
            for (let opt of selAct.options) {
                if (actVal && (opt.text.trim().toLowerCase() === String(actVal).trim().toLowerCase() || opt.value == actVal)) {
                    selAct.value = opt.value;
                    break;
                }
            }
        }
        // Si sigue sin seleccionarse, por defecto seleccionamos la primera opción disponible para que nunca quede vacía
        if (!selAct.value && selAct.options.length > 1) {
            selAct.selectedIndex = 1;
        }
    }

    
    // 1. Buscamos el campo de fecha dentro de la ventana de edición
    const modalEdicion = document.getElementById("modalEditarRecibo");
    if (modalEdicion) {
        // Buscamos cualquier input de fecha dentro del modal (sea type="date" o id con "fecha")
        const inputFecha = Array.from(modalEdicion.querySelectorAll("input")).find(el => el.type === "date" || el.id.toLowerCase().includes("fecha"));
        if (inputFecha) {
            // 2. Cargamos la fecha exacta del recibo
            if (r.fecha) {
                let f = r.fecha;
                inputFecha.value = typeof f === "string" ? f.split("T")[0] : new Date(f).toISOString().split("T")[0];
            }
            
            // 3. Lo inhabilitamos y le quitamos la regla de obligatorio (required)
            inputFecha.removeAttribute("required");
            inputFecha.setAttribute("readonly", true);
            
            // 4. Lo ponemos gris para que visualmente se note que no se puede editar
            inputFecha.style.backgroundColor = "#e9ecef";
            inputFecha.style.pointerEvents = "none";
        }
    }
    
    // 5. Finalmente abrimos el modal
    new bootstrap.Modal(document.getElementById("modalEditarRecibo")).show();

}

async function guardarEdicionRecibo(e) {
    e.preventDefault();
    const id = document.getElementById("edit_recibo_id").value;
    const numPlanillaVal = document.getElementById("edit_r_planilla").value.trim();

    const data = {
        numero_recibo: document.getElementById("edit_r_numero").value,
        numero_planilla: numPlanillaVal,
        fecha: document.getElementById("edit_r_fecha").value,
        cantidad_m3: parseFloat(document.getElementById("edit_r_cantidad").value) || 0,
        equipo_id: document.getElementById("edit_r_equipo_select").value || null,
        operador_id: document.getElementById("edit_r_operador_select").value || null,
        proyecto_id: document.getElementById("edit_r_proyecto_select").value || null,
        cliente_contratante: document.getElementById("edit_r_proveedor_select").value || '',
        material: document.getElementById("edit_r_material_select").value || '',
        tipo_actividad: document.getElementById("edit_r_actividad_select").value || '',
        // Si se digita un número de planilla al editar, actualizamos automáticamente el estado a APROBADO
        estado: numPlanillaVal ? 'APROBADO' : 'PENDIENTE'
    };

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra/${id}`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });

        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalEditarRecibo")).hide();
            cargarTablaRecibosObra();
        } else {
            alert("Error al actualizar los datos del recibo");
        }
    } catch (err) {
        console.error("Error al editar recibo:", err);
    }
}

async function eliminarReciboObra(id, numeroRecibo) {
    if (!confirm(`¿Está seguro de eliminar permanentemente el recibo N° "${numeroRecibo}"?`)) return;

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra/${id}`, {
            method: "DELETE",
            headers: getHeaders()
        });

        if (res.ok) {
            cargarTablaRecibosObra();
        } else {
            alert("Error al eliminar el recibo");
        }
    } catch (err) {
        console.error("Error al eliminar recibo:", err);
    }
}

function abrirModalAprobarPlanilla(id, numRecibo) {
    document.getElementById("aprobar_recibo_id").value = id;
    document.getElementById("aprobar_numero_planilla").value = "";
    document.getElementById("aprobar_obs").value = "";

    new bootstrap.Modal(document.getElementById("modalAprobarPlanilla")).show();
}

async function confirmarAprobacionPlanilla(e) {
    e.preventDefault();
    const id = document.getElementById("aprobar_recibo_id").value;
    const numero_planilla = document.getElementById("aprobar_numero_planilla").value;
    const observaciones = document.getElementById("aprobar_obs").value;

    if (!numero_planilla || !numero_planilla.trim()) {
        alert("Ingrese el número de la planilla física.");
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra/${id}/aprobar`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify({ numero_planilla: numero_planilla.trim(), observaciones })
        });

        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalAprobarPlanilla")).hide();
            cargarTablaRecibosObra();
        } else {
            alert("Error al conciliar recibo");
        }
    } catch (err) {
        console.error("Error:", err);
    }
}

function exportarExcelRecibos() {
    if (listaRecibosGlobal.length === 0) return alert("No hay datos para exportar");

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "N° Recibo,N° Planilla,Fecha,Equipo/Volqueta,Placa,Conductor/Operador,Obra/Proyecto,Material,Cantidad,Estado\n";

    listaRecibosGlobal.forEach(r => {
        csvContent += [
            `"${r.numero_recibo}"`,
            `"${r.numero_planilla || ''}"`,
            r.fecha,
            `"${r.equipo_nombre || 'N/A'}"`,
            `"${r.equipo_placa || 'N/A'}"`,
            `"${r.operador_nombre || 'N/A'}"`,
            `"${r.proyecto_nombre || r.cliente_contratante || 'N/A'}"`,
            `"${r.material || r.tipo_actividad || '-'}"`,
            r.cantidad_m3 || r.horas_trabajadas || 0,
            r.estado
        ].join(",") + "\n";
    });

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `Informe_Conciliacion_Recibos_Planilla.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ==========================================
// OTROS COMPONENTES
// ==========================================
async function cargarCatalogosRecibosObra() {
    try {
        const res = await fetch(`${API_BASE_URL}/catalogos-recibos`, { headers: getHeaders() });
        if (!res.ok) throw new Error("Error al obtener catálogos");
        const data = await res.json();

        const selectProv = document.getElementById("r_proveedor_select");
        if (selectProv) {
            selectProv.innerHTML = '<option value="">-- Seleccionar --</option>';
            data.proveedores.forEach(p => { selectProv.innerHTML += `<option value="${p.nombre}">${p.nombre}</option>`; });
        }

        const selectMat = document.getElementById("r_material_select");
        if (selectMat) {
            selectMat.innerHTML = '<option value="">-- Seleccionar --</option>';
            data.materiales.forEach(m => { selectMat.innerHTML += `<option value="${m.nombre}">${m.nombre}</option>`; });
        }

        const selectAct = document.getElementById("r_actividad_select");
        if (selectAct) {
            selectAct.innerHTML = '<option value="">-- Seleccionar --</option>';
            data.actividades.forEach(a => { selectAct.innerHTML += `<option value="${a.nombre}">${a.nombre}</option>`; });
        }
    } catch (err) {
        console.error("Error cargando catálogos:", err);
    }
}

async function agregarNuevoOpcionCatalogo(tipo) {
    let titulo = tipo === "proveedor" ? "Nuevo Proveedor / Cantera" : (tipo === "material" ? "Nuevo Material" : "Nueva Actividad");
    let nuevoValor = prompt(`Ingrese el nombre para el ${titulo}:`);
    if (!nuevoValor || !nuevoValor.trim()) return;

    try {
        const res = await fetch(`${API_BASE_URL}/catalogos-recibos`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ tipo, nombre: nuevoValor.trim() })
        });

        if (res.ok) {
            await cargarCatalogosRecibosObra();
        } else alert("Error al guardar en catálogo");
    } catch (err) {
        console.error("Error:", err);
    }
}

async function guardarReciboObra(e) {
    e.preventDefault();
    const ordenComp = document.getElementById("r_orden_compra").value;
    const data = {
        numero_recibo: document.getElementById("r_numero").value,
        fecha: document.getElementById("r_fecha").value,
        equipo_id: document.getElementById("r_equipo_select").value || null,
        operador_id: document.getElementById("r_operador_select").value || null,
        proyecto_id: document.getElementById("r_proyecto_select").value || null,
        tipo_actividad: document.getElementById("r_actividad_select").value,
        material: document.getElementById("r_material_select").value,
        cantidad_m3: parseFloat(document.getElementById("r_cantidad").value) || 0,
        horas_trabajadas: parseFloat(document.getElementById("r_cantidad").value) || 0,
        cliente_contratante: document.getElementById("r_proveedor_select").value,
        observaciones: ordenComp ? `OC:${ordenComp}` : ''
    };

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });

        if (res.ok) {
            document.getElementById("formReciboObra").reset();
            if(document.getElementById("r_fecha")) document.getElementById("r_fecha").valueAsDate = new Date();
            cargarTablaRecibosObra();
        } else alert("Error al registrar recibo");
    } catch (err) {
        console.error("Error:", err);
    }
}

async function cargarTablaDisponibilidadEquipos() {
    const tbody = document.getElementById("tablaDisponibilidadBody");
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Cargando disponibilidad...</td></tr>';

    try {
        const res = await fetch(`${API_BASE_URL}/recursos/disponibilidad-equipos`, { headers: getHeaders() });
        if (!res.ok) throw new Error("Error al obtener datos");
        const lista = await res.json();

        tbody.innerHTML = "";
        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No hay equipos registrados.</td></tr>';
            return;
        }

        lista.forEach(item => {
            let badgeEstado = '<span class="badge bg-success">DISPONIBLE</span>';
            if (item.estado_disponibilidad === "OCUPADO") badgeEstado = '<span class="badge bg-danger">OCUPADO</span>';
            else if (item.estado_disponibilidad === "RESERVADO") badgeEstado = '<span class="badge bg-warning text-dark">RESERVADO</span>';

            let valAct = parseFloat(item.horometro_actual) || 0;
            let proxMant = parseFloat(item.proximo_mantenimiento) || 250;
            let faltante = proxMant - valAct;

            let badgeMantenimiento = '<span class="badge bg-success"><i class="bi bi-check-circle"></i> OK</span>';
            if (faltante <= 0) badgeMantenimiento = '<span class="badge bg-danger"><i class="bi bi-exclamation-triangle"></i> VENCIDO</span>';
            else if (faltante <= 30) badgeMantenimiento = `<span class="badge bg-warning text-dark"><i class="bi bi-tools"></i> Mantenimiento Próximo (${Math.round(faltante)})</span>`;

            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold">${item.modelo}</td>
                    <td><code>${item.placa}</code></td>
                    <td>${badgeEstado}</td>
                    <td>${item.proyecto_nombre ? '<b>' + item.proyecto_codigo + '</b> - ' + item.proyecto_nombre : '<span class="text-muted">N/A</span>'}</td>
                    <td class="fw-bold text-primary">${valAct.toLocaleString('es-CO')}</td>
                    <td>${proxMant.toLocaleString('es-CO')}</td>
                    <td>${badgeMantenimiento}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary fw-bold" onclick="abrirModalHorometro(${item.equipo_id}, '${item.modelo}', ${valAct})">
                            <i class="bi bi-speedometer2"></i> Lectura
                        </button>
                    </td>
                </tr>`;
        });
    } catch (err) {
        console.error("Error:", err);
    }
}

function abrirModalHorometro(id, modelo, horometroActual) {
    document.getElementById("h_equipo_id").value = id;
    document.getElementById("h_equipo_nombre").value = modelo;
    document.getElementById("h_inicial").value = horometroActual;
    document.getElementById("h_final").value = horometroActual;
    new bootstrap.Modal(document.getElementById("modalHorometro")).show();
}

async function guardarHorometro(e) {
    e.preventDefault();
    const data = {
        equipo_id: document.getElementById("h_equipo_id").value,
        horometro_inicial: parseFloat(document.getElementById("h_inicial").value) || 0,
        horometro_final: parseFloat(document.getElementById("h_final").value) || 0,
        observaciones: document.getElementById("h_obs").value
    };

    if (data.horometro_final < data.horometro_inicial) return alert("El nuevo valor no puede ser menor.");

    try {
        const res = await fetch(`${API_BASE_URL}/recursos/registrar-uso`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });

        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalHorometro")).hide();
            document.getElementById("formHorometro").reset();
            cargarTablaDisponibilidadEquipos();
        } else alert("Error al registrar lectura");
    } catch (err) {
        console.error("Error:", err);
    }
}

async function cargarRecursosDisponibles() {
    try {
        const [resEquipos, resEmpleados, resProyectos] = await Promise.all([
            fetch(`${API_BASE_URL}/recursos/equipos`, { headers: getHeaders() }),
            fetch(`${API_BASE_URL}/recursos/empleados`, { headers: getHeaders() }),
            fetch(`${API_BASE_URL}/proyectos`, { headers: getHeaders() })
        ]);

        if (resEquipos.ok) {
            const equipos = await resEquipos.json();
            const selectEquipos = document.getElementById("a_equipo_select");
            if (selectEquipos) {
                selectEquipos.innerHTML = '<option value="">-- Sin equipo asignado --</option>';
                equipos.forEach(eq => { selectEquipos.innerHTML += `<option value="${eq.id}">${eq.nombre}</option>`; });
            }
            const selectEquiposRecibo = document.getElementById("r_equipo_select");
            if (selectEquiposRecibo) {
                selectEquiposRecibo.innerHTML = '<option value="">-- Seleccionar --</option>';
                equipos.forEach(eq => { selectEquiposRecibo.innerHTML += `<option value="${eq.id}">${eq.nombre}</option>`; });
            }
        }

        if (resEmpleados.ok) {
            const empleados = await resEmpleados.json();
            const selectOperadores = document.getElementById("a_operador_select");
            if (selectOperadores) {
                selectOperadores.innerHTML = '<option value="">-- Sin operador asignado --</option>';
                empleados.forEach(emp => { selectOperadores.innerHTML += `<option value="${emp.id}">${emp.nombre}</option>`; });
            }
            const selectOperadoresRecibo = document.getElementById("r_operador_select");
            if (selectOperadoresRecibo) {
                selectOperadoresRecibo.innerHTML = '<option value="">-- Seleccionar --</option>';
                empleados.forEach(emp => { selectOperadoresRecibo.innerHTML += `<option value="${emp.id}">${emp.nombre}</option>`; });
            }
        }

        if (resProyectos.ok) {
            const proyectos = await resProyectos.json();
            const selectProyectosRecibo = document.getElementById("r_proyecto_select");
            if (selectProyectosRecibo) {
                selectProyectosRecibo.innerHTML = '<option value="">-- Seleccionar --</option>';
                proyectos.forEach(p => { selectProyectosRecibo.innerHTML += `<option value="${p.id}">${p.codigo} - ${p.nombre}</option>`; });
            }
        }
    } catch (err) {
        console.error("Error:", err);
    }
}

async function cargarListaProyectos() {
    try {
        const res = await fetch(`${API_BASE_URL}/proyectos`, { headers: getHeaders() });
        if (!res.ok) throw new Error("Error al obtener proyectos");
        const proyectos = await res.json();
        const select = document.getElementById("selectProyecto");
        if (!select) return;
        select.innerHTML = '<option value="">-- Selecciona un Proyecto --</option>';
        proyectos.forEach(p => { select.innerHTML += `<option value="${p.id}">${p.codigo} - ${p.nombre}</option>`; });
    } catch (err) {
        console.error("Error:", err);
    }
}

async function guardarProyecto(e) {
    e.preventDefault();
    const data = {
        codigo: document.getElementById("p_codigo").value,
        nombre: document.getElementById("p_nombre").value,
        solicitado_por: document.getElementById("p_solicitado").value,
        fecha_inicio: document.getElementById("p_inicio").value,
        fecha_fin_estimada: document.getElementById("p_fin").value
    };

    try {
        const res = await fetch(`${API_BASE_URL}/proyectos`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalProyecto")).hide();
            document.getElementById("formProyecto").reset();
            cargarListaProyectos();
        } else alert("Error al guardar proyecto");
    } catch (err) {
        console.error("Error:", err);
    }
}

async function cargarGanttProyecto() {
    const proyectoId = document.getElementById("selectProyecto").value;
    const btnActividad = document.getElementById("btnNuevaActividad");
    const container = document.getElementById("gantt");
    const seccionKPIs = document.getElementById("seccionKPIs");

    if (!proyectoId) {
        if(btnActividad) btnActividad.disabled = true;
        if(seccionKPIs) seccionKPIs.style.display = "none";
        container.innerHTML = '<p class="text-muted text-center my-4">Seleccione un proyecto para visualizar su cronograma de actividades e imprevistos.</p>';
        return;
    }

    if(btnActividad) btnActividad.disabled = false;

    try {
        const res = await fetch(`${API_BASE_URL}/proyectos/${proyectoId}/gantt`, { headers: getHeaders() });
        if (!res.ok) throw new Error("Error al obtener Gantt");
        const actividades = await res.json();

        container.innerHTML = "";
        if (actividades.length === 0) {
            if(seccionKPIs) seccionKPIs.style.display = "none";
            container.innerHTML = '<p class="text-warning text-center my-4">Este proyecto aún no tiene actividades.</p>';
            return;
        }

        actividadesGlobalesProyectoActual = actividades;
        calcularMetricasProyecto(actividades);
        if(seccionKPIs) seccionKPIs.style.display = "flex";

        const tasks = actividades.map(a => {
            let labelRecurso = "";
            if (a.equipo_nombre) labelRecurso += ` 🚜 ${a.equipo_nombre}`;
            if (a.operador_nombre) labelRecurso += ` 👤 ${a.operador_nombre}`;

            return {
                id: String(a.id),
                name: `${a.es_adicional ? '[MLO]' : '[MCO]'} ${a.nombre_actividad}${labelRecurso}`,
                start: a.fecha_inicio,
                end: a.fecha_fin,
                progress: a.progreso || 0
            };
        });

        new Gantt("#gantt", tasks, {
            view_mode: "Day",
            language: "es",
            on_click: function (task) { abrirModalProgreso(task); },
            on_date_change: async function(task, start, end) {
                const fInicio = formatearFechaISO(start);
                const fFin = formatearFechaISO(end);

                try {
                    const resp = await fetch(`${API_BASE_URL}/actividades/${task.id}/fechas`, {
                        method: "PUT",
                        headers: getHeaders(),
                        body: JSON.stringify({ fecha_inicio: fInicio, fecha_fin: fFin })
                    });
                    if (resp.ok) cargarGanttProyecto();
                } catch (err) {
                    console.error("Error al mover actividad:", err);
                }
            }
        });

    } catch (err) {
        console.error("Error:", err);
    }
}

function abrirModalProgreso(task) {
    document.getElementById("progreso_actividad_id").value = task.id;
    document.getElementById("progreso_actividad_nombre").innerText = task.name;
    document.getElementById("progreso_range").value = task.progress;
    document.getElementById("progreso_val").value = task.progress;

    const modalEl = document.getElementById("modalProgreso");
    const modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
    modal.show();
}

async function guardarProgreso(e) {
    e.preventDefault();
    const id = document.getElementById("progreso_actividad_id").value;
    const progreso = parseInt(document.getElementById("progreso_val").value) || 0;

    try {
        const res = await fetch(`${API_BASE_URL}/actividades/${id}/progreso`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify({ progreso })
        });

        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalProgreso")).hide();
            cargarGanttProyecto();
        } else alert("Error al actualizar progreso");
    } catch (err) {
        console.error("Error:", err);
    }
}

async function borrarActividadSeleccionada() {
    const id = document.getElementById("progreso_actividad_id").value;
    const nombre = document.getElementById("progreso_actividad_nombre").innerText;

    if (!confirm(`¿Desea borrar la actividad:\n"${nombre}"?`)) return;

    try {
        const res = await fetch(`${API_BASE_URL}/actividades/${id}`, {
            method: "DELETE",
            headers: getHeaders()
        });

        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalProgreso")).hide();
            cargarGanttProyecto();
        } else alert("Error al borrar actividad");
    } catch (err) {
        console.error("Error:", err);
    }
}

function calcularMetricasProyecto(actividades) {
    let costoTotal = 0, costoMLO = 0, sumaProgreso = 0;
    actividades.forEach(a => {
        const costo = parseFloat(a.costo_estimado) || 0;
        costoTotal += costo;
        if (a.es_adicional) costoMLO += costo;
        sumaProgreso += parseFloat(a.progreso) || 0;
    });

    const avancePromedio = actividades.length > 0 ? Math.round(sumaProgreso / actividades.length) : 0;
    if(document.getElementById("kpiCostoTotal")) document.getElementById("kpiCostoTotal").innerText = `$${costoTotal.toLocaleString('es-CO')}`;
    if(document.getElementById("kpiCostoMLO")) document.getElementById("kpiCostoMLO").innerText = `$${costoMLO.toLocaleString('es-CO')}`;
    if(document.getElementById("kpiAvance")) document.getElementById("kpiAvance").innerText = `${avancePromedio}%`;
    if(document.getElementById("kpiTotalActividades")) document.getElementById("kpiTotalActividades").innerText = actividades.length;
}

async function guardarActividad(e) {
    e.preventDefault();
    const proyectoId = document.getElementById("selectProyecto").value;
    if (!proyectoId) return alert("Debe seleccionar un proyecto");

    const data = {
        proyecto_id: proyectoId,
        nombre_actividad: document.getElementById("a_nombre").value,
        fecha_inicio: document.getElementById("a_inicio").value,
        fecha_fin: document.getElementById("a_fin").value,
        costo_estimado: parseFloat(document.getElementById("a_costo").value) || 0,
        es_adicional: document.getElementById("a_es_adicional").value === "true",
        equipo_id: document.getElementById("a_equipo_select").value || null,
        operador_id: document.getElementById("a_operador_select").value || null
    };

    try {
        const res = await fetch(`${API_BASE_URL}/actividades`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        if (res.ok) {
            bootstrap.Modal.getInstance(document.getElementById("modalActividad")).hide();
            document.getElementById("formActividad").reset();
            cargarGanttProyecto();
        } else alert("Error al registrar actividad");
    } catch (err) {
        console.error("Error:", err);
    }
}

async function cargarCatalogoActividades() {
    try {
        const res = await fetch(`${API_BASE_URL}/catalogo-actividades`, { headers: getHeaders() });
        if (!res.ok) throw new Error("Error al obtener catálogo");
        listaCatalogoGlobal = await res.json();

        const tbody = document.getElementById("tablaCatalogo");
        if (tbody) {
            tbody.innerHTML = "";
            if (listaCatalogoGlobal.length === 0) tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay catálogo.</td></tr>';
            else {
                listaCatalogoGlobal.forEach(c => {
                    tbody.innerHTML += `
                        <tr>
                            <td><strong>${c.codigo}</strong></td>
                            <td>${c.nombre}</td>
                            <td><span class="badge bg-info text-dark">${c.unidad_medida}</span></td>
                            <td>${c.duracion_estimada} hrs/días</td>
                            <td>$${parseFloat(c.costo_estimado_unitario).toLocaleString('es-CO')}</td>
                        </tr>`;
                });
            }
        }

        const selectCatalogo = document.getElementById("a_catalogo_select");
        if (selectCatalogo) {
            selectCatalogo.innerHTML = '<option value="">-- Seleccionar Actividad Tipo --</option>';
            listaCatalogoGlobal.forEach(c => { selectCatalogo.innerHTML += `<option value="${c.id}">${c.codigo} - ${c.nombre} (${c.unidad_medida})</option>`; });
        }
    } catch (err) {
        console.error("Error:", err);
    }
}

async function guardarActividadCatalogo(e) {
    e.preventDefault();
    const data = {
        codigo: document.getElementById("c_codigo").value,
        nombre: document.getElementById("c_nombre").value,
        unidad_medida: document.getElementById("c_unidad").value,
        duracion_estimada: document.getElementById("c_duracion").value,
        costo_estimado_unitario: document.getElementById("c_costo").value
    };

    try {
        const res = await fetch(`${API_BASE_URL}/catalogo-actividades`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        if (res.ok) {
            document.getElementById("formCatalogo").reset();
            cargarCatalogoActividades();
        } else alert("Error al guardar en catálogo");
    } catch (err) {
        console.error("Error:", err);
    }
}

function autocompletarDesdeCatalogo() {
    const catalogoId = document.getElementById("a_catalogo_select").value;
    if (!catalogoId) return;

    const item = listaCatalogoGlobal.find(c => String(c.id) === String(catalogoId));
    if (item) {
        document.getElementById("a_nombre").value = item.nombre;
        document.getElementById("a_costo").value = item.costo_estimado_unitario;

        let duracionNum = parseFloat(item.duracion_estimada) || 1;
        duracionActividadSeleccionadaDias = item.unidad_medida === "Horas" ? Math.max(1, Math.ceil(duracionNum / 8)) : Math.max(1, Math.round(duracionNum));
        calcularFechaFinAutomatica();
    }
}

function calcularFechaFinAutomatica() {
    const fechaInicioVal = document.getElementById("a_inicio").value;
    if (!fechaInicioVal) return;

    const fechaInicio = new Date(fechaInicioVal);
    fechaInicio.setDate(fechaInicio.getDate() + (duracionActividadSeleccionadaDias - 1));

    const yyyy = fechaInicio.getFullYear();
    const mm = String(fechaInicio.getMonth() + 1).padStart(2, "0");
    const dd = String(fechaInicio.getDate() + 1).padStart(2, "0");
    document.getElementById("a_fin").value = `${yyyy}-${mm}-${dd}`;
}

async function exportarPDFProyecto() {
    const select = document.getElementById("selectProyecto");
    const nombreProyecto = select.options[select.selectedIndex].text;
    if (!select.value) return alert("Seleccione un proyecto primero");

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');

    doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text("ARECONSA S.A.S.", 14, 15);
    doc.setFontSize(12); doc.setFont("helvetica", "normal"); doc.text("Ficha de Control Operativo del Proyecto (MCO & MLO)", 14, 22);
    doc.setFont("helvetica", "bold"); doc.text(`Proyecto: ${nombreProyecto}`, 14, 29);

    let y = 40;
    doc.setFontSize(9); doc.setFillColor(230, 230, 230); doc.rect(14, y - 5, 182, 7, 'F');
    doc.text("Actividad / Recurso", 16, y); doc.text("Tipo", 100, y); doc.text("Inicio", 120, y); doc.text("Fin", 145, y); doc.text("Avance", 170, y);

    y += 8; doc.setFont("helvetica", "normal");
    actividadesGlobalesProyectoActual.forEach(a => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text((a.nombre_actividad).substring(0, 45), 16, y);
        doc.text(a.es_adicional ? "MLO" : "MCO", 100, y);
        doc.text(a.fecha_inicio, 120, y);
        doc.text(a.fecha_fin, 145, y);
        doc.text(`${a.progreso || 0}%`, 170, y);
        y += 7;
    });

    doc.save(`Reporte_${nombreProyecto.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

function exportarExcelProyecto() {
    const select = document.getElementById("selectProyecto");
    const nombreProyecto = select.options[select.selectedIndex].text;
    if (!select.value || actividadesGlobalesProyectoActual.length === 0) return alert("No hay actividades");

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "ID,Actividad,Tipo,Fecha Inicio,Fecha Fin,Costo,Avance %\n";

    actividadesGlobalesProyectoActual.forEach(a => {
        csvContent += [
            a.id, `"${a.nombre_actividad}"`, a.es_adicional ? "MLO" : "MCO", a.fecha_inicio, a.fecha_fin, a.costo_estimado || 0, a.progreso || 0
        ].join(",") + "\n";
    });

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `Proyecto_${nombreProyecto.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
