/* =============================================
   KIAI TRANSPORTE - Lógica de Sistema Completa
   ============================================= */

// 1. BASE DE DATOS Y ESTADO (PERSISTENCIA)
let db_usuarios = JSON.parse(localStorage.getItem('kiai_users')) || [];

// PERSISTENCIA DE DATOS OPERATIVOS
let VIAJEROS_DATOS = JSON.parse(localStorage.getItem('kiai_viajeros')) || [
    { nombre: "Juan Pérez", cedula: "10203040", celular: "3101234567", destino: "Medellín", valor: 85000 },
    { nombre: "María López", cedula: "52888999", celular: "3159876543", destino: "Pasto", valor: 62000 }
];

let VEHICULOS_DATOS = JSON.parse(localStorage.getItem('kiai_vehiculos')) || [
    { placa: "SAK315", modelo: "2024", estado: "Autorizado" },
    { placa: "SKL041", modelo: "2022", estado: "Autorizado" }
];

let CONDUCTORES_DATOS = JSON.parse(localStorage.getItem('kiai_conductores')) || [
    { nombre: "Carlos Mario Restrepo", cedula: "1000089212", placa: "SAK315", estado: "Vigente" },
    { nombre: "Andrés Felipe Jaramillo", cedula: "1000101300", placa: "SKL041", estado: "Vigente" }
];

let DESPACHOS_DATOS = JSON.parse(localStorage.getItem('kiai_despachos')) || [];

// NUEVA PERSISTENCIA: HISTORIAL MENSUAL
let HISTORIAL_MENSUAL = JSON.parse(localStorage.getItem('kiai_historial')) || {};

const DATA_SISTEMA = {
    proveedor: "KIAI SAS",
    nit: "901337751",
    pass: "Proveedor15+",
    vigilado_nit: "809006245",
    placas: ["SAK315", "SKL041", "SAK624", "SMR018"],
    conductores: ["1000089212", "1000101300", "1000116622", "1000119750"],
    token: "21bfa0b6-c9ad-4735-930b-fa2ee84a5149"
};

const USUARIO_MAESTRO = { 
    nit: DATA_SISTEMA.nit, 
    pass: DATA_SISTEMA.pass, 
    rol: "admin",
    cel: "3000000000" 
};

// Inicializar usuario maestro si la DB está vacía
if(db_usuarios.length === 0) { 
    db_usuarios.push(USUARIO_MAESTRO); 
    localStorage.setItem('kiai_users', JSON.stringify(db_usuarios)); 
}

// Perfil seleccionado globalmente (Admin por defecto)
let perfilSeleccionado = 'admin';

window.seleccionarPerfil = function(rol) {
    perfilSeleccionado = rol;
    document.querySelectorAll('.role-option').forEach(opt => opt.classList.remove('active'));
    document.getElementById(`opt-${rol}`).classList.add('active');
};

// =============================================
// LÓGICA DE CIERRE AUTOMÁTICO (EL "CENTINELA")
// =============================================
const fechaHoy = new Date();
const mesActualKey = `${fechaHoy.getFullYear()}-${(fechaHoy.getMonth() + 1).toString().padStart(2, '0')}`;

function verificarCierreMensualAutomatico() {
    const ultimoMesActivo = localStorage.getItem('kiai_ultimo_mes_activo');

    if (ultimoMesActivo && ultimoMesActivo !== mesActualKey) {
        HISTORIAL_MENSUAL[ultimoMesActivo] = {
            tiquetes: VIAJEROS_DATOS.length,
            vehiculos: VEHICULOS_DATOS.length,
            conductores: CONDUCTORES_DATOS.length
        };
        localStorage.setItem('kiai_historial', JSON.stringify(HISTORIAL_MENSUAL));

        VIAJEROS_DATOS = [];
        VEHICULOS_DATOS = [];
        CONDUCTORES_DATOS = [];
        DESPACHOS_DATOS = [];

        localStorage.setItem('kiai_viajeros', JSON.stringify([]));
        localStorage.setItem('kiai_vehiculos', JSON.stringify([]));
        localStorage.setItem('kiai_conductores', JSON.stringify([]));
        localStorage.setItem('kiai_despachos', JSON.stringify([]));
    }
    localStorage.setItem('kiai_ultimo_mes_activo', mesActualKey);
}
verificarCierreMensualAutomatico();

