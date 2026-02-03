// 1. Configuración de tu Firebase
const firebaseConfig = {
    apiKey: "AIzaSyAhXaNnucSYRb_KPgpyZ7gs2EeC4AxcxZg",
    authDomain: "miinventario-fdbb3.firebaseapp.com",
    projectId: "miinventario-fdbb3",
    storageBucket: "miinventario-fdbb3.firebasestorage.app",
    messagingSenderId: "554112326099",
    appId: "1:554112326099:web:62bc0bc52d7bc548dbb726"
};

// 2. Inicializar Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

// --- LA LÍNEA QUE BUSCABAS: DETECTAR USUARIO ACTIVO ---
auth.onAuthStateChanged((user) => {
    if (user) {
        console.log("Usuario detectado:", user.email);
        // Si estamos en el index, ponemos el nombre en el saludo
        const userDisplay = document.getElementById('user-display');
        if (userDisplay) {
            userDisplay.innerText = "Hola, " + user.email.split('@')[0];
        }
    }
});

// Esperamos a que el HTML cargue totalmente para los botones
document.addEventListener('DOMContentLoaded', () => {

    // --- LÓGICA DE INICIO DE SESIÓN ---
    const btnEntrar = document.getElementById('btn-entrar');
    if (btnEntrar) {
        btnEntrar.addEventListener('click', (e) => {
            e.preventDefault(); 
            
            const correo = document.getElementById('login-correo').value.trim();
            const pass = document.getElementById('login-pass').value.trim();

            if (!correo || !pass) {
                alert("Por favor, llena correo y contraseña");
                return;
            }

            auth.signInWithEmailAndPassword(correo, pass)
                .then((userCredential) => {
                    console.log("¡Entraste!");
                    window.location.href = "index.html";
                })
                .catch((error) => {
                    alert("Error al entrar: " + error.message);
                });
        });
    }

    // --- LÓGICA DE REGISTRO (CORREGIDA CON ROL TRABAJADOR) ---
    const btnRegistrar = document.getElementById('btn-registrar');
    if (btnRegistrar) {
        btnRegistrar.addEventListener('click', (e) => {
            e.preventDefault();
            
            const nombre = document.getElementById('reg-nombre').value.trim();
            const correo = document.getElementById('reg-correo').value.trim();
            const pass = document.getElementById('reg-pass').value.trim();
            const esAdmin = document.getElementById('reg-esAdmin').checked;

            if (!nombre || !correo || !pass) {
                alert("Por favor, completa todos los campos.");
                return;
            }

            auth.createUserWithEmailAndPassword(correo, pass)
                .then((userCredential) => {
                    const user = userCredential.user;
                    
                    // CAMBIO AQUÍ: Ahora guarda "Admin" o "Trabajador"
                    const rolFinal = esAdmin ? "Admin" : "Trabajador";

                    return db.collection("usuarios").doc(user.uid).set({
                        nombre: nombre,
                        correo: correo,
                        rol: rolFinal, 
                        uid: user.uid,
                        fechaRegistro: new Date().toLocaleDateString()
                    });
                })
                .then(() => {
                    alert("¡Cuenta creada con éxito!");
                    window.location.href = "index.html";
                })
                .catch((error) => {
                    alert("Error al registrar: " + error.message);
                });
        });
    }
});