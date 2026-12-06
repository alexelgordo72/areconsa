// --- FUNCION INICIALIZADORA DE CATALOGO DE ACTIVIDADES ---
function cargarCatalogoActividades() {
    fetch(`${API_BASE_URL}/catalogo-actividades`, { headers: getHeaders() })
        .then(res => res.json())
        .then(data => {
            const selectAct = document.getElementById("r_actividad_select") || document.getElementById("edit_r_actividad_select");
            if (selectAct && Array.isArray(data)) {
                let html = '<option value="">-- Seleccionar --</option>';
                data.forEach(a => { html += `<option value="${a.nombre}">${a.nombre}</option>`; });
                selectAct.innerHTML = html;
            }
        })
        .catch(err => console.error("Error cargando catálogo de actividades:", err));
}


// --- PARCHE DE RELLENO SEGURO PARA SELECTS ---
function poblarSelectSeguro(idSelect, lista, valorActual, textoKey = 'nombre', idKey = 'id') {
    const el = document.getElementById(idSelect);
    if (!el) return;
    let html = '<option value="">-- Seleccionar --</option>';
    if (Array.isArray(lista)) {
        lista.forEach(item => {
            const valId = item[idKey] !== undefined ? item[idKey] : item.id;
            const valTexto = item[textoKey] !== undefined ? item[textoKey] : (item.placa || item.nombre || 'Sin nombre');
            const selected = (String(valId) === String(valorActual) || String(valTexto) === String(valorActual)) ? 'selected' : '';
            html += `<option value="${valId}" ${selected}>${valTexto}</option>`;
        });
    }
    el.innerHTML = html;
}
// --- FIN PARCHE ---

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
    fetch(`${API_BASE_URL}/recibos-obra`, { headers: getHeaders() })
        .then(res => res.json())
        .then(async recibos => {
            const r = (Array.isArray(recibos) ? recibos : []).find(x => String(x.id) === String(id));
            if (!r) {
                alert("Recibo no encontrado");
                return;
            }

            console.log("📥 [DEBUG FINAL] Objeto r:", r);

            const idInput = document.getElementById("edit_recibo_id");
            if (idInput) idInput.value = r.id || "";

            const rem = document.getElementById("edit_r_remision") || document.getElementById("edit_r_numero");
            if (rem) rem.value = r.numero_recibo !== undefined ? r.numero_recibo : (r.nro_remision || "");
            
            const plan = document.getElementById("edit_r_planilla") || document.getElementById("edit_r_orden");
            if (plan) plan.value = r.nro_orden_compra || r.numero_planilla || "";

            const fechaInput = document.getElementById("edit_r_fecha");
            if (fechaInput && r.fecha) {
                fechaInput.value = r.fecha.split("T")[0];
            }
            
            const cant = document.getElementById("edit_r_cantidad");
            if (cant) {
                cant.value = r.cantidad !== undefined ? r.cantidad : (r.cantidad_m3 || r.horas_trabajadas || "");
            }

            try {
                const [eqRes, empRes, proyRes, catRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/recursos/equipos`, { headers: getHeaders() }).then(res => res.json()).catch(() => []),
                    fetch(`${API_BASE_URL}/recursos/empleados`, { headers: getHeaders() }).then(res => res.json()).catch(() => []),
                    fetch(`${API_BASE_URL}/proyectos`, { headers: getHeaders() }).then(res => res.json()).catch(() => []),
                    fetch(`${API_BASE_URL}/catalogos-recibos`, { headers: getHeaders() }).then(res => res.json()).catch(() => ({}))
                ]);

                console.log("📦 [DEBUG FINAL] Catálogos:", catRes);

                const llenarSelect = (elementId, items, valoresPosibles, formatFn) => {
                    const sel = document.getElementById(elementId);
                    if (!sel) return;
                    let h = '<option value="">-- Seleccionar --</option>';
                    
                    const valuesArr = Array.isArray(valoresPosibles) ? valoresPosibles : [valoresPosibles];

                    // Asegurar que si hay un valor en r que no está en el catálogo, lo añadamos temporalmente para que se muestre seleccionado
                    const itemsCopy = [...(Array.isArray(items) ? items : [])];
                    valuesArr.forEach(v => {
                        if (v !== undefined && v !== null && v !== "" && !itemsCopy.some(i => String(i.id === undefined ? i : i.id) === String(v) || String(formatFn(i)).toLowerCase() === String(v).toLowerCase())) {
                            itemsCopy.push(v);
                        }
                    });

                    itemsCopy.forEach(item => {
                        const valId = (typeof item === "object" && item.id !== undefined) ? String(item.id) : "";
                        const valText = typeof item === "object" ? formatFn(item) : String(item);
                        
                        const match = valuesArr.some(v => {
                            if (v === undefined || v === null || v === "") return false;
                            const sv = String(v).trim().toLowerCase();
                            return (valId && valId === String(v)) ||
                                   (valText && String(valText).trim().toLowerCase() === sv) ||
                                   (valId && sv.includes(String(valText).toLowerCase())) ||
                                   (valText && String(valText).toLowerCase().includes(sv));
                        });

                        h += `<option value="${valId || valText}" ${match ? "selected" : ""}>${valText}</option>`;
                    });
                    sel.innerHTML = h;
                };

                // Llenado de campos estándar y relacionales
                llenarSelect("edit_r_equipo_select", eqRes, [r.equipo_id, r.equipo], e => e.placa || e.nombre || e.codigo || e.id);
                llenarSelect("edit_r_operador_select", empRes, [r.operador_id, r.operador], emp => emp.nombres || emp.nombre || emp.id);
                llenarSelect("edit_r_proyecto_select", proyRes, [r.proyecto_id, r.proyecto], p => p.nombre || p.codigo || p.id);
                
                const provList = catRes.proveedores || catRes.proveedor || [];
                const matList = catRes.materiales || catRes.material || [];
                const actList = catRes.actividades || catRes.tipo_actividad || catRes.actividad || [];

                llenarSelect("edit_r_proveedor_select", provList, [r.proveedor_id, r.proveedor, r.cliente_contratante], p => (typeof p === "object" ? (p.nombre || p.razon_social || p.id) : p));
                llenarSelect("edit_r_material_select", matList, [r.material_id, r.material], m => (typeof m === "object" ? (m.nombre || m.descripcion || m.id) : m));
                llenarSelect("edit_r_actividad_select", actList, [r.tipo_actividad_id, r.tipo_actividad], a => (typeof a === "object" ? (a.nombre || a.descripcion || a.id) : a));

            } catch (err) {
                console.error("Error cargando recursos en modal:", err);
            }

            const modalEl = document.getElementById("modalEditarRecibo") || document.getElementById("modalEditar");
            if (modalEl) {
                modalEl.style.display = "block";
                modalEl.classList.add("show");
                modalEl.removeAttribute("aria-hidden");
                modalEl.setAttribute("aria-hidden", "false");
                document.body.classList.add("modal-open");
            }
        })
        .catch(err => console.error("Error al obtener recibos para editar:", err));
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
        const data = await res.json() || {};

        const selectProv = document.getElementById("r_proveedor_select");
        if (selectProv) {
            selectProv.innerHTML = '<option value="">-- Seleccionar --</option>';
            (data.proveedores || []).forEach(p => { selectProv.innerHTML += `<option value="${p.nombre}">${p.nombre}</option>`; });
        }

        const selectMat = document.getElementById("r_material_select");
        if (selectMat) {
            selectMat.innerHTML = '<option value="">-- Seleccionar --</option>';
            (data.materiales || []).forEach(m => { selectMat.innerHTML += `<option value="${m.nombre}">${m.nombre}</option>`; });
        }

        const selectAct = document.getElementById("r_actividad_select");
        if (selectAct) {
            selectAct.innerHTML = '<option value="">-- Seleccionar --</option>';
            (data.actividades || []).forEach(a => { selectAct.innerHTML += `<option value="${a.nombre}">${a.nombre}</option>`; });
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




async function cargarGanttProyecto(proyectoId) {
    if (!proyectoId || proyectoId === "undefined" || proyectoId === "null") {
        const selector = document.getElementById("proyectoSelect") || document.getElementById("selectProyecto") || document.querySelector("select");
        proyectoId = selector ? selector.value : "1";
    }
    if (!proyectoId || proyectoId === "undefined") proyectoId = "1";

    // 1. CONSTRUCCIÓN INMEDIATA DEL DOM (Para que nunca se quede en blanco)
    let contenedorBase = document.getElementById("cronograma") || document.getElementById("gantt");
    if (!contenedorBase) {
        const titulos = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, .card-title")).filter(h => h.innerText.includes("Cronograma de Trabajo"));
        if (titulos.length > 0) {
            const tarjeta = titulos[0].closest(".card");
            if (tarjeta) contenedorBase = tarjeta.querySelector(".card-body") || tarjeta;
        }
    }
    if (!contenedorBase) contenedorBase = document.querySelector(".content-wrapper .content") || document.body;
    if (contenedorBase.innerHTML.includes("Seleccione un proyecto para visualizar")) contenedorBase.innerHTML = "";

    let panelIndicadores = document.getElementById("panel-indicadores-dinamicos");
    if (!panelIndicadores) {
        panelIndicadores = document.createElement("div"); panelIndicadores.id = "panel-indicadores-dinamicos"; panelIndicadores.className = "row mb-4 mt-3";
        contenedorBase.appendChild(panelIndicadores);
    }

    let masterContainer = document.getElementById("gantt-target-container");
    if (!masterContainer) {
        masterContainer = document.createElement("div"); masterContainer.id = "gantt-target-container"; masterContainer.style.marginBottom = "20px";
        contenedorBase.appendChild(masterContainer);
    }
    masterContainer.innerHTML = '<div id="gantt-target"></div>';

    // 2. FETCH DE DATOS CON MANEJO DE ERRORES AISLADO
    let actividades = [];
    let huboErrorRed = false;
    
    try {
        let fetchHeaders = { 'Content-Type': 'application/json' };
        if (typeof getHeaders === "function") Object.assign(fetchHeaders, getHeaders());

        const res = await fetch(`${API_BASE_URL}/proyectos/${proyectoId}/gantt`, { headers: fetchHeaders });
        if (res.ok) {
            const data = await res.json();
            actividades = Array.isArray(data) ? data : (data.actividades || data.tareas || []);
        } else {
            huboErrorRed = true;
            console.error("El backend rechazó la petición (Código:", res.status, ") - Posible error de seguridad de Token.");
        }
    } catch (err) {
        huboErrorRed = true;
        console.error("Fallo general de red intentando descargar datos:", err);
    }

    // 3. PROCESAMIENTO MATEMÁTICO SEGURO
    let actReales = actividades.filter(a => !String(a.id).includes("dummy"));
    
    if (actReales.length === 0) {
        const h = new Date(); const startH = h.toISOString().split('T')[0]; h.setDate(h.getDate() + 3); const endH = h.toISOString().split('T')[0];
        const msj = huboErrorRed ? "Error de Seguridad (Cierra sesión y vuelve a entrar)" : "Proyecto Vacío (No hay datos)";
        actReales.push({ id: '9999', name: msj, start: startH, end: endH, progress: 0, dependencies: "", costo: 0, porcentaje_avance: 0 });
    }

    let costoT = 0; let avanceT = 0;
    let actCalculo = actReales.filter(a => String(a.id) !== "9999");
    actCalculo.forEach(item => {
        costoT += Number(item.costo || item.cantidad_m3 || item.horas_trabajadas || 0); avanceT += Number(item.porcentaje_avance || item.progress || 0);
    });
    const avanceP = actCalculo.length > 0 ? Math.round(avanceT / actCalculo.length) : 0;
    
    panelIndicadores.innerHTML = `
        <div class="col-md-4"><div class="card text-white shadow" style="background-color: #17a2b8; border-radius: 8px;"><div class="card-body"><h5 style="color:white; margin-bottom:5px; font-weight: 600;">Total Actividades</h5><h3 id="din_total_act" style="color:white; margin:0; font-weight: bold;">${actCalculo.length}</h3></div></div></div>
        <div class="col-md-4"><div class="card text-white shadow" style="background-color: #28a745; border-radius: 8px;"><div class="card-body"><h5 style="color:white; margin-bottom:5px; font-weight: 600;">Costo Total Estimado</h5><h3 id="din_costo_total" style="color:white; margin:0; font-weight: bold;">$${costoT.toLocaleString()}</h3></div></div></div>
        <div class="col-md-4"><div class="card text-white shadow" style="background-color: #007bff; border-radius: 8px;"><div class="card-body"><h5 style="color:white; margin-bottom:5px; font-weight: 600;">Avance General</h5><h3 id="din_avance_total" style="color:white; margin:0; font-weight: bold;">${avanceP}%</h3></div></div></div>
    `;

    // LIMITES INVISIBLES
    let tareasGantt = [...actReales];
    const fStart = new Date(); fStart.setDate(fStart.getDate() + 180); const fEnd = new Date(fStart); fEnd.setDate(fEnd.getDate() + 2);
    const pStart = new Date(); pStart.setDate(pStart.getDate() - 30); const pEnd = new Date(pStart); pEnd.setDate(pEnd.getDate() + 2);
    
    tareasGantt.push({ id: 'dummy_future', name: ' ', start: fStart.toISOString().split('T')[0], end: fEnd.toISOString().split('T')[0], progress: 0, dependencies: "", custom_class: 'hide-dummy' });
    tareasGantt.push({ id: 'dummy_past', name: ' ', start: pStart.toISOString().split('T')[0], end: pEnd.toISOString().split('T')[0], progress: 0, dependencies: "", custom_class: 'hide-dummy' });
    window.tareasActuales = actCalculo;

    let contenedorGantt = document.getElementById("gantt-target");

    if (!document.getElementById("gantt-native-fix")) {
        const st = document.createElement("style"); st.id = "gantt-native-fix";
        st.innerHTML = `
            .hide-dummy { opacity: 0 !important; pointer-events: none !important; }
            .gantt-container { overflow-x: auto !important; overflow-y: hidden !important; width: 100% !important; border: 1px solid #eee; border-radius: 8px; position: relative; }
            .gantt { display: block !important; }
            .gantt .popup-wrapper { display: none !important; opacity: 0 !important; }
            .gantt .bar-wrapper { cursor: grab !important; }
            .gantt .bar-wrapper:active { cursor: grabbing !important; }
        `;
        document.head.appendChild(st);
    }

    // 4. RENDERIZADO DEL GANTT
    if (typeof Gantt !== "undefined" && contenedorGantt && tareasGantt.length > 0) {
        try {
            window.ganttChart = new Gantt(contenedorGantt, tareasGantt, {
                header_height: 50, column_width: 30, step: "day", view_modes: ["Quarter Day", "Half Day", "Day", "Week", "Month"], bar_height: 20,
                readonly: false, 
                on_click: (task) => {
                    if (String(task.id).includes("dummy") || String(task.id) === "9999") return;
                    if (typeof abrirModalProgreso === "function") abrirModalProgreso(task);
                },
                on_date_change: async (task, start, end) => {
                    if (String(task.id).includes("dummy") || String(task.id) === "9999") return;
                    try {
                        const startStr = start.getFullYear() + "-" + String(start.getMonth() + 1).padStart(2, '0') + "-" + String(start.getDate()).padStart(2, '0');
                        const endStr = end.getFullYear() + "-" + String(end.getMonth() + 1).padStart(2, '0') + "-" + String(end.getDate()).padStart(2, '0');
                        let reqHeaders = { 'Content-Type': 'application/json' };
                        if (typeof getHeaders === "function") Object.assign(reqHeaders, getHeaders());
                        
                        const payload = { start: startStr, end: endStr, fecha: startStr };
                        const resGuardado = await fetch(`${API_BASE_URL}/actividades/${task.id}/fechas`, { method: 'PUT', headers: reqHeaders, body: JSON.stringify(payload) });
                        if (resGuardado.ok) console.log(`✅ [Éxito] Actividad reprogramada al: ${startStr}`);
                    } catch (e) { console.error("Error guardando fecha:", e); }
                }
            });

            // MOTOR DE AUTO-SCROLL A 60 FPS
            if (window.ganttScrollEngine) cancelAnimationFrame(window.ganttScrollEngine);
            document.removeEventListener('mousemove', window.ganttTrackMouse);
            document.removeEventListener('mousedown', window.ganttTrackDown);
            document.removeEventListener('mouseup', window.ganttTrackUp);

            window.ganttIsDragging = false;
            window.ganttMouseX = 0;
            window.ganttMouseY = 0;

            window.ganttTrackMouse = (e) => { window.ganttMouseX = e.clientX; window.ganttMouseY = e.clientY; };
            window.ganttTrackDown = (e) => { if (e.target.closest('.bar-wrapper, .handle-group, .gantt .bar')) window.ganttIsDragging = true; };
            window.ganttTrackUp = () => { window.ganttIsDragging = false; };

            document.addEventListener('mousemove', window.ganttTrackMouse);
            document.addEventListener('mousedown', window.ganttTrackDown);
            document.addEventListener('mouseup', window.ganttTrackUp);

            function autoScrollLoop() {
                if (window.ganttIsDragging) {
                    const gCont = document.querySelector('.gantt-container');
                    if (gCont) {
                        const rect = gCont.getBoundingClientRect();
                        const edgeArea = 120;
                        const velocidad = 15;
                        let scrolled = false;

                        if (window.ganttMouseX > rect.right - edgeArea || window.ganttMouseX > window.innerWidth - edgeArea) {
                            gCont.scrollLeft += velocidad;
                            scrolled = true;
                        } else if (window.ganttMouseX < rect.left + edgeArea || window.ganttMouseX < edgeArea) {
                            gCont.scrollLeft -= velocidad;
                            scrolled = true;
                        }

                        if (scrolled) {
                            window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: window.ganttMouseX, clientY: window.ganttMouseY }));
                        }
                    }
                }
                window.ganttScrollEngine = requestAnimationFrame(autoScrollLoop);
            }
            window.ganttScrollEngine = requestAnimationFrame(autoScrollLoop);

            setTimeout(() => {
                const todayBar = document.querySelector('.today-highlight');
                const gCont = document.querySelector('.gantt-container');
                if (todayBar && gCont) gCont.scrollLeft = todayBar.getBBox().x - (gCont.clientWidth / 2);
            }, 300);

        } catch (gErr) { console.warn("Error interno Gantt:", gErr); }
    }
}

function abrirModalProgreso(taskIdOrObject) {
    let taskId = taskIdOrObject;
    let taskName = "";

    if (typeof taskIdOrObject === "object" && taskIdOrObject !== null) {
        taskId = taskIdOrObject.id || taskIdOrObject._id;
        taskName = taskIdOrObject.name || taskIdOrObject.text || "";
    }

    if (!taskName && typeof tareasActuales !== "undefined" && Array.isArray(tareasActuales)) {
        const found = tareasActuales.find(t => String(t.id) === String(taskId));
        if (found) taskName = found.name;
    }

    if (!taskName) {
        taskName = `Actividad #${taskId || "1"} (Remisión de Obra)`;
    }

    const titleElements = document.querySelectorAll("#modalProgreso h3, #modalProgreso .modal-title, #modalProgreso span, .modal-content h4, .modal-content h3");
    titleElements.forEach(el => {
        if (el.innerText === "undefined" || !el.innerText.trim() || el.innerText.includes("undefined") || el.tagName === "P" || el.tagName === "DIV") {
            if (el.innerText === "undefined" || el.classList.contains("text-primary") || el.tagName === "DIV") {
                el.innerText = taskName;
            }
        }
    });

    const modalEl = document.getElementById("modalProgreso") || document.querySelector(".modal-progreso") || document.getElementById("modal_progreso");
    if (modalEl) {
        modalEl.style.display = "block";
        modalEl.classList.add("show");

        // Buscamos los botones Cancelar y la (X) superior para asignarles el cierre blindado
        const closeBtns = modalEl.querySelectorAll("button");
        closeBtns.forEach(btn => {
            const texto = btn.innerText.toLowerCase();
            if (texto.includes("cancelar") || texto.includes("cerrar") || btn.classList.contains("close") || btn.classList.contains("btn-close") || texto === "×") {
                btn.type = "button"; // Evitamos que actúe como submit del formulario
                btn.onclick = (e) => {
                    e.preventDefault();
                    modalEl.style.display = "none";
                    modalEl.classList.remove("show");
                };
            }
        });
    }

    window.currentEditingTaskId = taskId;
}

async function guardarProgreso(event) {
    if (event) event.preventDefault();

    let taskId = window.currentEditingTaskId;
    if (!taskId || taskId === "undefined" || taskId === "null") {
        const inputId = document.getElementById("taskId") || document.getElementById("id_actividad");
        if (inputId) taskId = inputId.value;
    }

    if (!taskId || taskId === "undefined" || taskId === "null") {
        alert("No se ha seleccionado una actividad válida para actualizar.");
        return;
    }

    const inputProgreso = document.getElementById("inputProgreso") || document.getElementById("porcentajeProgreso") || document.querySelector("input[type=range]") || document.querySelector("input[type=number]");
    const progresoVal = inputProgreso ? inputProgreso.value : 0;

    try {
        const res = await fetch(`${API_BASE_URL}/actividades/${taskId}/progreso`, {
            method: "PUT",
            headers: {
                ...getHeaders(),
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ progreso: Number(progresoVal) })
        });

        if (!res.ok) throw new Error("Error al actualizar el progreso");

        const modalEl = document.getElementById("modalProgreso") || document.querySelector(".modal-progreso") || document.getElementById("modal_progreso");
        if (modalEl) {
            modalEl.style.display = "none";
            modalEl.classList.remove("show");
        }

        const selector = document.getElementById("proyectoSelect") || document.getElementById("selectProyecto") || document.querySelector("select");
        if (selector && selector.value) {
            cargarGanttProyecto(selector.value);
        } else {
            cargarGanttProyecto("1");
        }
    } catch (err) {
        console.error("Error en guardarProgreso:", err);
        alert("No se pudo guardar el progreso. Verifique la conexión.");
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
    const lista = Array.isArray(actividades) ? actividades : (actividades?.actividades || actividades?.tareas || []);
    let costoTotal = 0;
    let avanceTotal = 0;

    lista.forEach(item => {
        costoTotal += Number(item.costo || item.cantidad_m3 || item.horas_trabajadas || 0);
        avanceTotal += Number(item.porcentaje_avance || item.progress || 0);
    });

    const avancePromedio = lista.length > 0 ? Math.round(avanceTotal / lista.length) : 0;

    const selectorsCosto = ["costoTotal", "lblCostoTotal", "costo_total"];
    for (const id of selectorsCosto) {
        const el = document.getElementById(id);
        if (el) el.innerText = "$" + costoTotal.toLocaleString();
    }

    const selectorsAvance = ["avanceGeneral", "lblAvanceGeneral", "avance_general"];
    for (const id of selectorsAvance) {
        const el = document.getElementById(id);
        if (el) el.innerText = avancePromedio + "%";
    }

    const selectorsAct = ["totalActividades", "lblTotalActividades", "total_actividades"];
    for (const id of selectorsAct) {
        const el = document.getElementById(id);
        if (el) el.innerText = lista.length;
    }

    const cards = document.querySelectorAll(".card, .info-box, .small-box, div[class*='card']");
    cards.forEach(card => {
        const text = card.innerText || "";
        if (text.includes("COSTO TOTAL") || text.includes("ESTIMADO")) {
            const target = card.querySelector("h3, h4, span") || card.children[1];
            if (target) target.innerText = "$" + costoTotal.toLocaleString();
        }
        if (text.includes("AVANCE GENERAL") || text.includes("AVANCE")) {
            const target = card.querySelector("h3, h4, span") || card.children[1];
            if (target) target.innerText = avancePromedio + "%";
        }
        if (text.includes("ACTIVIDADES") || text.includes("TOTAL")) {
            const target = card.querySelector("h3, h4, span") || card.children[1];
            if (target) target.innerText = lista.length;
        }
    });

    return { costoTotal, totalActividades: lista.length, avancePromedio };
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

// [Corregido] async suelto eliminado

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


// --- GESTIÓN SEGURA DE CLAVE DE ADMINISTRADOR Y MODAL (MAESTRO-DETALLE) ---
window.guardarEdicionMaestroDetalle = async function(e) {
    if(e) e.preventDefault();
    const id = document.getElementById("md_recibo_id").value;
    if (!id) return alert("No hay un recibo seleccionado para actualizar.");

    const formObj = document.getElementById("formMaestroDetalle");
    const esConsolidado = formObj && formObj.dataset.locked === "true";

    const enviarActualizacion = async (clave_admin = "") => {
        const payload = {
            clave_admin: clave_admin,
            numero_recibo: document.getElementById("md_remision").value,
            numero_planilla: document.getElementById("md_planilla").value,
            fecha: document.getElementById("md_fecha").value,
            cantidad_m3: parseFloat(document.getElementById("md_cantidad").value) || 0,
            equipo_id: document.getElementById("md_equipo_select").value || null,
            operador_id: document.getElementById("md_operador_select").value || null,
            proyecto_id: document.getElementById("md_proyecto_select").value || null,
            cliente_contratante: document.getElementById("md_proveedor_select").value || "",
            material: document.getElementById("md_material_select").value || "",
            tipo_actividad: document.getElementById("md_actividad_select").value || ""
        };

        try {
            const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
            const res = await fetch(apiBase + "/recibos-obra/" + id, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    ...(typeof getHeaders === "function" ? getHeaders() : {})
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (res.ok) {
                alert(data.message || "¡Recibo actualizado con éxito!");
                document.getElementById("formDetalleContainer").style.display = "none";
                cargarGrillaMaestroDetalle();
            } else {
                alert("Error al actualizar: " + (data.message || JSON.stringify(data)));
            }
        } catch (err) {
            console.error("Error al enviar actualización:", err);
            alert("Error de conexión al actualizar el recibo.");
        }
    };

    if (esConsolidado) {
        const inputPass = document.getElementById("inputClaveAdmin");
        if (inputPass) inputPass.value = "";
        
        const modalEl = document.getElementById("modalClaveAdmin");
        if (modalEl) {
            const modalInstance = new bootstrap.Modal(modalEl);
            modalInstance.show();

            window.ejecutarAccionWithClave = function() {
                const claveIngresada = document.getElementById("inputClaveAdmin").value;
                modalInstance.hide();
                if (claveIngresada) {
                    enviarActualizacion(claveIngresada);
                } else {
                    alert("Debe ingresar la clave de administrador.");
                }
            };
        }
    } else {
        await enviarActualizacion("");
    }
};

window.ejecutarAccionConClave = function() {
    if (typeof window.ejecutarAccionWithClave === "function") {
        window.ejecutarAccionWithClave();
    }
};

// --- MÓDULO MAESTRO-DETALLE COMPLETO Y SEGURO ---
if (typeof window.callbackClaveAdmin === "undefined") {
    window.callbackClaveAdmin = null;
}

window.mostrarVistaMaestroDetalle = function() {
    const vista = document.getElementById("vistaMaestroDetalle");
    if (vista) {
        vista.style.display = "block";
        vista.scrollIntoView({ behavior: "smooth", block: "start" });
        window.cargarGrillaMaestroDetalle();
    }
};

window.ocultarVistaMaestroDetalle = function() {
    const vista = document.getElementById("vistaMaestroDetalle");
    if (vista) vista.style.display = "none";
};

window.cargarGrillaMaestroDetalle = async function() {
    const tbody = document.getElementById("tablaMaestroBody");
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted py-3">Cargando registros...</td></tr>';

    try {
        const fetchSafe = async (url, defVal) => {
            try {
                const res = await fetch(url, { headers: typeof getHeaders === "function" ? getHeaders() : {} });
                return res.ok ? await res.json() : defVal;
            } catch (e) { return defVal; }
        };

        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        
        const [resRecibos, resEquipos, resEmpleados] = await Promise.all([
            fetchSafe(apiBase + "/recibos-obra", { data: [] }),
            fetchSafe(apiBase + "/recursos/equipos", []),
            fetchSafe(apiBase + "/recursos/empleados", [])
        ]);

        const lista = resRecibos.data || resRecibos.recibos || resRecibos || [];
        if (!Array.isArray(lista) || lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted py-3">No hay recibos registrados.</td></tr>';
            return;
        }

        const equiposArr = Array.isArray(resEquipos) ? resEquipos : (resEquipos.data || resEquipos.equipos || []);
        const empleadosArr = Array.isArray(resEmpleados) ? resEmpleados : (resEmpleados.data || resEmpleados.empleados || []);

        let htmlRows = "";
        lista.forEach(r => {
            const estadoBadge = (r.estado === "APROBADO" || r.estado === "CONCILIADO" || r.estado === "CONSOLIDADO") 
                ? '<span class="badge bg-success">CONCILIADO</span>' 
                : '<span class="badge bg-warning text-dark">PENDIENTE</span>';

            const eqObj = equiposArr.find(e => String(e.id) === String(r.equipo_id) || String(e.id) === String(r.equipo));
            const eqNombre = r.equipo_nombre || (eqObj ? (eqObj.nombre || eqObj.modelo || eqObj.placa || "Equipo #" + r.equipo_id) : (r.equipo_id ? "Equipo #" + r.equipo_id : "N/A"));

            const empObj = empleadosArr.find(e => String(e.id) === String(r.operador_id) || String(e.id) === String(r.operador));
            const opNombre = r.operador_nombre || (empObj ? (empObj.nombre || empObj.nombres || empObj.apellido || empObj.id) : (r.operador_id ? "Operador #" + r.operador_id : "Admin"));

            const matLimpio = String(r.material || "N/A").replace(/^hline/, "");
            const base64Data = btoa(unescape(encodeURIComponent(JSON.stringify(r))));

            htmlRows += `
                <tr>
                    <td><b>${r.numero_recibo || "0"}</b></td>
                    <td>${r.numero_planilla ? '<span class="text-success fw-bold">' + r.numero_planilla + '</span>' : '<span class="text-muted">-</span>'}</td>
                    <td>${r.fecha ? String(r.fecha).split("T")[0] : ""}</td>
                    <td>${eqNombre}</td>
                    <td>${opNombre}</td>
                    <td>${r.proyecto_nombre || r.cliente_contratante || "Cantera El Pacífico"}</td>
                    <td>${matLimpio}</td>
                    <td>${r.cantidad_m3 || r.cantidad || "0"} m³</td>
                    <td>${estadoBadge}</td>
                    <td class="text-center">
                        <button class="btn btn-sm btn-primary fw-bold px-3" onclick="seleccionarReciboDetalleBase64('${base64Data}')">
                            <i class="bi bi-pencil-square me-1"></i> Seleccionar
                        </button>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = htmlRows;
    } catch (err) {
        console.error("Error al cargar grilla maestro-detalles:", err);
        tbody.innerHTML = '<tr><td colspan="10" class="text-center text-danger py-3">Error al cargar registros.</td></tr>';
    }
};

window.seleccionarReciboDetalleBase64 = function(base64Str) {
    try {
        const jsonStr = decodeURIComponent(escape(atob(base64Str)));
        const r = JSON.parse(jsonStr);
        window.seleccionarReciboDetalle(r);
    } catch(e) {
        console.error("Error decodificando registro:", e);
    }
};

window.seleccionarReciboDetalle = async function(r) {
    const container = document.getElementById("formDetalleContainer");
    if (container) container.style.display = "block";

    const formObj = document.getElementById("formMaestroDetalle");
    let btnAct = document.getElementById("btnActualizarDetalle");
    let btnCons = document.getElementById("btnConsolidar");
    
    // Guardamos el recibo actual en un dataset temporal para reutilizarlo al autorizar
    if (formObj) {
        formObj.dataset.currentReciboId = r.id;
    }

    if (r.estado === "CONCILIADO" || r.estado === "CONSOLIDADO") {
        if (btnCons) btnCons.style.display = "none";
        if (btnAct) {
            btnAct.innerHTML = '<i class="bi bi-unlock-fill me-1"></i> Modificar (Requiere Clave)';
            btnAct.className = "btn btn-warning btn-sm fw-bold px-4 text-dark ms-2";
        }
        if (formObj) formObj.dataset.locked = "true";
    } else {
        if (btnCons) btnCons.style.display = "inline-block";
        if (btnAct) {
            btnAct.innerHTML = '<i class="bi bi-save me-1"></i> Actualizar Registro';
            btnAct.className = "btn btn-primary btn-sm fw-bold px-4 ms-2";
        }
        if (formObj) formObj.dataset.locked = "false";
    }

    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const fetchSafe = async (url, defVal) => {
            try {
                const res = await fetch(url, { headers: typeof getHeaders === "function" ? getHeaders() : {} });
                return res.ok ? await res.json() : defVal;
            } catch (e) { return defVal; }
        };

        const [resCatRecibos, resEquipos, resEmpleados, resCatAct] = await Promise.all([
            fetchSafe(apiBase + "/catalogos-recibos", {}),
            fetchSafe(apiBase + "/recursos/equipos", []),
            fetchSafe(apiBase + "/recursos/empleados", []),
            fetchSafe(apiBase + "/catalogo-actividades", [])
        ]);

        const catRecibos = resCatRecibos.data || resCatRecibos || {};
        const equiposArr = Array.isArray(resEquipos) ? resEquipos : (resEquipos.data || resEquipos.equipos || []);
        const empleadosArr = Array.isArray(resEmpleados) ? resEmpleados : (resEmpleados.data || resEmpleados.empleados || []);
        const proyectosArr = catRecibos.proyectos || [];
        const actividadesArr = Array.isArray(resCatAct) && resCatAct.length > 0 ? resCatAct : (resCatAct.data || resCatAct.actividades || catRecibos.actividades || []);

        const llenarSelect = (id, items, valKey, txtKey, placeholder) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            sel.innerHTML = `<option value="">-- ${placeholder} --</option>`;
            if (Array.isArray(items)) {
                items.forEach(item => {
                    const v = typeof item === "object" ? (item[valKey] !== undefined ? item[valKey] : item.id) : item;
                    let t = typeof item === "object" ? (item[txtKey] || item.nombre || item.nombres || item.modelo || item.placa || item.codigo || v) : item;
                    if (!t || t === "null") t = v;
                    const opt = document.createElement("option");
                    opt.value = v !== undefined && v !== null ? v : "";
                    opt.textContent = t;
                    sel.appendChild(opt);
                });
            }
        };

        llenarSelect("md_equipo_select", equiposArr, "id", "nombre", "Seleccionar Equipo");
        llenarSelect("md_operador_select", empleadosArr, "id", "nombre", "Seleccionar Operador");
        llenarSelect("md_proyecto_select", proyectosArr, "id", "nombre", "Seleccionar Proyecto");
        llenarSelect("md_proveedor_select", catRecibos.proveedores || [], "nombre", "nombre", "Seleccionar Proveedor");
        llenarSelect("md_material_select", catRecibos.materiales || [], "nombre", "nombre", "Seleccionar Material");
        
        // Llenado ultra-robusto para actividades (soporta strings, objetos, IDs o nombres)
        const selAct = document.getElementById("md_actividad_select");
        if (selAct) {
            selAct.innerHTML = '<option value="">-- Seleccionar Actividad --</option>';
            if (Array.isArray(actividadesArr)) {
                actividadesArr.forEach(item => {
                    const val = typeof item === "object" ? (item.nombre || item.id || item.descripcion) : item;
                    const txt = typeof item === "object" ? (item.nombre || item.descripcion || item.id) : item;
                    if (val) {
                        const opt = document.createElement("option");
                        opt.value = val;
                        opt.textContent = txt;
                        selAct.appendChild(opt);
                    }
                });
            }
        }


        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val !== undefined && val !== null ? val : "";
        };

        const setSelectVal = (id, valToMatch) => {
            const sel = document.getElementById(id);
            if (!sel || !valToMatch) return;
            const valStr = String(valToMatch).trim().toLowerCase();
            for (let i = 0; i < sel.options.length; i++) {
                if (String(sel.options[i].value).trim().toLowerCase() === valStr || String(sel.options[i].textContent).trim().toLowerCase() === valStr) {
                    sel.selectedIndex = i;
                    return;
                }
            }
            const opt = document.createElement("option");
            opt.value = valToMatch;
            opt.textContent = valToMatch;
            opt.selected = true;
            sel.appendChild(opt);
        };

        setVal("md_recibo_id", r.id || "");
        setVal("md_remision", r.numero_recibo !== undefined ? r.numero_recibo : (r.nro_remision || ""));
        setVal("md_planilla", r.numero_planilla !== undefined && r.numero_planilla !== null ? r.numero_planilla : (r.nro_orden_compra || ""));

        if (r.fecha) setVal("md_fecha", String(r.fecha).split("T")[0]);
        setVal("md_cantidad", r.cantidad_m3 || r.cantidad || r.horas_trabajadas || "");

        setSelectVal("md_equipo_select", r.equipo_id || r.equipo);
        setSelectVal("md_operador_select", r.operador_id || r.operador);
        setSelectVal("md_proyecto_select", r.proyecto_id || r.proyecto);
        setSelectVal("md_proveedor_select", r.cliente_contratante || r.proveedor);
        setSelectVal("md_material_select", r.material);
        
        const actividadValor = r.tipo_actividad || r.actividad || r.nombre_actividad || r.actividad_obra_id || r.actividad_nombre || "";
        if (actividadValor && selAct) {
            let found = false;
            const actStr = String(actividadValor).trim().toLowerCase();
            for (let i = 0; i < selAct.options.length; i++) {
                if (String(selAct.options[i].value).trim().toLowerCase() === actStr || String(selAct.options[i].textContent).trim().toLowerCase() === actStr) {
                    selAct.selectedIndex = i;
                    found = true;
                    break;
                }
            }
            if (!found) {
                const opt = document.createElement("option");
                opt.value = actividadValor;
                opt.textContent = actividadValor;
                opt.selected = true;
                selAct.appendChild(opt);
            }
        }


        container.scrollIntoView({ behavior: "smooth", block: "nearest" });

    } catch (err) {
        console.error("Error al preparar formulario detalle:", err);
        alert("No se pudieron cargar los catálogos para el detalle.");
    }
};

window.guardarEdicionMaestroDetalle = async function(e) {
    if(e) e.preventDefault();
    const id = document.getElementById("md_recibo_id").value;
    if (!id) return alert("No hay un recibo seleccionado para actualizar.");

    const formObj = document.getElementById("formMaestroDetalle");
    const esConsolidado = formObj && formObj.dataset.locked === "true";

    const enviarActualizacion = async (clave_admin = "") => {
        const payload = {
            clave_admin: clave_admin,
            numero_recibo: document.getElementById("md_remision").value,
            numero_planilla: document.getElementById("md_planilla").value,
            fecha: document.getElementById("md_fecha").value,
            cantidad_m3: parseFloat(document.getElementById("md_cantidad").value) || 0,
            equipo_id: document.getElementById("md_equipo_select").value || null,
            operador_id: document.getElementById("md_operador_select").value || null,
            proyecto_id: document.getElementById("md_proyecto_select").value || null,
            cliente_contratante: document.getElementById("md_proveedor_select").value || "",
            material: document.getElementById("md_material_select").value || "",
            tipo_actividad: document.getElementById("md_actividad_select").value || ""
        };

        try {
            const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
            const res = await fetch(apiBase + "/recibos-obra/" + id, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    ...(typeof getHeaders === "function" ? getHeaders() : {})
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (res.ok) {
                alert(data.message || "¡Recibo actualizado con éxito!");
                document.getElementById("formDetalleContainer").style.display = "none";
                window.cargarGrillaMaestroDetalle();
            } else {
                alert("Error al actualizar: " + (data.message || JSON.stringify(data)));
            }
        } catch (err) {
            console.error("Error al enviar actualización:", err);
            alert("Error de conexión al actualizar el recibo.");
        }
    };

    if (esConsolidado) {
        const inputPass = document.getElementById("inputClaveAdmin");
        if (inputPass) inputPass.value = "";
        
        const modalEl = document.getElementById("modalClaveAdmin");
        if (modalEl) {
            const modalInstance = new bootstrap.Modal(modalEl);
            modalInstance.show();

            window.ejecutarAccionWithClave = function() {
                const claveIngresada = document.getElementById("inputClaveAdmin").value;
                modalInstance.hide();
                if (claveIngresada) {
                    // Desbloquear temporalmente el formulario y cambiar el botón a "Guardar Cambios" para permitir el envío
                    if (formObj) formObj.dataset.locked = "false";
                    const btnAct = document.getElementById("btnActualizarDetalle");
                    if (btnAct) {
                        btnAct.innerHTML = '<i class="bi bi-save me-1"></i> Actualizar Registro';
                        btnAct.className = "btn btn-primary btn-sm fw-bold px-4 ms-2";
                    }
                    enviarActualizacion(claveIngresada);
                } else {
                    alert("Debe ingresar la clave de administrador.");
                }
            };
        }
    } else {
        await enviarActualizacion("");
    }
};

window.consolidarReciboActual = async function() {
    const id = document.getElementById("md_recibo_id").value;
    if (!id) return alert("Seleccione un recibo primero.");
    
    if (!confirm("¿Está seguro de consolidar este recibo? Una vez consolidado, solo los administradores podrán modificarlo.")) return;

    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const res = await fetch(apiBase + "/recibos-obra/" + id + "/consolidar", {
            method: "PUT",
            headers: typeof getHeaders === "function" ? getHeaders() : {}
        });
        const data = await res.json();
        if (res.ok) {
            alert("🔒 ¡Recibo consolidado y bloqueado exitosamente!");
            document.getElementById("formDetalleContainer").style.display = "none";
            window.cargarGrillaMaestroDetalle();
        } else {
            alert("Error: " + (data.message || "No se pudo consolidar"));
        }
    } catch (e) {
        console.error(e);
        alert("Error de conexión al consolidar.");
    }
};

window.ejecutarAccionConClave = function() {
    if (typeof window.ejecutarAccionWithClave === "function") {
        window.ejecutarAccionWithClave();
    }
};


// --- FUNCIONES CATÁLOGO MAESTRO DE ACTIVIDADES ---
window.cargarCatalogoActividades = async function() {
    const tbody = document.querySelector("#modalCatalogoActividades tbody") || document.getElementById("tablaActividadesBody") || document.querySelector(".table-actividades tbody");
    
    // Si no hay un tbody específico, buscamos la tabla dentro del modal abierto
    let targetTbody = tbody;
    if (!targetTbody) {
        const tables = document.querySelectorAll("table");
        for (let t of tables) {
            if (t.textContent.includes("Costo Base") || t.textContent.includes("Duración Estimada")) {
                targetTbody = t.querySelector("tbody") || t;
                break;
            }
        }
    }

    if (targetTbody) {
        targetTbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">Cargando catálogo...</td></tr>';
    }

    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const res = await fetch(apiBase + "/catalogo-actividades", {
            headers: typeof getHeaders === "function" ? getHeaders() : {}
        });
        
        const data = res.ok ? await res.json() : [];
        const lista = Array.isArray(data) ? data : (data.data || data.actividades || []);

        if (targetTbody) {
            if (lista.length === 0) {
                targetTbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">No hay actividades registradas en el catálogo.</td></tr>';
                return;
            }

            let html = "";
            lista.forEach(item => {
                html += `
                    <tr>
                        <td><b>${item.codigo || "N/A"}</b></td>
                        <td>${item.nombre || "Sin nombre"}</td>
                        <td>${item.unidad || "Horas"}</td>
                        <td>${item.duracion_estimada || 0} hrs</td>
                        <td>$${Number(item.costo_unitario || 0).toLocaleString()}</td>
                    </tr>
                `;
            });
            targetTbody.innerHTML = html;
        }
    } catch (err) {
        console.error("Error al cargar actividades:", err);
        if (targetTbody) {
            targetTbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-3">Error al conectar con el servidor.</td></tr>';
        }
    }
};

window.guardarActividadCatalogo = async function(e) {
    if (e) e.preventDefault();
    const codigo = document.getElementById("inputCodigoActividad")?.value || prompt("Ingrese código de actividad:") || "ACT-001";
    const nombre = document.getElementById("inputNombreActividad")?.value || prompt("Ingrese nombre de la actividad:");
    if (!nombre) return alert("El nombre de la actividad es obligatorio.");
    
    const unidad = document.getElementById("selectUnidadActividad")?.value || "Horas";
    const duracion_estimada = parseFloat(document.getElementById("inputDuracionActividad")?.value) || 0;
    const costo_unitario = parseFloat(document.getElementById("inputCostoActividad")?.value) || 0;

    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const res = await fetch(apiBase + "/catalogo-actividades", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(typeof getHeaders === "function" ? getHeaders() : {})
            },
            body: JSON.stringify({ codigo, nombre, unidad, duracion_estimada, costo_unitario })
        });
        const data = await res.json();
        if (res.ok) {
            alert(data.message || "¡Actividad guardada con éxito!");
            window.cargarCatalogoActividades();
        } else {
            alert("Error: " + (data.message || "No se pudo guardar"));
        }
    } catch (err) {
        console.error("Error al guardar actividad:", err);
        alert("Error de conexión al guardar la actividad.");
    }
};

// Autoejecutar al abrir modales o hacer clic en botones de catálogo
document.addEventListener("click", function(e) {
    if (e.target && (e.target.textContent.includes("Catálogo") || e.target.id?.includes("catalogo") || e.target.getAttribute("data-bs-target")?.includes("catalogo"))) {
        setTimeout(window.cargarCatalogoActividades, 300);
    }
});


// --- FUNCIONES MÓDULO PROYECTOS ---
window.abrirModalCrearProyecto = async function(e) {
    if(e) e.preventDefault();
    const modalEl = document.getElementById("modalCrearProyecto");
    if (modalEl) {
        let modal = bootstrap.Modal.getInstance(modalEl);
        if (!modal) {
            modal = new bootstrap.Modal(modalEl, { backdrop: 'static', keyboard: false });
        }
        
        const form = document.getElementById("formCrearProyecto");
        if (form) form.reset();
        
        modal.show();
        
        await window.cargarConsecutivoProyectoPR();
        await window.cargarClientesParaProyecto();
    } else {
        console.error("No se encontró el contenedor modalCrearProyecto");
    }
};

window.cargarConsecutivoProyectoPR = async function() {
    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const res = await fetch(apiBase + "/proyectos/siguiente-codigo", {
            headers: typeof getHeaders === "function" ? getHeaders() : {}
        });
        if (res.ok) {
            const data = await res.json();
            const inputCodigo = document.getElementById("inputCodigoProyecto");
            if (inputCodigo) {
                inputCodigo.value = data.codigo || "PR-001";
            }
        }
    } catch (err) {
        console.error("Error al cargar consecutivo PR:", err);
        const inputCodigo = document.getElementById("inputCodigoProyecto");
        if (inputCodigo) inputCodigo.value = "PR-001";
    }
};



window.guardarProyectoNuevo = async function(e) {
    if (e) e.preventDefault();
    const nombre = document.getElementById("inputNombreProyecto").value.trim();
    const solicitado_por = document.getElementById("selectPresentadoPor").value;
    const cliente_id = document.getElementById("selectClienteProyecto").value;

    if (!nombre || !solicitado_por || !cliente_id) {
        return alert("Por favor complete todos los campos obligatorios.");
    }

    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const res = await fetch(apiBase + "/proyectos", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...(typeof getHeaders === "function" ? getHeaders() : {}) },
            body: JSON.stringify({ nombre, solicitado_por, cliente_id })
        });
        const data = await res.json();
        if (res.ok) {
            alert(data.message || "¡Proyecto guardado con éxito!");
            const modalEl = document.getElementById("modalCrearProyecto");
            if (modalEl) {
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
            }
            if (typeof window.cargarProyectosActivosReales === "function") {
                window.cargarProyectosActivosReales();
            }
        } else {
            alert("Error: " + (data.message || "No se pudo guardar el proyecto"));
        }
    } catch (err) {
        console.error("Error al guardar proyecto:", err);
        alert("Error de conexión al guardar el proyecto.");
    }
};

window.cargarProyectosActivosReales = async function() {
    const selects = document.querySelectorAll('select');
    let selectProyectos = null;
    for (let s of selects) {
        if (s.innerHTML.includes('Selecciona un Proyecto') || (s.id && s.id.toLowerCase().includes('proyecto'))) {
            if (s.id !== 'selectClienteProyecto') {
                selectProyectos = s;
                break;
            }
        }
    }

    if (!selectProyectos) return;

    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        const res = await fetch(apiBase + "/proyectos");
        const json = await res.json();
        
        selectProyectos.innerHTML = '<option value="">-- Selecciona un Proyecto --</option>';
        
        if (json.success && json.data && json.data.length > 0) {
            json.data.forEach(p => {
                const opt = document.createElement("option");
                opt.value = p.id;
                opt.textContent = p.codigo + ' - ' + p.nombre;
                selectProyectos.appendChild(opt);
            });
        } else {
            const opt = document.createElement("option");
            opt.value = "";
            opt.textContent = "-- No hay proyectos registrados --";
            selectProyectos.appendChild(opt);
        }
    } catch(e) {
        console.error("Error al cargar proyectos de la BD:", e);
    }
};

document.addEventListener("DOMContentLoaded", () => {
    setTimeout(window.cargarProyectosActivosReales, 500);
});






window.cargarClientesParaProyecto = async function() {
    const select = document.getElementById("selectClienteProyecto");
    if (!select) return;
    
    try {
        const apiBase = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "/api/operativa";
        console.log("🔍 Consultando clientes en:", apiBase + "/clientes-lista");
        
        const res = await fetch(apiBase + "/clientes-lista", { 
            headers: typeof getHeaders === "function" ? getHeaders() : {} 
        });
        
        const json = await res.json();
        console.log("📦 Respuesta recibida del servidor:", json);
        
        select.innerHTML = '<option value="">-- Seleccionar Cliente / Consorcio --</option>';
        
        const lista = json.data || json;
        if (Array.isArray(lista) && lista.length > 0) {
            lista.forEach(c => {
                const opt = document.createElement("option");
                opt.value = c.id;
                opt.textContent = c.razon_social + (c.nit ? ' (NIT: ' + c.nit + ')' : '');
                select.appendChild(opt);
            });
            console.log("✅ Clientes cargados exitosamente en el selector.");
        } else {
            select.innerHTML += '<option value="" disabled>-- No hay clientes en la respuesta --</option>';
            console.warn("⚠️ La respuesta no trajo elementos válidos.");
        }
    } catch (err) {
        console.error("❌ Error crítico al cargar clientes:", err);
        select.innerHTML = '<option value="">-- Error al conectar --</option>';
    }
};