// 2. CONFIGURACIÓN DE MÓDULOS (MENÚ) - ¡TODOS MANTENIDOS!
const CONFIG_MENU = [
    { id: 'inicio', nombre: 'Inicio', icono: 'ph-house', sub: [{ n: 'Dashboard', d: 'Vista general del sistema.' }] },
    { id: 'usuarios', nombre: 'Usuarios', icono: 'ph-users-three', sub: [{ n: 'Gestión de Pasajeros', d: 'Administración de tiquetes.' }, { n: 'Roles', d: 'Permisos del sistema.' }] },
    { id: 'despachos', nombre: 'Despachos', icono: 'ph-paper-plane-tilt', sub: [{ n: 'Gestión de Despachos', d: 'Salidas de vehículos.' }, { n: 'Vehículos', d: 'Placas SICOV.' }, { n: 'Conductores', d: 'Licencias.' }] },
    { id: 'novedades', nombre: 'Novedades', icono: 'ph-warning-circle', sub: [{ n: 'Novedad Tipo 1', d: 'Reportes operativos.' }, { n: 'Novedad Tipo 2', d: 'Contingencias.' }] },
    { id: 'mantenimiento', nombre: 'Mantenimiento', icono: 'ph-wrench', sub: [{ n: 'Preventivo', d: 'Revisiones.' }, { n: 'Protocolo Alistamiento', d: 'Revisión diaria.' }] },
    { id: 'parametricas', nombre: 'Paramétricas', icono: 'ph-list-numbers', sub: [{ n: 'Terminales', d: 'Lista nacional.' }, { n: 'Rutas', d: 'Trayectos.' }] }
];

// 3. LÓGICA DE INTERFAZ Y NAVEGACIÓN
window.cargarMenu = function() {
    const nav = document.getElementById('sidebar-nav');
    if(!nav) return;

    // Obtener el rol actual de la sesión
    const rolActual = document.getElementById('display-rol').innerText.toLowerCase();

    nav.innerHTML = CONFIG_MENU.map(mod => {
        // Si es despachador, ocultamos módulos que no son de Ventas y Despachos
        if (rolActual === 'despachador' && (mod.id === 'novedades' || mod.id === 'mantenimiento' || mod.id === 'parametricas')) {
            return '';
        }

        return `
            <div class="nav-group" id="group-${mod.id}">
                <div class="nav-item-main" onclick="toggleAcordeon('${mod.id}')">
                    <i class="ph ${mod.icono}"></i>
                    <span>${mod.nombre}</span>
                    <i class="ph ph-caret-down arrow-icon"></i>
                </div>
                <ul class="sub-menu">
                    ${mod.sub.map(s => {
                        // Despachador no puede ver el submenú de Roles
                        if (rolActual === 'despachador' && s.n === 'Roles') return '';
                        return `<li class="sub-item" onclick="verSubmodulo('${mod.id}', '${s.n}')">${s.n}</li>`;
                    }).join('')}
                </ul>
            </div>
        `;
    }).join('');
};

window.toggleAcordeon = function(id) {
    document.querySelectorAll('.nav-group').forEach(g => {
        if(g.id === `group-${id}`) g.classList.toggle('open');
        else g.classList.remove('open');
    });
};

