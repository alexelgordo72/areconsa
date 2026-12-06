// --- MÓDULO AISLADO Y BLINDADO ---
function mostrarVistaMaestroDetalle() {
    const vista = document.getElementById("vistaMaestroDetalle");
    if (vista) {
        vista.style.display = "block";
        vista.scrollIntoView({ behavior: "smooth", block: "start" });
        cargarGrillaMaestroDetalle();
    }
}

function ocultarVistaMaestroDetalle() {
    const vista = document.getElementById("vistaMaestroDetalle");
    if (vista) vista.style.display = "none";
}

async function cargarGrillaMaestroDetalle() {
    const tbody = document.getElementById("tablaMaestroBody");
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted py-3">Cargando registros...</td></tr>';

    try {
        const fetchSafe = async (url, defVal) => {
            try {
                const res = await fetch(url, { headers: typeof getHeaders === 'function' ? getHeaders() : {} });
                return res.ok ? await res.json() : defVal;
            } catch (e) { return defVal; }
        };

        const [resRecibos, resEquipos, resEmpleados] = await Promise.all([
            fetchSafe(`${API_BASE_URL}/recibos-obra`, { data: [] }),
            fetchSafe(`${API_BASE_URL}/recursos/equipos`, []),
            fetchSafe(`${API_BASE_URL}/recursos/empleados`, [])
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

            const eqObj = equiposArr.find(e => e.id == r.equipo_id);
            const eqNombre = r.equipo_nombre || (eqObj ? (eqObj.nombre || eqObj.modelo || eqObj.placa || 'Equipo #' + r.equipo_id) : (r.equipo_id ? 'Equipo #' + r.equipo_id : 'N/A'));

            const empObj = empleadosArr.find(e => e.id == r.operador_id);
            const opNombre = r.operador_nombre || (empObj ? (empObj.nombre || empObj.nombres || empObj.apellido || 'Operador #' + r.operador_id) : (r.operador_id ? 'Operador #' + r.operador_id : 'N/A'));

            const matLimpio = String(r.material || 'N/A').replace(/^hline/, '');

            htmlRows += `
                <tr>
                    <td><b>${r.numero_recibo || '0'}</b></td>
                    <td>${r.numero_planilla ? '<span class="text-success fw-bold">' + r.numero_planilla + '</span>' : '<span class="text-muted">-</span>'}</td>
                    <td>${r.fecha ? String(r.fecha).split("T")[0] : ''}</td>
                    <td>${eqNombre}</td>
                    <td>${opNombre}</td>
                    <td>${r.proyecto_nombre || r.cliente_contratante || 'Cantera El Pacífico'}</td>
                    <td>${matLimpio}</td>
                    <td>${r.cantidad_m3 || r.cantidad || '0'} m³</td>
                    <td>${estadoBadge}</td>
                    <td class="text-center">
                        <button class="btn btn-sm btn-primary fw-bold" onclick='seleccionarReciboDetalle(${JSON.stringify(r)})'>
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
}

async function seleccionarReciboDetalle(r) {
    console.log("📥 [MAESTRO-DETALLE] Recibo a cargar:", r);
    const container = document.getElementById("formDetalleContainer");
    if (container) container.style.display = "block";

    const formObj = document.getElementById("formMaestroDetalle");
    let btnAct = document.getElementById("btnActualizarDetalle");
    let btnCons = document.getElementById("btnConsolidar");
    
    // Auto-crear botón si no existe en HTML
    if (!btnCons) {
        const btnContainer = document.querySelector("#formMaestroDetalle .col-12.d-flex.justify-content-end");
        if (btnContainer) {
            btnCons = document.createElement("button");
            btnCons.type = "button";
            btnCons.id = "btnConsolidar";
            btnCons.className = "btn btn-success btn-sm fw-bold px-3 ms-2 me-2";
            btnCons.innerHTML = '<i class="bi bi-lock-fill me-1"></i> Consolidar';
            btnCons.onclick = consolidarReciboActual;
            if (btnAct) btnContainer.insertBefore(btnCons, btnAct);
            else btnContainer.appendChild(btnCons);
        }
    }
    
    // Visualización segura de botones según el estado
    if (r.estado === 'CONCILIADO' || r.estado === 'CONSOLIDADO') {
        if (btnCons) btnCons.style.display = 'none';
        if (btnAct) {
            btnAct.innerHTML = '<i class="bi bi-unlock-fill me-1"></i> Modificar (Requiere Clave)';
            btnAct.className = 'btn btn-warning btn-sm fw-bold px-4 text-dark ms-2';
        }
        if (formObj) formObj.dataset.locked = 'true';
    } else {
        if (btnCons) btnCons.style.display = 'inline-block';
        if (btnAct) {
            btnAct.innerHTML = '<i class="bi bi-save me-1"></i> Actualizar Registro';
            btnAct.className = 'btn btn-primary btn-sm fw-bold px-4 ms-2';
        }
        if (formObj) formObj.dataset.locked = 'false';
    }

    try {
        const fetchSafe = async (url, defVal) => {
            try {
                const res = await fetch(url, { headers: typeof getHeaders === 'function' ? getHeaders() : {} });
                return res.ok ? await res.json() : defVal;
            } catch (e) { return defVal; }
        };

        const [resCatRecibos, resEquipos, resEmpleados, resCatAct] = await Promise.all([
            fetchSafe(`${API_BASE_URL}/catalogos-recibos`, {}),
            fetchSafe(`${API_BASE_URL}/recursos/equipos`, []),
            fetchSafe(`${API_BASE_URL}/recursos/empleados`, []),
            fetchSafe(`${API_BASE_URL}/catalogo-actividades`, [])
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
                    const v = typeof item === "object" ? item[valKey] : item;
                    let t = typeof item === "object" ? (item[txtKey] || item.nombre || item.nombres || item.descripcion || item.modelo || item.placa || item.codigo || v) : item;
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
        llenarSelect("md_actividad_select", actividadesArr, "id", "nombre", "Seleccionar Actividad");

        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val !== undefined && val !== null ? val : "";
        };

        const setSelectVal = (id, valToMatch, fallbackText) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            if (valToMatch === undefined || valToMatch === null || valToMatch === "") {
                sel.value = "";
                return;
            }
            let matched = false;
            const valStr = String(valToMatch).trim().toLowerCase();
            const textStr = fallbackText ? String(fallbackText).trim().toLowerCase() : valStr;

            for (let i = 0; i < sel.options.length; i++) {
                const opt = sel.options[i];
                const optVal = String(opt.value).trim().toLowerCase();
                const optText = String(opt.textContent).trim().toLowerCase();

                if (optVal === valStr || optText === valStr || optVal === textStr || optText === textStr) {
                    sel.selectedIndex = i;
                    matched = true;
                    break;
                }
            }
            if (!matched) {
                const opt = document.createElement("option");
                opt.value = valToMatch;
                opt.textContent = fallbackText || valToMatch;
                sel.appendChild(opt);
                sel.value = valToMatch;
            }
        };

        setVal("md_recibo_id", r.id || "");
        setVal("md_remision", r.numero_recibo !== undefined ? r.numero_recibo : (r.nro_remision || ""));
        
        const planVal = r.numero_planilla !== undefined && r.numero_planilla !== null ? r.numero_planilla : (r.nro_orden_compra || "");
        setVal("md_planilla", planVal);
        
        const plan = document.getElementById("md_planilla");
        if (plan) {
            plan.readOnly = false;
            plan.disabled = false;
            plan.removeAttribute("readonly");
            plan.removeAttribute("disabled");
            plan.style.pointerEvents = "auto";
            plan.style.backgroundColor = "#ffffff";
        }

        if (r.fecha) setVal("md_fecha", String(r.fecha).split("T")[0]);
        setVal("md_cantidad", r.cantidad_m3 || r.cantidad || r.horas_trabajadas || "");

        const eqObj = equiposArr.find(e => e.id == r.equipo_id);
        const eqNombre = r.equipo_nombre || (eqObj ? (eqObj.nombre || eqObj.modelo) : (r.equipo_id ? `Equipo #${r.equipo_id}` : ''));

        const empObj = empleadosArr.find(e => e.id == r.operador_id);
        const opNombre = r.operador_nombre || (empObj ? (empObj.nombre || empObj.nombres) : (r.operador_id ? `Operador #${r.operador_id}` : ''));

        const proyObj = proyectosArr.find(p => p.id == r.proyecto_id);
        const proyNombre = r.proyecto_nombre || (proyObj ? proyObj.nombre : (r.cliente_contratante || "Proyecto Desconocido"));

        let matLimpio = String(r.material || '').replace(/^hline/, '');

        setSelectVal("md_equipo_select", r.equipo_id || r.equipo, eqNombre);
        setSelectVal("md_operador_select", r.operador_id || r.operador, opNombre);
        setSelectVal("md_proyecto_select", r.proyecto_id || r.proyecto, proyNombre);
        
        setSelectVal("md_proveedor_select", r.cliente_contratante || r.proveedor_id || r.proveedor, r.cliente_contratante || r.proveedor);
        setSelectVal("md_material_select", matLimpio || r.material_id, matLimpio);
        setSelectVal("md_actividad_select", r.tipo_actividad || r.actividad_obra_id, r.tipo_actividad);

        container.scrollIntoView({ behavior: "smooth", block: "nearest" });

    } catch (err) {
        console.error("Error al preparar formulario detalle:", err);
        alert("No se pudieron cargar los catálogos para el detalle.");
    }
}

async function guardarEdicionMaestroDetalle(e) {
    if(e) e.preventDefault();
    const id = document.getElementById("md_recibo_id").value;
    if (!id) return alert("No hay un recibo seleccionado para actualizar.");

    let clave = "";
    const formObj = document.getElementById("formMaestroDetalle");
    if (formObj && formObj.dataset.locked === 'true') {
        clave = prompt("🔒 REGISTRO CONSOLIDADO:\nEste registro está bloqueado. Ingrese la clave de administrador para forzar la modificación:");
        if (!clave) return;
    }

    const payload = {
        clave_admin: clave,
        numero_recibo: document.getElementById("md_remision").value,
        numero_planilla: document.getElementById("md_planilla").value,
        fecha: document.getElementById("md_fecha").value,
        cantidad_m3: document.getElementById("md_cantidad").value,
        equipo_id: document.getElementById("md_equipo_select").value || null,
        operador_id: document.getElementById("md_operador_select").value || null,
        proyecto_id: document.getElementById("md_proyecto_select").value || null,
        cliente_contratante: document.getElementById("md_proveedor_select").value || '',
        material: document.getElementById("md_material_select").value || '',
        tipo_actividad: document.getElementById("md_actividad_select").value || ''
    };

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                ...(typeof getHeaders === 'function' ? getHeaders() : {})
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
}

async function consolidarReciboActual() {
    const id = document.getElementById("md_recibo_id").value;
    if (!id) return alert("Seleccione un recibo primero.");
    
    if (!confirm("¿Está seguro de consolidar este recibo? Una vez consolidado, solo los administradores podrán modificarlo.")) return;

    try {
        const res = await fetch(`${API_BASE_URL}/recibos-obra/${id}/consolidar`, {
            method: "PUT",
            headers: typeof getHeaders === 'function' ? getHeaders() : {}
        });
        const data = await res.json();
        if (res.ok) {
            alert("🔒 ¡Recibo consolidado y bloqueado exitosamente!");
            document.getElementById("formDetalleContainer").style.display = "none";
            cargarGrillaMaestroDetalle();
        } else {
            alert("Error: " + (data.message || "No se pudo consolidar"));
        }
    } catch (e) {
        console.error(e);
        alert("Error de conexión al consolidar.");
    }
}
