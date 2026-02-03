// 1. CONFIGURACIÓN
const firebaseConfig = {
    apiKey: "AIzaSyAhXaNnucSYRb_KPgpyZ7gs2EeC4AxcxZg",
    authDomain: "miinventario-fdbb3.firebaseapp.com",
    projectId: "miinventario-fdbb3",
    storageBucket: "miinventario-fdbb3.firebasestorage.app",
    messagingSenderId: "554112326099",
    appId: "1:554112326099:web:62bc0bc52d7bc548dbb726"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// VARIABLE GLOBAL PARA EL ROL
window.rolActual = "";

// 2. CARGA INICIAL (CON BLOQUEO DE COLOR Y PANTALLAS)
document.addEventListener('DOMContentLoaded', () => {
    auth.onAuthStateChanged((user) => {
        if (user) {
            db.collection("usuarios").doc(user.uid).get().then((doc) => {
                const badge = document.getElementById('user-role');
                const navAñadir = document.getElementById('btn-nav-añadir');
                const navIngreso = document.getElementById('btn-nav-ingreso');
                const btnExcel = document.querySelector('.btn-excel');

                if (doc.exists) {
                    const data = doc.data();
                    window.rolActual = data.rol; // "Trabajador" o "Admin"

                    document.getElementById('user-display').innerText = data.nombre;
                    badge.innerText = window.rolActual;

                    if (window.rolActual === "Trabajador") {
                        // COLOR GRIS PARA TRABAJADOR
                        badge.className = "admin-badge badge-trabajador";

                        // BLOQUEO TOTAL DE BOTONES
                        if (navAñadir) navAñadir.style.setProperty('display', 'none', 'important');
                        if (navIngreso) navIngreso.style.setProperty('display', 'none', 'important');
                        if (btnExcel) btnExcel.style.display = 'none';

                        // SI INTENTA ENTRAR A SECCIONES PROHIBIDAS, MANDAR A VENTAS
                        const secAnadir = document.getElementById('sec-añadir');
                        const secIngreso = document.getElementById('sec-ingreso');
                        if ((secAnadir && secAnadir.style.display === 'block') || (secIngreso && secIngreso.style.display === 'block')) {
                            mostrarSeccion('ventas');
                        }
                    } else {
                        // COLOR VERDE PARA ADMIN (COMO EN LA APP)
                        badge.className = "admin-badge badge-admin";
                        
                        // MOSTRAR TODO AL ADMIN
                        if (navAñadir) navAñadir.style.display = 'flex';
                        if (navIngreso) navIngreso.style.display = 'flex';
                        if (btnExcel) btnExcel.style.display = 'block';
                    }
                }
                cargarProductos(); // Carga inicial de datos
            });
        } else {
            window.location.href = "login.html";
        }
    });
});

// 3. NAVEGACIÓN
window.mostrarSeccion = function(id) {
    // Protección extra: si es trabajador y quiere entrar a añadir o ingreso, no dejar
    if (window.rolActual === "Trabajador" && (id === 'añadir' || id === 'ingreso')) {
        return; 
    }

    document.querySelectorAll('.seccion-app').forEach(s => s.style.display = 'none');
    const seccionSeleccionada = document.getElementById('sec-' + id);
    if (seccionSeleccionada) seccionSeleccionada.style.display = 'block';

    if (id === 'inv') cargarProductos();
    if (id === 'ingreso') cargarIngreso();
    if (id === 'ventas') cargarVentas();
    if (id === 'historial') cargarHistorial();

    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    // Marcar como activo el botón clicado
    const btnActivo = document.querySelector(`[onclick="mostrarSeccion('${id}')"]`);
    if (btnActivo) btnActivo.classList.add('active');
}

// 4. INVENTARIO (CON FILTRO DE BOTONES SEGÚN ROL)
window.guardarProducto = function() {
    const nombre = document.getElementById('prod-nombre').value;
    const precio = document.getElementById('prod-precio').value;
    const stock = document.getElementById('prod-stock').value;
    if (nombre === "" || precio === "" || stock === "") return alert("Completa todo");

    db.collection("productos").add({
        nombre: nombre,
        precio: parseFloat(precio),
        stock: parseInt(stock),
        fechaCreacion: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        alert("¡Guardado!");
        document.getElementById('prod-nombre').value = "";
        document.getElementById('prod-precio').value = "";
        document.getElementById('prod-stock').value = "";
    });
}

window.cargarProductos = function() {
    const lista = document.getElementById('lista-productos');
    if (!lista) return;

    db.collection("productos").onSnapshot((snapshot) => {
        lista.innerHTML = ""; 
        snapshot.forEach((doc) => {
            const p = doc.data();
            const precio = p.precio ? parseFloat(p.precio).toFixed(2) : "0.00";
            
            let botonesHtml = "";
            if (window.rolActual !== "Trabajador") {
                botonesHtml = `
                    <img src="https://cdn-icons-png.flaticon.com/512/1159/1159633.png" 
                         onclick="abrirModalEditar('${doc.id}', '${p.nombre}', ${p.precio}, ${p.stock})" 
                         style="width: 20px; margin-right: 15px; cursor:pointer;">
                    <img src="https://cdn-icons-png.flaticon.com/512/1214/1214428.png" 
                         onclick="borrarProducto('${doc.id}')" 
                         style="width: 20px; cursor:pointer;">`;
            }

            lista.innerHTML += `
                <div class="item-producto">
                    <div class="item-info">
                        <h4>${p.nombre || 'Sin nombre'}</h4>
                        <p>S/ ${precio} | Stock: ${p.stock || 0}</p>
                    </div>
                    <div class="item-actions">
                        ${botonesHtml}
                    </div>
                </div>`;
        });
    });
}

// 5. INGRESO
window.cargarIngreso = function() {
    const lista = document.getElementById('lista-ingreso');
    if (!lista) return;
    db.collection("productos").orderBy("nombre", "asc").onSnapshot((snapshot) => {
        lista.innerHTML = ""; 
        snapshot.forEach((doc) => {
            const p = doc.data();
            lista.innerHTML += `
                <div class="item-producto item-ingreso">
                    <div class="item-info"><h4>${p.nombre}</h4><p>Stock: ${p.stock}</p></div>
                    <div class="plus-circle" onclick="abrirModalIngreso('${doc.id}', '${p.nombre}', ${p.stock})" style="cursor:pointer;">+</div>
                </div>`;
        });
    });
}

// 6. VENTAS Y CALCULADORA
window.cargarVentas = function() {
    const lista = document.getElementById('lista-ventas');
    if (!lista) return;
    db.collection("productos").where("stock", ">", 0).onSnapshot((snapshot) => {
        lista.innerHTML = ""; 
        snapshot.forEach((doc) => {
            const p = doc.data();
            lista.innerHTML += `
                <div class="item-producto item-venta" onclick="abrirModalVenta('${doc.id}', '${p.nombre}', ${p.precio}, ${p.stock})" style="cursor:pointer;">
                    <div class="item-info"><h4>${p.nombre}</h4><p>S/ ${p.precio.toFixed(2)}</p></div>
                    <div class="item-stock" style="background:#e8f5e9; color:#2e7d32; padding:5px; border-radius:8px;">${p.stock} uds</div>
                </div>`;
        });
    });
}

window.abrirModalVenta = function(id, nombre, precio, stock) {
    document.getElementById('venta-id').value = id;
    document.getElementById('venta-nombre-label').innerText = nombre;
    document.getElementById('venta-precio-label').innerText = "S/ " + precio.toFixed(2);
    document.getElementById('venta-stock-label').innerText = "Stock: " + stock;
    document.getElementById('venta-precio-unitario').value = precio;
    document.getElementById('venta-stock-actual').value = stock;
    document.getElementById('venta-cantidad').value = "";
    document.getElementById('venta-pago').value = "";
    document.getElementById('vuelto-display').innerHTML = ""; 
    const btn = document.getElementById('btn-confirmar-venta');
    btn.disabled = true;
    btn.style.background = "#ccc";
    document.getElementById('modal-venta').style.display = 'flex';
}

window.calcularVuelto = function() {
    const precio = parseFloat(document.getElementById('venta-precio-unitario').value);
    const cant = parseInt(document.getElementById('venta-cantidad').value);
    const pago = parseFloat(document.getElementById('venta-pago').value);
    const stock = parseInt(document.getElementById('venta-stock-actual').value);
    const btn = document.getElementById('btn-confirmar-venta');
    const display = document.getElementById('vuelto-display');

    if (!isNaN(cant) && cant > 0) {
        if (cant > stock) {
            display.innerHTML = `<span style="color: #d32f2f;">Excede stock</span>`;
            btn.disabled = true;
            btn.style.background = "#ccc";
            return;
        }
        const total = precio * cant;
        let mensaje = `<div style="font-size: 1.1rem; margin-bottom: 5px;">Total: <b>S/ ${total.toFixed(2)}</b></div>`;
        if (!isNaN(pago)) {
            const vuelto = pago - total;
            if (vuelto >= 0) {
                mensaje += `<div style="color: #2e7d32;">Vuelto: S/ ${vuelto.toFixed(2)}</div>`;
                btn.disabled = false;
                btn.style.background = "black";
            } else {
                mensaje += `<div style="color: #d32f2f;">Faltan: S/ ${Math.abs(vuelto).toFixed(2)}</div>`;
                btn.disabled = true;
                btn.style.background = "#ccc";
            }
        }
        display.innerHTML = mensaje;
    } else {
        display.innerHTML = "";
        btn.disabled = true;
        btn.style.background = "#ccc";
    }
}

window.procesarVenta = function() {
    const id = document.getElementById('venta-id').value;
    const nombreProd = document.getElementById('venta-nombre-label').innerText;
    const stockActual = parseInt(document.getElementById('venta-stock-actual').value) || 0;
    const cant = parseInt(document.getElementById('venta-cantidad').value) || 0;
    const precioUnitario = parseFloat(document.getElementById('venta-precio-unitario').value) || 0;
    const pagoCon = parseFloat(document.getElementById('venta-pago').value) || 0;
    
    const totalVenta = precioUnitario * cant;
    const vuelto = pagoCon - totalVenta;

    if (!id || cant <= 0) return alert("Cantidad no válida");

    const btn = document.getElementById('btn-confirmar-venta');
    btn.disabled = true;
    btn.innerText = "Guardando...";

    const ahora = new Date();
    const dia = String(ahora.getDate()).padStart(2, '0');
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const anio = ahora.getFullYear();
    const hora = String(ahora.getHours()).padStart(2, '0');
    const min = String(ahora.getMinutes()).padStart(2, '0');
    const fechaLimpia = `${dia}/${mes}/${anio} ${hora}:${min}`;

    db.collection("usuarios").doc(auth.currentUser.uid).get().then((userDoc) => {
        const nombreVendedor = userDoc.exists ? userDoc.data().nombre : "Vendedor";

        return db.collection("productos").doc(id).update({ 
            stock: stockActual - cant 
        }).then(() => {
            return db.collection("ventas").add({
                productoNombre: nombreProd, 
                cantidad: cant,
                total: totalVenta,
                pagoCon: pagoCon,
                vuelto: vuelto,
                vendedor: nombreVendedor, 
                fecha: fechaLimpia 
            });
        });
    }).then(() => { 
        alert("¡Venta registrada!");
        cerrarModalVenta(); 
        btn.disabled = false;
        btn.innerText = "Confirmar Venta";
    }).catch((error) => {
        console.error("Error:", error);
        btn.disabled = false;
        btn.innerText = "Confirmar Venta";
    });
}

// 7. HISTORIAL
window.cargarHistorial = function() {
    db.collection("ventas").orderBy("fecha", "desc").limit(30).onSnapshot((snapshot) => {
        const contenedor = document.getElementById('contenedor-reportes');
        if (!contenedor) return;
        contenedor.innerHTML = "";
        let fechaUltimaCargada = ""; 

        snapshot.forEach((doc) => {
            const v = doc.data();
            if (!v.fecha) return;
            const diaVenta = v.fecha.substring(0, 10);

            if (diaVenta !== fechaUltimaCargada) {
                fechaUltimaCargada = diaVenta;
                contenedor.innerHTML += `
                    <div class="separador-fecha" style="background: black; color: white; padding: 10px; font-weight: bold; border-radius: 8px; margin: 20px 0 10px 0; text-align: center;">
                        DÍA: ${diaVenta}
                    </div>`;
            }

            contenedor.innerHTML += `
                <div class="card-historial">
                    <div class="card-header">
                        <span class="prod-nombre">${v.productoNombre || v.nombre}</span>
                        <span class="prod-total">S/ ${parseFloat(v.total).toFixed(2)}</span>
                    </div>
                    <div class="vendedor-tag">
                        Vendedor: ${v.vendedor}
                    </div>
                    <div class="card-info-row">
                        <span>Cant: ${v.cantidad}</span>
                        <span>Hora: ${v.fecha.substring(11)}</span>
                    </div>
                </div>`;
        });
    });
}

// 8. FUNCIONES AUXILIARES Y MODALES
window.cerrarModalVenta = function() { document.getElementById('modal-venta').style.display = 'none'; }
window.abrirModalEditar = function(id, nombre, precio, stock) {
    document.getElementById('edit-id').value = id;
    document.getElementById('edit-nombre').value = nombre;
    document.getElementById('edit-precio').value = precio;
    document.getElementById('edit-stock').value = stock;
    document.getElementById('modal-editar').style.display = 'flex';
}
window.cerrarModal = function() { document.getElementById('modal-editar').style.display = 'none'; }
window.actualizarCambios = function() {
    const id = document.getElementById('edit-id').value;
    db.collection("productos").doc(id).update({
        nombre: document.getElementById('edit-nombre').value,
        precio: parseFloat(document.getElementById('edit-precio').value),
        stock: parseInt(document.getElementById('edit-stock').value)
    }).then(() => cerrarModal());
}
window.abrirModalIngreso = function(id, nombre, stock) {
    document.getElementById('ingreso-id').value = id;
    document.getElementById('ingreso-stock-actual').value = stock;
    document.getElementById('ingreso-nombre-label').innerText = nombre;
    document.getElementById('modal-ingreso').style.display = 'flex';
}
window.cerrarModalIngreso = function() { document.getElementById('modal-ingreso').style.display = 'none'; }
window.confirmarIngreso = function() {
    const id = document.getElementById('ingreso-id').value;
    const stockActual = parseInt(document.getElementById('ingreso-stock-actual').value);
    const cant = parseInt(document.getElementById('ingreso-cantidad').value);
    db.collection("productos").doc(id).update({ stock: stockActual + cant }).then(() => cerrarModalIngreso());
}
window.borrarProducto = function(id) { if(confirm("¿Eliminar?")) db.collection("productos").doc(id).delete(); }

// 9. FILTROS
window.filtrarProductos = function() {
    let input = document.getElementById('busqueda').value.toLowerCase();
    document.querySelectorAll('#lista-productos .item-producto').forEach(item => {
        item.style.display = item.querySelector('h4').innerText.toLowerCase().includes(input) ? "flex" : "none";
    });
}
window.filtrarVentas = function() {
    let input = document.getElementById('busqueda-ventas').value.toLowerCase();
    document.querySelectorAll('.item-venta').forEach(item => {
        item.style.display = item.querySelector('h4').innerText.toLowerCase().includes(input) ? "flex" : "none";
    });
}
window.filtrarHistorial = function() {
    let input = document.getElementById('busqueda-historial').value.toLowerCase();
    document.querySelectorAll('.card-historial').forEach(card => {
        let nombre = card.querySelector('.prod-nombre').innerText.toLowerCase();
        card.style.display = nombre.includes(input) ? "block" : "none";
    });
}
window.cerrarSesion = function() { auth.signOut().then(() => window.location.href = "login.html"); }

// 10. EXCEL (PROTEGIDO)
window.exportarExcel = function() {
    if (window.rolActual === "Trabajador") return alert("No tienes permiso");
    const fInicio = document.getElementById('fecha-inicio').value; 
    const fFin = document.getElementById('fecha-fin').value;
    if (!fInicio || !fFin) return alert("Selecciona ambas fechas");

    const dInicio = new Date(fInicio + "T00:00:00");
    const dFin = new Date(fFin + "T23:59:59");

    db.collection("ventas").get().then((snapshot) => {
        const datosExcel = [];
        snapshot.forEach((doc) => {
            const v = doc.data();
            const partes = v.fecha.split(/[/ :]/);
            const fechaVenta = new Date(partes[2], partes[1] - 1, partes[0], partes[3], partes[4]);
            if (fechaVenta >= dInicio && fechaVenta <= dFin) {
                datosExcel.push({
                    "Fecha": v.fecha,
                    "Producto": v.productoNombre || v.nombre,
                    "Cantidad": v.cantidad,
                    "Total": v.total,
                    "Vendedor": v.vendedor
                });
            }
        });
        if (datosExcel.length === 0) return alert("No hay ventas en este rango");
        const libro = XLSX.utils.book_new();
        const hoja = XLSX.utils.json_to_sheet(datosExcel);
        XLSX.utils.book_append_sheet(libro, hoja, "Ventas");
        XLSX.writeFile(libro, `Reporte_${fInicio}.xlsx`);
    });
}