window.verSubmodulo = function(modId, subNombre, vieneDelDashboard = false) {
    const titleElem = document.getElementById('view-title');
    if(titleElem) {
        if(vieneDelDashboard) {
            titleElem.innerHTML = `<div style="display: flex; align-items: center; gap: 15px;">
                <i class="ph ph-arrow-left" onclick="verSubmodulo('inicio', 'Dashboard')" style="cursor: pointer; background: #f0f0f0; padding: 8px; border-radius: 50%; color: #EF7B18;"></i>
                <span>${subNombre}</span></div>`;
        } else { titleElem.innerText = subNombre; }
    }

    let htmlContent = "";

    if (subNombre === 'Dashboard') {
        htmlContent = `
            <div id="stats-container" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
                ${renderCards(VIAJEROS_DATOS.length, VEHICULOS_DATOS.length, CONDUCTORES_DATOS.length)}
            </div>`;
    } 
    else if (subNombre === 'Gestión de Pasajeros') {
        htmlContent = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin:0;">Pasajeros con Tiquetes</h3>
                    <button onclick="abrirModalGeneral('modal-pasajero')" style="background: #EF7B18; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold;">+ Nuevo Tiquete</button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 12px; text-align: left;">Nombre</th>
                                <th style="padding: 12px; text-align: left;">Cédula</th>
                                <th style="padding: 12px; text-align: left;">Celular</th>
                                <th style="padding: 12px; text-align: left;">Destino</th>
                                <th style="padding: 12px; text-align: left;">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${VIAJEROS_DATOS.map(v => `
                                <tr style="border-bottom: 1px solid #edf2f7;">
                                    <td style="padding: 12px; font-weight: 500;">${v.nombre}</td>
                                    <td style="padding: 12px;">${v.cedula}</td>
                                    <td style="padding: 12px;">${v.celular}</td>
                                    <td style="padding: 12px;"><span style="background:#e0f2fe; color:#0369a1; padding:4px 8px; border-radius:15px; font-size:0.8rem;">${v.destino}</span></td>
                                    <td style="padding: 12px; font-weight: 700; color: #16a34a;">$${v.valor.toLocaleString()}</td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } 
    else if (subNombre === 'Roles') {
    // Verificamos si es Administrador
    const esAdminUI = document.getElementById('display-rol').innerText === "Administrador";
    
    htmlContent = `
        <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
                <h3 style="margin:0;">Gestión de Roles y Accesos</h3>
                
                <div style="display: flex; gap: 10px;">
                    <button onclick="descargarRespaldoCompleto()" 
                            title="Descargar copia de seguridad"
                            style="background: #16a34a; color: white; border: none; padding: 10px 15px; border-radius: 8px; cursor: pointer; font-weight: bold; display: flex; align-items: center; gap: 8px;">
                            <i class="ph ph-download-simple" style="font-size: 1.2rem;"></i> Backup
                    </button>

                    <button onclick="document.getElementById('input-importar').click()" 
                            title="Subir copia de seguridad"
                            style="background: #0284c7; color: white; border: none; padding: 10px 15px; border-radius: 8px; cursor: pointer; font-weight: bold; display: flex; align-items: center; gap: 8px;">
                            <i class="ph ph-upload-simple" style="font-size: 1.2rem;"></i> Importar
                    </button>
                    <input type="file" id="input-importar" style="display:none" onchange="subirRespaldoSistema(event)" accept=".json">

                    <button onclick="abrirModalGeneral('modal-nuevo-trabajador')" 
                            style="background: #EF7B18; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold;">
                            + Nuevo Trabajador
                    </button>
                </div>
            </div>

            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                            <th style="padding: 12px; text-align: left;">USUARIO / NIT</th>
                            <th style="padding: 12px; text-align: left;">CONTRASEÑA</th>
                            <th style="padding: 12px; text-align: left;">ROL</th>
                            <th style="padding: 12px; text-align: left;">ACCIONES / ELIMINAR</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${db_usuarios.map(u => `
                            <tr style="border-bottom: 1px solid #edf2f7;">
                                <td style="padding: 12px; font-weight: 600;">${u.nit}</td>
                                <td style="padding: 12px; color: #64748b; font-family: monospace;">${u.pass}</td>
                                <td style="padding: 12px;">
                                    <span style="background:${u.rol==='admin'?'#fef3c7':'#e0f2fe'}; color:${u.rol==='admin'?'#92400e':'#0369a1'}; padding:4px 10px; border-radius:12px; font-size:0.75rem; font-weight:bold; text-transform: uppercase;">
                                        ${u.rol || 'despachador'}
                                    </span>
                                </td>
                                <td style="padding: 12px;">
                                    ${(u.nit !== DATA_SISTEMA.nit) ? `
                                        <button onclick="editarUsuario('${u.nit}')" title="Cambiar Contraseña" style="background:none; border:none; color:#EF7B18; cursor:pointer; font-size:1.2rem; margin-right:15px;">
                                            <i class="ph ph-key"></i>
                                        </button>
                                        <button onclick="eliminarUsuario('${u.nit}')" title="Eliminar Usuario" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:1.2rem;">
                                            <i class="ph ph-trash"></i>
                                        </button>
                                    ` : '<span style="color:gray; font-size:0.8rem;">Propietario (Protegido)</span>'}
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;

}
    else if (subNombre === 'Conductores') {
        htmlContent = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin:0;">Personal de Conducción</h3>
                    <button onclick="abrirModalGeneral('modal-conductor')" style="background: #EF7B18; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold;">+ Nuevo Conductor</button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 12px; text-align: left;">Nombre</th>
                                <th style="padding: 12px; text-align: left;">Cédula</th>
                                <th style="padding: 12px; text-align: left;">Placa Asignada</th>
                                <th style="padding: 12px; text-align: left;">Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${CONDUCTORES_DATOS.map(cond => `
                                <tr style="border-bottom: 1px solid #edf2f7;">
                                    <td style="padding: 12px; font-weight: 500;">${cond.nombre}</td>
                                    <td style="padding: 12px;">${cond.cedula}</td>
                                    <td style="padding: 12px; font-weight: bold; color: #EF7B18;">${cond.placa || 'N/A'}</td>
                                    <td style="padding: 12px;"><span style="background:#DCFCE7; color:#15803D; padding:4px 12px; border-radius:15px; font-size:0.8rem; font-weight:700;">${cond.estado}</span></td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    }
    
    const container = document.getElementById('view-container');
    if(container) container.innerHTML = htmlContent;
};

// 4. MODALES Y PERSISTENCIA

window.abrirModalGeneral = function(id) {
    document.getElementById(id).classList.remove('hidden');
};

window.cerrarModalGeneral = function(id) {
    document.getElementById(id).classList.add('hidden');
};

// Funciones de Administrador: Editar y Eliminar
window.eliminarUsuario = function(nit) {
    if(confirm(`¿Está seguro de eliminar al usuario con NIT ${nit}?`)) {
        db_usuarios = db_usuarios.filter(u => u.nit !== nit);
        localStorage.setItem('kiai_users', JSON.stringify(db_usuarios));
        verSubmodulo('usuarios', 'Roles');
    }
};

// Función para cambiar contraseña con seguridad de WhatsApp
window.editarUsuario = function(nit) {
    const user = db_usuarios.find(u => u.nit === nit);
    if (!user) return;

    const passActual = prompt("SEGURIDAD: Ingrese la contraseña ACTUAL para autorizar:");
    if (passActual !== user.pass) return alert("❌ Contraseña incorrecta.");

    const nuevaPass = prompt("Ingrese la NUEVA contraseña:");
    if (nuevaPass && nuevaPass.length >= 6) {
        user.pass = nuevaPass;
        localStorage.setItem('kiai_users', JSON.stringify(db_usuarios));
        
        // Notificación WhatsApp (Pon tu número real aquí)
        const mensaje = `ALERTA KIAI: Se cambió la clave de ${nit} a: ${nuevaPass}`;
        window.open(`https://wa.me/573000000000?text=${encodeURIComponent(mensaje)}`, '_blank');
        
        alert("✅ Actualizado. Se notificó por WhatsApp.");
        verSubmodulo('usuarios', 'Roles');
    }
};

// Función para descargar el Backup
window.descargarRespaldoCompleto = function() {
    const data = {
        usuarios: db_usuarios,
        viajeros: JSON.parse(localStorage.getItem('kiai_viajeros')) || [],
        fecha: new Date().toLocaleString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "RESPALDO_KIAI.json";
    a.click();
    alert("✅ Copia de seguridad guardada.");
};

window.guardarPasajeroNuevo = function() {
    const nom = document.getElementById('ps-nombre').value;
    const ced = document.getElementById('ps-cedula').value;
    const cel = document.getElementById('ps-celular').value;
    const des = document.getElementById('ps-destino').value;
    const val = document.getElementById('ps-valor').value;

    if(!nom || !ced || !val) return alert("Por favor complete los datos obligatorios");

    VIAJEROS_DATOS.unshift({
        nombre: nom,
        cedula: ced,
        celular: cel || "N/A",
        destino: des || "General",
        valor: parseInt(val.replace(/\D/g,''))
    });

    localStorage.setItem('kiai_viajeros', JSON.stringify(VIAJEROS_DATOS));
    cerrarModalGeneral('modal-pasajero');
    verSubmodulo('usuarios', 'Gestión de Pasajeros');
};

window.guardarConductorNuevo = function() {
    const nom = document.getElementById('cd-nombre').value;
    const ced = document.getElementById('cd-cedula').value;
    const pla = document.getElementById('cd-placa').value;
    const est = document.getElementById('cd-estado').checked;

    if(!nom || !ced) return alert("Nombre y Cédula son obligatorios");

    CONDUCTORES_DATOS.unshift({
        nombre: nom,
        cedula: ced,
        placa: pla.toUpperCase(),
        estado: est ? "Vigente" : "Inactivo"
    });

    localStorage.setItem('kiai_conductores', JSON.stringify(CONDUCTORES_DATOS));
    cerrarModalGeneral('modal-conductor');
    verSubmodulo('despachos', 'Conductores');
};

window.guardarTrabajadorNuevo = function() {
    const nit = document.getElementById('reg-nit').value.trim();
    const pass = document.getElementById('reg-pass').value.trim();
    const rol = document.getElementById('reg-rol').value;

    if(!nit || !pass) return alert("El NIT y la Contraseña son obligatorios para el trabajador");
    if(db_usuarios.some(u => u.nit === nit)) return alert("Este usuario ya existe en el sistema");

    db_usuarios.push({ nit: nit, pass: pass, rol: rol });
    localStorage.setItem('kiai_users', JSON.stringify(db_usuarios));
    alert("Trabajador registrado correctamente");
    
    cerrarModalGeneral('modal-nuevo-trabajador');
    verSubmodulo('usuarios', 'Roles');
};

// 5. LOGIN Y PERFIL

window.intentarLogin = function() {
    const nitIn = document.getElementById('login-nit').value.trim();
    const passIn = document.getElementById('login-pass').value.trim();
    
    // Busca el usuario
    let user = db_usuarios.find(u => u.nit === nitIn && u.pass === passIn);
    
    if(!user) return alert("Credenciales incorrectas");

    // SI EL USUARIO ES VIEJO Y NO TIENE ROL, LE PONEMOS 'admin'
    if (!user.rol) {
        user.rol = 'admin'; 
        localStorage.setItem('kiai_users', JSON.stringify(db_usuarios));
    }

    // AHORA SÍ VALIDAMOS CONTRA EL PERFIL SELECCIONADO
    if (user.rol !== perfilSeleccionado) {
        alert("Acceso Denegado");
        return;
    }

    // SI TODO BIEN, ENTRA AL SISTEMA
    document.getElementById('display-nit').innerText = "NIT: " + nitIn;
    document.getElementById('display-rol').innerText = user.rol === 'admin' ? "Administrador" : "Despachador";
    
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    cargarMenu();
    verSubmodulo('inicio', 'Dashboard');
};

window.borrarFoto = function() {
    const visor = document.getElementById('user-photo');
    const avatarDefault = "https://ui-avatars.com/api/?name=Admin+Kiai&background=EF7B18&color=fff";
    if (confirm("¿Deseas eliminar la foto de perfil?")) {
        visor.src = avatarDefault;
        localStorage.removeItem('kiai_foto_perfil');
    }
};

window.cambiarFotoPerfil = function() {
    document.getElementById('upload-photo').click();
};

window.actualizarFotoPerfil = function(event) {
    const archivo = event.target.files[0];
    const visor = document.getElementById('user-photo');
    if (archivo && visor) {
        const reader = new FileReader();
        reader.onload = function(e) {
            visor.src = e.target.result;
            localStorage.setItem('kiai_foto_perfil', e.target.result);
        };
        reader.readAsDataURL(archivo);
    }
};

function renderCards(t, v, c) {
    return `
        <div class="card" onclick="verSubmodulo('despachos', 'Vehículos', true)" style="text-align: center; cursor: pointer;">
            <h3>Vehículos</h3>
            <p style="font-size: 2.5rem; font-weight: 900; color: #EF7B18;">${v}</p>
        </div>
        <div class="card" onclick="verSubmodulo('despachos', 'Conductores', true)" style="text-align: center; cursor: pointer;">
            <h3>Conductores</h3>
            <p style="font-size: 2.5rem; font-weight: 900; color: #EF7B18;">${c}</p>
        </div>
        <div class="card" onclick="verSubmodulo('usuarios', 'Gestión de Pasajeros', true)" style="text-align: center; cursor: pointer;">
            <h3>Tiquetes</h3>
            <p style="font-size: 2.5rem; font-weight: 900; color: #EF7B18;">${t}</p>
        </div>`;
}

window.logout = function() { location.reload(); };

window.addEventListener('DOMContentLoaded', () => {
    const fotoGuardada = localStorage.getItem('kiai_foto_perfil');
    if (fotoGuardada) document.getElementById('user-photo').src = fotoGuardada;
});
/* =============================================
   FUNCIONES DE SEGURIDAD Y RESPALDO (BACKUP)
   ============================================= */

// 1. Función para descargar toda la información del sistema
window.descargarRespaldoCompleto = function() {
    const dataAgrupada = {
        usuarios: JSON.parse(localStorage.getItem('kiai_users')) || [],
        viajeros: JSON.parse(localStorage.getItem('kiai_viajeros')) || [],
        vehiculos: JSON.parse(localStorage.getItem('kiai_vehiculos')) || [],
        conductores: JSON.parse(localStorage.getItem('kiai_conductores')) || [],
        historial: JSON.parse(localStorage.getItem('kiai_historial')) || {},
        fecha_respaldo: new Date().toLocaleString()
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataAgrupada, null, 2));
    const linkDescarga = document.createElement('a');
    linkDescarga.setAttribute("href", dataStr);
    linkDescarga.setAttribute("download", "KIAI_RESPALDO_" + new Date().toLocaleDateString().replace(/\//g, '-') + ".json");
    document.body.appendChild(linkDescarga);
    linkDescarga.click();
    linkDescarga.remove();
    
    alert("✅ Respaldo descargado. Guárdelo en una USB antes de entregar el cargo.");
};

// 2. Función para subir el archivo de respaldo (Restaurar)
window.subirRespaldoSistema = function(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            // Guardamos todo de nuevo en el LocalStorage
            if(data.usuarios) localStorage.setItem('kiai_users', JSON.stringify(data.usuarios));
            if(data.viajeros) localStorage.setItem('kiai_viajeros', JSON.stringify(data.viajeros));
            if(data.vehiculos) localStorage.setItem('kiai_vehiculos', JSON.stringify(data.vehiculos));
            if(data.conductores) localStorage.setItem('kiai_conductores', JSON.stringify(data.conductores));
            
            alert("✅ ¡Información restaurada con éxito! El sistema se reiniciará.");
            location.reload();
        } catch (error) {
            alert("❌ Error: El archivo no es un respaldo válido de KIAI.");
        }
    };
    reader.readAsText(archivo);
};