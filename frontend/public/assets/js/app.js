/**
 * Aplicación Principal - Pet Spa
 */

class PetSpaApp {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.usersCache = [];
        
        // No inicializar aquí, esperar a que el DOM esté listo
        // this.init();
    }

    /**
     * Inicializa la aplicación
     */
    init() {
        // Si venimos del callback OAuth con tokens en el hash, procesarlos
        const rawHash = window.location.hash || '';
        if (rawHash.startsWith('#/?') || rawHash.startsWith('#')) {
            // Ejemplo de hash: #/?access_token=...&refresh_token=...
            const hashQuery = rawHash.startsWith('#/?') ? rawHash.substring(3) : (rawHash.startsWith('#') ? rawHash.substring(1) : '');
            try {
                const params = new URLSearchParams(hashQuery);
                const at = params.get('access_token');
                const rt = params.get('refresh_token');
                if (at) {
                    api.setToken(at, rt);
                    // Intentar obtener perfil y guardarlo
                    api.get('/users/me').then(res => {
                        if (res && res.success) {
                            api.setUser(res.data);
                        }
                        // limpiar el hash y dirigir al dashboard
                        window.location.hash = '/dashboard';
                    }).catch(() => {
                        window.location.hash = '/dashboard';
                    });
                }
            } catch (e) {
                // nothing
            }
        }

        this.currentUser = api.getUser();
        this.isAuthenticated = api.isAuthenticated();
        
        // Registra rutas
        this.registerRoutes();
        
        // Inicializa router
        router.init();
        
        // Determina qué página mostrar
        this.route();
        
        // Listener de cambios en URL
        window.addEventListener('hashchange', () => this.route());
    }

    /**
     * Registra todas las rutas
     */
    registerRoutes() {
        router.register('/login', () => this.showLoginPage());
        router.register('/register', () => this.showRegisterPage());
        router.register('/verify-email', () => this.showVerifyEmailPage());
        router.register('/forgot-password', () => this.showForgotPasswordPage());
        router.register('/reset-password', () => this.showResetPasswordPage());
        router.register('/dashboard', () => this.showDashboard());
        router.register('/profile', () => this.showProfilePage());
        router.register('/users', () => this.showUsersPage());
        router.register('/reportes', () => this.showModulePage('Reportes', 'Indicadores, ventas y ocupación', ['Solo administrador', 'Acceso a métricas financieras', 'Resumen operativo']));
        router.register('/ventas', () => this.showModulePage('Ventas', 'Seguimiento de ingresos y cierres', ['Solo administrador', 'Panel de ventas', 'Historial comercial']));
        router.register('/ocupacion', () => this.showModulePage('Ocupación', 'Agenda y carga operativa', ['Solo administrador', 'Vista de ocupación', 'Uso de recursos']));
        router.register('/configuracion-precios', () => this.showModulePage('Configuración de Precios', 'Ajuste de tarifas y paquetes', ['Solo administrador', 'Edición de precios', 'Planes y promociones']));
        router.register('/inventario', () => this.showInventarioPage());
        router.register('/calendario-maestro', () => this.showModulePage('Calendario Maestro', 'Agenda operativa de recepción', ['Recepción', 'Confirmación de turnos', 'Visión general del día']));
        router.register('/registro-clientes-mascotas', () => this.showModulePage('Registro de Clientes y Mascotas', 'Alta de clientes, mascotas y citas', ['Recepción', 'Registro rápido', 'Validación de datos']));
        router.register('/confirmacion-citas', () => this.showModulePage('Confirmación de Citas', 'Gestión de citas pendientes', ['Recepción', 'Confirmar o reprogramar', 'Estado de citas']));
        router.register('/pagos', () => this.showModulePage('Pagos', 'Cobros y control de pagos', ['Recepción', 'Registrar cobros', 'Ver estado de pagos']));
        router.register('/facturacion', () => this.showModulePage('Facturación', 'Emisión y consulta de facturas', ['Recepción', 'Generar facturas', 'Consultar comprobantes']));
        router.register('/mi-agenda-hoy', () => this.showModulePage('Mi Agenda de Hoy', 'Citas asignadas al groomer', ['Groomer', 'Solo agenda asignada', 'Control de servicios']));
        router.register('/fichas-activas', () => this.showModulePage('Fichas Activas', 'Servicios en curso y pendientes', ['Groomer', 'Fichas de trabajo', 'Seguimiento de mascotas']));
        router.register('/checklist', () => this.showModulePage('Checklist', 'Tareas y verificación de servicios', ['Groomer', 'Lista de control', 'Estado de avance']));
        router.register('/galeria-fotos', () => this.showModulePage('Galería de Fotos', 'Registro visual de trabajos', ['Groomer', 'Fotos antes y después', 'Historial visual']));
        router.register('/insumos-asignados', () => this.showModulePage('Insumos Asignados', 'Insumos disponibles para trabajo', ['Groomer', 'Solo insumos asignados', 'Control de consumo']));
        router.register('/catalogo', () => this.showModulePage('Catálogo', 'Productos y servicios disponibles', ['Cliente', 'Ver catálogo', 'Explorar servicios']));
        router.register('/solicitar-cita', () => this.showModulePage('Solicitar Cita', 'Reservas y solicitudes de servicio', ['Cliente', 'Agendar cita', 'Seleccionar mascota']));
        router.register('/mis-mascotas', () => this.showModulePage('Mis Mascotas', 'Mascotas registradas en tu cuenta', ['Cliente', 'Ver mascotas', 'Administrar información']));
        router.register('/historial', () => this.showModulePage('Historial de Servicios', 'Servicios y citas anteriores', ['Cliente', 'Historial propio', 'Seguimiento de servicios']));
        router.register('/', () => this.showHomePage());
    }

    /**
     * Ruteador principal
     */
    route() {
        const hash = window.location.hash.slice(1) || '/';
        const app = document.getElementById('app');

        if (!app) return;

        // Rutas públicas
        const publicRoutes = ['/login', '/register', '/verify-email', '/forgot-password', '/reset-password', '/'];

        if (!this.isAuthenticated && !publicRoutes.includes(hash)) {
            window.location.hash = '/login';
            return;
        }

        if (this.isAuthenticated && ['/login', '/register'].includes(hash)) {
            window.location.hash = '/dashboard';
            return;
        }

        if (this.isAuthenticated && !this.isRouteAllowedByRole(hash)) {
            window.location.hash = '/dashboard';
            return;
        }

        const handler = router.routes[hash];
        if (handler) {
            handler();
        } else {
            this.showHomePage();
        }
    }

    /**
     * Página de Inicio
     */
    showHomePage() {
        const app = document.getElementById('app');
        
        if (this.isAuthenticated) {
            window.location.hash = '/dashboard';
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
                <nav class="navbar">
                    <div class="max-w-7xl mx-auto px-4 flex justify-between items-center">
                        <div class="nav-brand">🐾 Pet Spa</div>
                        <div class="nav-menu" style="display: flex; gap: 20px;">
                            <a href="#/login" class="nav-link">Iniciar Sesión</a>
                            <a href="#/register" class="nav-link">Registrarse</a>
                        </div>
                    </div>
                </nav>

                <div class="max-w-7xl mx-auto px-4 py-20">
                    <div class="text-center">
                        <h1 class="text-5xl font-bold text-gray-900 mb-4">Bienvenido a Pet Spa</h1>
                        <p class="text-xl text-gray-600 mb-8">Cuidado profesional y de calidad para tu mascota</p>
                        
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
                            <div class="card">
                                <div class="text-4xl mb-4">✨</div>
                                <h3 class="text-xl font-semibold mb-2">Grooming Profesional</h3>
                                <p class="text-gray-600">Nuestros expertos cuidan de tu mascota con técnicas modernas</p>
                            </div>
                            <div class="card">
                                <div class="text-4xl mb-4">❤️</div>
                                <h3 class="text-xl font-semibold mb-2">Con Cariño</h3>
                                <p class="text-gray-600">Cada mascota recibe atención personalizada y amorosa</p>
                            </div>
                            <div class="card">
                                <div class="text-4xl mb-4">🎯</div>
                                <h3 class="text-xl font-semibold mb-2">Resultados Garantizados</h3>
                                <p class="text-gray-600">Tu mascota se verá hermosa y saludable</p>
                            </div>
                        </div>
                        
                        <div class="mt-16">
                            <a href="#/register" class="btn btn-primary" style="display: inline-block; padding: 15px 40px; font-size: 16px;">
                                Comenzar Ahora
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Página de Login
     */
    showLoginPage() {
        const app = document.getElementById('app');
        
        app.innerHTML = `
            <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                <div class="max-w-md w-full">
                    <div class="card">
                        <div class="text-center mb-8">
                            <h1 class="text-4xl mb-2">🐾</h1>
                            <h2 class="text-3xl font-bold text-gray-900">Pet Spa</h2>
                            <p class="text-gray-600 mt-2">Inicia sesión en tu cuenta</p>
                        </div>

                        <form id="loginForm">
                            <div class="form-group">
                                <label class="form-label text-white">Correo Electrónico</label>
                                <input type="email" name="email" class="form-input" placeholder="tu@email.com" autocomplete="email" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label text-white">Contraseña</label>
                                <input type="password" name="password" class="form-input" placeholder="••••••••" autocomplete="current-password" required>
                            </div>

                            <div class="form-group flex items-center gap-2">
                                <input type="checkbox" id="rememberMe" name="remember_me">
                                <label for="rememberMe" style="margin: 0; cursor: pointer;" class="text-gray-200">Recuerda mi sesión</label>
                            </div>

                            <button type="submit" class="btn btn-primary w-full" style="width: 100%; padding: 12px;">
                                Iniciar Sesión
                            </button>
                        </form>

                        <div class="mt-6 text-center">
                            <p class="text-gray-600">
                                ¿No tienes cuenta? 
                                <a href="#/register" class="text-blue-600 font-semibold hover:underline">Regístrate aquí</a>
                            </p>
                            <p class="text-gray-600 mt-3">
                                <a href="#/forgot-password" class="text-blue-600 font-semibold hover:underline">¿Olvidaste tu contraseña?</a>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.target;
            const email = form.email.value;
            const password = form.password.value;

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                const result = await Auth.login(email, password);

                if (result.success) {
                    UI.alert('¡Bienvenido!', 'success');
                    this.isAuthenticated = true;
                    // Redirigir según ruta por defecto del rol
                    const user = api.getUser();
                    const dest = this.defaultRouteForRole(user ? user.rol_id : null);
                    setTimeout(() => { window.location.hash = `#${dest}`; }, 500);
                } else {
                    UI.alert(result.message || 'Error al iniciar sesión', 'danger');
                }
            } finally {
                btn.disabled = false;
                btn.textContent = 'Iniciar Sesión';
            }
        });

        // Mostrar/ocultar contraseña (toggle)
        const pwdInput = document.querySelector('#loginForm input[type="password"]');
        if (pwdInput) {
            const toggle = document.createElement('div');
            toggle.style.marginTop = '8px';
            toggle.innerHTML = `<label class="flex items-center gap-2" style="font-size:14px; color:var(--text-light); cursor:pointer;"><input type='checkbox' id='showPwdLogin' style='margin-right:8px;'> Mostrar contraseña</label>`;
            pwdInput.parentNode.appendChild(toggle);
            document.getElementById('showPwdLogin').addEventListener('change', (ev) => {
                pwdInput.type = ev.target.checked ? 'text' : 'password';
            });
        }

    }

    /**
     * Página de Registro
     */
    showRegisterPage() {
        const app = document.getElementById('app');
        
        app.innerHTML = `
            <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                <div class="max-w-md w-full">
                    <div class="card">
                        <div class="text-center mb-8">
                            <h1 class="text-4xl mb-2">🐾</h1>
                            <h2 class="text-3xl font-bold text-gray-900">Pet Spa</h2>
                            <p class="text-gray-600 mt-2">Crea tu cuenta</p>
                        </div>

                        <form id="registerForm">
                            <div class="form-group">
                                <label class="form-label">Nombre Completo</label>
                                <input type="text" name="nombre_completo" class="form-input" placeholder="Juan Pérez" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Correo Electrónico</label>
                                <input type="email" name="email" class="form-input" placeholder="tu@email.com" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Teléfono</label>
                                <input type="tel" name="telefono" class="form-input" placeholder="+34 123 456 789">
                            </div>

                            <div class="form-group">
                                <label class="form-label">Cédula de Identidad</label>
                                <input type="text" name="ci" class="form-input" placeholder="12345678" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Contraseña</label>
                                <input type="password" name="password" id="password" class="form-input" placeholder="••••••••" required>
                                <div id="passwordMeter" class="password-strength-meter"></div>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Confirmar Contraseña</label>
                                <input type="password" name="password_confirmation" class="form-input" placeholder="••••••••" required>
                            </div>

                            <div class="form-group" style="display: flex; align-items: flex-start; gap: 8px;">
                                <input type="checkbox" id="acceptTerms" name="aceptar_terminos" required>
                                <label for="acceptTerms" style="margin: 0; cursor: pointer; font-size: 14px;">
                                    Acepto los términos y condiciones
                                </label>
                            </div>

                            <button type="submit" class="btn btn-primary w-full" style="width: 100%; padding: 12px;">
                                Registrarse
                            </button>
                        </form>

                        <div class="mt-6 text-center">
                            <p class="text-gray-600">
                                ¿Ya tienes cuenta? 
                                <a href="#/login" class="text-blue-600 font-semibold hover:underline">Inicia sesión aquí</a>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Actualizar medidor de fortaleza
        const passwordInput = document.getElementById('password');
        const passwordMeter = document.getElementById('passwordMeter');
        
        passwordInput.addEventListener('input', () => {
            const strength = UI.getPasswordStrength(passwordInput.value);
            const { level } = UI.getPasswordStrengthLevel(strength);
            
            passwordMeter.innerHTML = `<div class="password-strength-meter-fill ${level}" style="width: ${strength}%"></div>`;
        });

        document.getElementById('registerForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            UI.clearValidationErrors();

            const form = e.target;
            const data = {
                nombre_completo: form.nombre_completo.value,
                email: form.email.value,
                password: form.password.value,
                password_confirmation: form.password_confirmation.value,
                telefono: form.telefono.value,
                ci: form.ci.value,
                aceptar_terminos: form.acceptTerms.checked
            };

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                const result = await Auth.register(data);

                if (result.success) {
                    if (result.verification_code) {
                        UI.alert(`¡Registro exitoso! Código temporal: ${result.verification_code}`, 'warning');
                    } else {
                        UI.alert('¡Registro exitoso! Revisa tu correo para verificar la cuenta.', 'success');
                    }
                    setTimeout(() => {
                        window.location.hash = '/verify-email';
                    }, 2000);
                } else {
                    if (result.errors) {
                        UI.showValidationErrors(result.errors);
                    }
                    UI.alert(result.message || 'Error al registrarse', 'danger');
                }
            } finally {
                btn.disabled = false;
                btn.textContent = 'Registrarse';
            }
        });

        // Toggle mostrar contraseña en registro
        const regPwd = document.querySelector('#registerForm input[type="password"]');
        if (regPwd) {
            const toggleR = document.createElement('div');
            toggleR.style.marginTop = '8px';
            toggleR.innerHTML = `<label style="font-size:14px; color:#555; cursor:pointer;"><input type='checkbox' id='showPwdRegister' style='margin-right:8px;'> Mostrar contraseña</label>`;
            regPwd.parentNode.appendChild(toggleR);
            document.getElementById('showPwdRegister').addEventListener('change', (ev) => {
                // cambia ambos campos de contraseña
                document.querySelectorAll('#registerForm input[type="password"]').forEach(inp => inp.type = ev.target.checked ? 'text' : 'password');
            });
        }

    }

    /**
     * Página de Verificación de Email
     */
    showVerifyEmailPage() {
        const app = document.getElementById('app');
        // Intentar extraer token desde query string o desde el hash (cuando el link usa #/verify-email?token=...)
        let token = null;
        const params = new URLSearchParams(window.location.search);
        token = params.get('token');

        if (!token) {
            const rawHash = window.location.hash || '';
            const qIndex = rawHash.indexOf('?');
            if (qIndex !== -1) {
                const hashQuery = rawHash.substring(qIndex + 1);
                const hp = new URLSearchParams(hashQuery);
                token = hp.get('token');
            }
        }

        if (token) {
            app.innerHTML = `
                <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                    <div class="max-w-md w-full">
                        <div class="card text-center">
                            <div class="text-6xl mb-4">📧</div>
                            <h2 class="text-2xl font-bold mb-4">Verificando Email</h2>
                            <p class="text-gray-600 mb-6">Por favor espera mientras verificamos tu correo...</p>
                            <div class="spinner" style="margin: 20px auto;"></div>
                        </div>
                    </div>
                </div>
            `;

            this.verifyEmailToken(token);
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                <div class="max-w-md w-full">
                    <div class="card">
                        <div class="text-center mb-6">
                            <div class="text-6xl mb-2">🔒</div>
                            <h2 class="text-2xl font-bold">Verifica tu Email</h2>
                            <p class="text-gray-600">Ingresa tu correo y el código que recibiste por email.</p>
                        </div>

                        <form id="verifyCodeForm">
                            <div class="form-group">
                                <label class="form-label">Correo Electrónico</label>
                                <input type="email" name="email" class="form-input" placeholder="tu@email.com" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Código de Verificación</label>
                                <input type="text" name="code" class="form-input" placeholder="123456" required>
                            </div>

                            <button type="submit" class="btn btn-primary w-full" style="width: 100%; padding: 12px;">
                                Verificar Código
                            </button>
                        </form>

                        <div class="mt-4 text-center">
                            <a href="#/login" class="text-blue-600 font-semibold hover:underline">Volver al Login</a>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('verifyCodeForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.target;
            const email = form.email.value;
            const code = form.code.value;

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                const result = await Auth.verifyCode(email, code);
                if (result.success) {
                    UI.alert('Email verificado correctamente', 'success');
                    setTimeout(() => window.location.hash = '/login', 1500);
                } else {
                    UI.alert(result.message || 'Código inválido o expirado', 'danger');
                }
            } catch (err) {
                UI.alert('Error de conexión', 'danger');
            } finally {
                btn.disabled = false;
                btn.textContent = 'Verificar Código';
            }
        });
    }

    /**
     * Verifica el token de email
     */
    async verifyEmailToken(token) {
        const result = await Auth.verifyEmail(token);
        const app = document.getElementById('app');

        if (result.success) {
            app.innerHTML = `
                <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                    <div class="max-w-md w-full">
                        <div class="card text-center">
                            <div class="text-6xl mb-4">✅</div>
                            <h2 class="text-2xl font-bold mb-4">¡Email Verificado!</h2>
                            <p class="text-gray-600 mb-6">Tu correo ha sido verificado correctamente.</p>
                            <a href="#/login" class="btn btn-primary" style="display: inline-block; padding: 12px 30px;">
                                Ir a Iniciar Sesión
                            </a>
                        </div>
                    </div>
                </div>
            `;
        } else {
            app.innerHTML = `
                <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                    <div class="max-w-md w-full">
                        <div class="card text-center">
                            <div class="text-6xl mb-4">❌</div>
                            <h2 class="text-2xl font-bold mb-4">Error en Verificación</h2>
                            <p class="text-gray-600 mb-6">${result.message || 'El token es inválido o ha expirado.'}</p>
                            <a href="#/login" class="btn btn-primary" style="display: inline-block; padding: 12px 30px;">
                                Volver al Login
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    /**
     * Página de Olvide Contraseña
     */
    showForgotPasswordPage() {
        const app = document.getElementById('app');
        
        app.innerHTML = `
            <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                <div class="max-w-md w-full">
                    <div class="card">
                        <div class="text-center mb-8">
                            <h2 class="text-3xl font-bold text-gray-900">Recuperar Contraseña</h2>
                            <p class="text-gray-600 mt-2">Ingresa tu email para recibir instrucciones</p>
                        </div>

                        <form id="forgotForm">
                            <div class="form-group">
                                <label class="form-label">Correo Electrónico</label>
                                <input type="email" name="email" class="form-input" placeholder="tu@email.com" required>
                            </div>

                            <button type="submit" class="btn btn-primary w-full" style="width: 100%; padding: 12px;">
                                Enviar Instrucciones
                            </button>
                        </form>

                        <div class="mt-6 text-center">
                            <a href="#/login" class="text-blue-600 font-semibold hover:underline">
                                Volver al Login
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('forgotForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.target;
            const email = form.email.value;

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                const result = await Auth.forgotPassword(email);
                UI.alert('Se han enviado las instrucciones a tu email', 'success');
                setTimeout(() => {
                    window.location.hash = '/login';
                }, 2000);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Enviar Instrucciones';
            }
        });
    }

    /**
     * Página de Reestablecer Contraseña
     */
    showResetPasswordPage() {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        const app = document.getElementById('app');

        if (!token) {
            app.innerHTML = `
                <div class="card text-center">
                    <p class="text-danger">Token no proporcionado</p>
                </div>
            `;
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
                <div class="max-w-md w-full">
                    <div class="card">
                        <div class="text-center mb-8">
                            <h2 class="text-3xl font-bold text-gray-900">Nueva Contraseña</h2>
                            <p class="text-gray-600 mt-2">Establece tu nueva contraseña</p>
                        </div>

                        <form id="resetForm">
                            <div class="form-group">
                                <label class="form-label">Nueva Contraseña</label>
                                <input type="password" name="password" id="resetPassword" class="form-input" placeholder="••••••••" required>
                                <div id="resetPasswordMeter" class="password-strength-meter"></div>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Confirmar Contraseña</label>
                                <input type="password" name="password_confirmation" class="form-input" placeholder="••••••••" required>
                            </div>

                            <button type="submit" class="btn btn-primary w-full" style="width: 100%; padding: 12px;">
                                Establecer Contraseña
                            </button>
                        </form>

                        <div class="mt-6 text-center">
                            <a href="#/login" class="text-blue-600 font-semibold hover:underline">
                                Volver al Login
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Medidor de fortaleza
        const passwordInput = document.getElementById('resetPassword');
        const passwordMeter = document.getElementById('resetPasswordMeter');
        
        passwordInput.addEventListener('input', () => {
            const strength = UI.getPasswordStrength(passwordInput.value);
            const { level } = UI.getPasswordStrengthLevel(strength);
            
            passwordMeter.innerHTML = `<div class="password-strength-meter-fill ${level}" style="width: ${strength}%"></div>`;
        });

        document.getElementById('resetForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.target;
            const password = form.password.value;
            const passwordConfirm = form.password_confirmation.value;

            if (password !== passwordConfirm) {
                UI.alert('Las contraseñas no coinciden', 'danger');
                return;
            }

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                const result = await Auth.resetPassword(token, password, passwordConfirm);

                if (result.success) {
                    UI.alert('Contraseña reestablecida correctamente', 'success');
                    setTimeout(() => {
                        window.location.hash = '/login';
                    }, 2000);
                } else {
                    UI.alert(result.message || 'Error al reestablecer contraseña', 'danger');
                }
            } finally {
                btn.disabled = false;
                btn.textContent = 'Establecer Contraseña';
            }
        });
    }

    /**
     * Dashboard
     */
    showDashboard() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }
        const user = api.getUser();
        const app = document.getElementById('app');

        let dashboardContent = '';

        if (Auth.hasRole('administrador')) {
            dashboardContent = this.showAdminDashboard();
        } else if (Auth.hasRole('recepcion')) {
            dashboardContent = this.showRecepcionDashboard();
        } else if (Auth.hasRole('groomer')) {
            dashboardContent = this.showGroomerDashboard();
        } else if (Auth.hasRole('cliente')) {
            dashboardContent = this.showClienteDashboard();
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                
                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="mb-8">
                        <h1 class="text-4xl font-bold text-gray-900">Bienvenido, ${user.nombre_completo}</h1>
                        <p class="text-gray-600 mt-2">Panel de control - ${this.getRoleLabel(user.rol_id)}</p>
                    </div>

                    ${dashboardContent}
                </div>
            </div>
        `;
    }

    /**
     * Determina el rol actual del usuario autenticado
     */
    getCurrentRoleId(user = null) {
        const currentUser = user || api.getUser();
        return currentUser ? currentUser.rol_id : null;
    }

    /**
     * Devuelve los items del menú según rol
     */
    getNavigationItems(user) {
        const roleId = this.getCurrentRoleId(user);

        const menus = {
            1: [
                { label: 'Dashboard', href: '/dashboard' },
                { label: 'Reportes', href: '/reportes' },
                { label: 'Ventas', href: '/ventas' },
                { label: 'Ocupación', href: '/ocupacion' },
                { label: 'Configuración de precios', href: '/configuracion-precios' },
                { label: 'Gestión de personal', href: '/users' },
                { label: 'Inventario', href: '/inventario' }
            ],
            2: [
                { label: 'Calendario maestro', href: '/calendario-maestro' },
                { label: 'Registro clientes y mascotas', href: '/registro-clientes-mascotas' },
                { label: 'Confirmación de citas', href: '/confirmacion-citas' },
                { label: 'Pagos', href: '/pagos' },
                { label: 'Facturación', href: '/facturacion' }
            ],
            3: [
                { label: 'Mi agenda de hoy', href: '/mi-agenda-hoy' },
                { label: 'Fichas activas', href: '/fichas-activas' },
                { label: 'Checklist', href: '/checklist' },
                { label: 'Galería de fotos', href: '/galeria-fotos' },
                { label: 'Insumos asignados', href: '/insumos-asignados' }
            ],
            4: [
                { label: 'Catálogo', href: '/catalogo' },
                { label: 'Solicitar cita', href: '/solicitar-cita' },
                { label: 'Mis mascotas', href: '/mis-mascotas' },
                { label: 'Historial de servicios', href: '/historial' },
                { label: 'Perfil', href: '/profile' }
            ]
        };

        return menus[roleId] || [];
    }

    /**
     * Valida si una ruta puede verse según rol
     */
    isRouteAllowedByRole(path) {
        const roleId = this.getCurrentRoleId();
        if (!roleId) {
            return false;
        }

        const routePermissions = {
            '/dashboard': [1, 2, 3, 4],
            '/profile': [1, 2, 3, 4],
            '/users': [1],
            '/reportes': [1],
            '/ventas': [1],
            '/ocupacion': [1],
            '/configuracion-precios': [1],
            '/inventario': [1],
            '/calendario-maestro': [2],
            '/registro-clientes-mascotas': [2],
            '/confirmacion-citas': [2],
            '/pagos': [2],
            '/facturacion': [2],
            '/mi-agenda-hoy': [3],
            '/fichas-activas': [3],
            '/checklist': [3],
            '/galeria-fotos': [3],
            '/insumos-asignados': [3],
            '/catalogo': [4],
            '/solicitar-cita': [4],
            '/mis-mascotas': [4],
            '/historial': [4]
        };

        const allowedRoles = routePermissions[path];
        if (!allowedRoles) {
            return true;
        }

        return allowedRoles.includes(roleId);
    }

    /**
     * Renderiza una página simple de módulo según rol
     */
    showModulePage(title, description, items) {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const currentPath = window.location.hash.slice(1) || '/';
        if (!this.isRouteAllowedByRole(currentPath)) {
            window.location.hash = '/dashboard';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}

                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="mb-8">
                        <h1 class="text-4xl font-bold text-gray-900">${title}</h1>
                        <p class="text-gray-600 mt-2">${description}</p>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        ${items.map(item => `
                            <div class="card">
                                <h3 class="card-header">${item}</h3>
                                <p style="color: #666;">Módulo visible para ${this.getRoleLabel(user.rol_id)}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Página de Perfil
     */
    showProfilePage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                
                <div class="max-w-3xl mx-auto px-4 py-8">
                    <h1 class="text-3xl font-bold text-gray-900 mb-8">Mi Perfil</h1>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div class="card text-center">
                            <div class="text-6xl mb-4">👤</div>
                            <h3 class="font-semibold text-gray-900">${user.nombre_completo}</h3>
                            <p class="text-gray-600 text-sm">${user.email}</p>
                            <p class="text-gray-500 text-sm mt-2">${this.getRoleLabel(user.rol_id)}</p>
                        </div>

                        <div class="card md:col-span-2">
                            <h3 class="card-header">Información Personal</h3>
                            <div id="profileInfo">
                                <div class="spinner" style="margin: 20px auto;"></div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div class="card">
                            <h3 class="card-header">Cambiar Contraseña</h3>
                            <form id="changePasswordForm">
                                <div class="form-group">
                                    <label class="form-label">Contraseña Actual</label>
                                    <input type="password" name="current_password" class="form-input" required>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Nueva Contraseña</label>
                                    <input type="password" name="new_password" id="newPassword" class="form-input" required>
                                    <div id="newPasswordMeter" class="password-strength-meter"></div>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Confirmar Contraseña</label>
                                    <input type="password" name="new_password_confirmation" class="form-input" required>
                                </div>
                                <button type="submit" class="btn btn-primary w-full" style="width: 100%;">
                                    Cambiar Contraseña
                                </button>
                            </form>
                        </div>

                        <div class="card">
                            <h3 class="card-header">Sesiones Activas</h3>
                            <div id="sessionsList">
                                <div class="spinner" style="margin: 20px auto;"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Cargar información del perfil
        this.loadProfileInfo();

        // Cargar sesiones
        this.loadActiveSessions();

        // Medidor de fortaleza de contraseña
        const newPasswordInput = document.getElementById('newPassword');
        const newPasswordMeter = document.getElementById('newPasswordMeter');
        
        newPasswordInput.addEventListener('input', () => {
            const strength = UI.getPasswordStrength(newPasswordInput.value);
            const { level } = UI.getPasswordStrengthLevel(strength);
            
            newPasswordMeter.innerHTML = `<div class="password-strength-meter-fill ${level}" style="width: ${strength}%"></div>`;
        });

        // Manejador de cambio de contraseña
        document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            UI.clearValidationErrors();

            const form = e.target;
            const data = {
                current_password: form.current_password.value,
                new_password: form.new_password.value,
                new_password_confirmation: form.new_password_confirmation.value
            };

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                const result = await Auth.changePassword(
                    data.current_password,
                    data.new_password,
                    data.new_password_confirmation
                );

                if (result.success) {
                    UI.alert('Contraseña cambiada correctamente', 'success');
                    form.reset();
                    newPasswordMeter.innerHTML = '';
                } else {
                    if (result.errors) {
                        UI.showValidationErrors(result.errors);
                    }
                    UI.alert(result.message || 'Error al cambiar contraseña', 'danger');
                }
            } finally {
                btn.disabled = false;
                btn.textContent = 'Cambiar Contraseña';
            }
        });
    }

    /**
     * Carga información del perfil
     */
    async loadProfileInfo() {
        try {
            const result = await api.getProfile();

            if (result.success) {
                const data = result.data;
                const html = `
                    <div style="text-align: left;">
                        <div style="margin-bottom: 16px;">
                            <span style="color: #666; font-size: 14px;">Email:</span>
                            <p style="color: #333; font-weight: 500;">${data.email}</p>
                        </div>
                        <div style="margin-bottom: 16px;">
                            <span style="color: #666; font-size: 14px;">Teléfono:</span>
                            <p style="color: #333; font-weight: 500;">${data.telefono || 'No especificado'}</p>
                        </div>
                        <div style="margin-bottom: 16px;">
                            <span style="color: #666; font-size: 14px;">Cédula:</span>
                            <p style="color: #333; font-weight: 500;">${data.ci || 'No especificado'}</p>
                        </div>
                        <div style="margin-bottom: 16px;">
                            <span style="color: #666; font-size: 14px;">Dirección:</span>
                            <p style="color: #333; font-weight: 500;">${data.direccion_fisica || 'No especificado'}</p>
                        </div>
                        <div>
                            <span style="color: #666; font-size: 14px;">Miembro desde:</span>
                            <p style="color: #333; font-weight: 500;">${UI.formatDate(data.fecha_registro)}</p>
                        </div>
                    </div>
                `;
                document.getElementById('profileInfo').innerHTML = html;
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }

    /**
     * Carga sesiones activas
     */
    async loadActiveSessions() {
        try {
            const result = await api.getActiveSessions();

            if (result.success) {
                const sessions = result.data;
                let html = '';

                if (sessions.length === 0) {
                    html = '<p style="color: #666;">No hay sesiones activas</p>';
                } else {
                    sessions.forEach((session, index) => {
                        html += `
                            <div style="padding-bottom: 12px; border-bottom: 1px solid #eee; ${index === sessions.length - 1 ? 'border-bottom: none;' : ''}">
                                <p style="color: #333; font-size: 14px; margin-bottom: 4px;">
                                    ${session.user_agent || 'Dispositivo desconocido'}
                                </p>
                                <p style="color: #666; font-size: 12px;">IP: ${session.ip_address}</p>
                                <p style="color: #999; font-size: 12px;">${UI.formatDate(session.created_at)}</p>
                            </div>
                        `;
                    });
                }

                document.getElementById('sessionsList').innerHTML = html;
            }
        } catch (error) {
            console.error('Error loading sessions:', error);
        }
    }

    /**
     * Página de Gestión de Usuarios (Admin)
     */
    showUsersPage() {
        if (!api.getToken()) {
            window.location.hash = '/login';
            return;
        }

        if (!Auth.hasRole('administrador')) {
            window.location.hash = '/dashboard';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                
                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="flex justify-between items-center mb-8">
                        <h1 class="text-3xl font-bold text-gray-900">Gestión de Usuarios</h1>
                        <button onclick="app.showCreateUserModal()" class="btn btn-primary">
                            + Crear Usuario
                        </button>
                    </div>

                    <div class="card">
                        <div id="usersList">
                            <div class="spinner" style="margin: 20px auto;"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.loadUsersList();
    }

    /**
     * Carga lista de usuarios
     */
    async loadUsersList() {
        const listEl = document.getElementById('usersList');
        if (!listEl) {
            return;
        }

        if (!api.getToken()) {
            window.location.hash = '/login';
            return;
        }

        try {
            const result = await api.getAllUsers();

            if (!result.success) {
                listEl.innerHTML = `<p style="color:#b91c1c; padding:12px;">Error al cargar usuarios: ${this.formatApiErrors(result.errors) || result.message || 'Error desconocido'}</p>`;
                return;
            }

            const users = Array.isArray(result.data) ? result.data : [];
            this.usersCache = users;

            if (users.length === 0) {
                listEl.innerHTML = '<p style="color:#4b5563; padding:12px;">No hay usuarios registrados</p>';
                return;
            }

            let html = `
                <table class="table">
                    <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>Email</th>
                            <th>Rol</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            users.forEach(user => {
                const roleLabel = user.rol_nombre ? this.capitalizeText(user.rol_nombre) : this.getRoleLabel(user.rol_id);
                const isActive = Number(user.activo) === 1 || user.activo === true;
                const statusLabel = isActive ? 'Activo' : 'Inactivo';
                const statusColor = isActive ? '#16a34a' : '#dc2626';
                const toggleLabel = isActive ? 'Inactivar' : 'Activar';
                const userId = this.escapeAttr(user.id_usuario);

                html += `
                    <tr>
                        <td>${user.nombre_completo}</td>
                        <td>${user.email}</td>
                        <td>${roleLabel}</td>
                        <td><span style="color: ${statusColor}; font-weight: 600;">${statusLabel}</span></td>
                        <td style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn btn-secondary btn-small" data-action="edit-user" data-user-id="${userId}">
                                Editar
                            </button>
                            <button class="btn btn-secondary btn-small" data-action="toggle-user-status" data-user-id="${userId}" data-next-active="${isActive ? 0 : 1}">
                                ${toggleLabel}
                            </button>
                        </td>
                    </tr>
                `;
            });

            html += `
                    </tbody>
                </table>
            `;

            listEl.innerHTML = html;

            listEl.querySelectorAll('button[data-action="edit-user"]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.editUser(btn.dataset.userId || '');
                });
            });

            listEl.querySelectorAll('button[data-action="toggle-user-status"]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.toggleUserStatus(btn.dataset.userId || '', btn.dataset.nextActive || '0');
                });
            });
        } catch (error) {
            console.error('Error loading users:', error);
            listEl.innerHTML = `<p style="color:#b91c1c; padding:12px;">Error al cargar usuarios: ${error.message || 'Error de conexión'}</p>`;
        }
    }

    capitalizeText(text) {
        if (!text) {
            return '';
        }
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    escapeAttr(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    formatApiErrors(errors) {
        if (!errors) {
            return '';
        }
        if (typeof errors === 'string') {
            return errors;
        }
        return Object.values(errors).filter(Boolean).join(' | ');
    }

    /**
     * Obtiene etiqueta del rol
     */
    getRoleLabel(rolId) {
        const roles = {
            1: 'Administrador',
            2: 'Recepción',
            3: 'Groomer',
            4: 'Cliente'
        };
        return roles[rolId] || 'Desconocido';
    }

    /**
     * Renderiza navbar
     */
    renderNavbar(user) {
        const menuItems = this.getNavigationItems(user);

        return `
            <nav class="navbar" style="background:#16181F; border-bottom:1px solid #e5e7eb; padding:14px 0;">
                <div class="max-w-7xl mx-auto px-4 flex justify-between items-center">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <a href="#/dashboard" class="nav-brand" style="text-decoration: none; font-weight:700; font-size:18px;">🐾 Pet Spa</a>
                        <span style="color:#6b7280; font-size:14px;">|</span>
                        <span style="color:#fff; font-size:14px; margin-left:12px;">
                            ${this.getRoleLabel(user ? user.rol_id : null)}
                        </span>
                    </div>
                    <div class="nav-menu" style="display: flex; flex-wrap: wrap; gap: 20px; align-items: center;">
                        ${menuItems.map(item => `
                            <a href="#${item.href}" class="btn btn-ghost" 
                            style="padding:10px 16px; border-radius:6px; background:#1A1A2E; color:#fff; text-decoration:none;">
                            ${item.label}
                            </a>
                        `).join('')}
                        <button onclick="app.logout()" class="btn btn-secondary" 
                                style="padding:10px 16px; margin-left:8px;">
                            Salir
                        </button>
                    </div>
                </div>
            </nav>
        `;
    }

    /**
     * Ruta por defecto según rol
     */
    defaultRouteForRole(roleId) {
        const map = {
            1: '/dashboard', // Administrador
            2: '/calendario-maestro', // Recepción
            3: '/mi-agenda-hoy', // Groomer
            4: '/catalogo' // Cliente
        };
        return map[roleId] || '/dashboard';
    }

    /**
     * Middleware ligero para validar acceso a rutas en frontend
     */
    roleCanAccess(path) {
        return this.isRouteAllowedByRole(path);
    }

    /**
     * Dashboards por rol (devuelven HTML)
     */
    showAdminDashboard() {
        return `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:16px; margin-bottom:20px;">
                <div class="card tile"><h3>Reportes</h3><p>Indicadores y métricas</p><a href="#/reportes" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Ventas</h3><p>Seguimiento de ingresos</p><a href="#/ventas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Ocupación</h3><p>Agenda y uso de recursos</p><a href="#/ocupacion" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Configuración de Precios</h3><p>Ajuste de tarifas</p><a href="#/configuracion-precios" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Gestión de Personal</h3><p>Alta y administración</p><a href="#/users" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Inventario</h3><p>Control de insumos</p><a href="#/inventario" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
            </div>
        `;
    }

    async showInventarioPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const currentPath = window.location.hash.slice(1) || '/';
        if (!this.isRouteAllowedByRole(currentPath)) {
            window.location.hash = '/dashboard';
            return;
        }

        const user = api.getUser();
        const appContent = document.getElementById('app');
        appContent.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="page-header" style="margin-bottom:20px;">
                        <h1 style="margin:0 0 8px;">Inventario</h1>
                        <p style="margin:0; color:#6b7280;">Control de productos e insumos en stock.</p>
                    </div>
                    <div id="inventario-table-container" class="card" style="padding:20px; min-height:240px;">
                        <p style="margin:0; color:#6b7280;">Cargando inventario...</p>
                    </div>
                </div>
            </div>
        `;

        try {
            const result = await api.get('/inventario');
            const container = document.getElementById('inventario-table-container');

            if (!result || !result.success) {
                container.innerHTML = `<p style="color:#b91c1c;">No se pudo cargar el inventario. Intenta de nuevo o contacta al administrador.</p>`;
                return;
            }

            const productos = Array.isArray(result.data) ? result.data : [];
            if (!productos.length) {
                container.innerHTML = `<p style="color:#374151;">No hay productos activos en el inventario.</p>`;
                return;
            }

            const rows = productos.map((item) => {
                const lowStock = Number(item.stock_actual) < Number(item.stock_minimo);
                const badge = lowStock
                    ? '<span style="display:inline-flex; padding:4px 8px; border-radius:999px; background:#fee2e2; color:#991b1b; font-size:12px; font-weight:600;">Bajo stock</span>'
                    : '<span style="display:inline-flex; padding:4px 8px; border-radius:999px; background:#d1fae5; color:#166534; font-size:12px; font-weight:600;">Suficiente</span>';

                return `
                    <tr>
                        <td>${this.escapeAttr(item.nombre)}</td>
                        <td>${this.escapeAttr(item.categoria)}</td>
                        <td style="text-align:right;">${Number(item.stock_actual).toLocaleString('es-BO')}</td>
                        <td style="text-align:right;">${Number(item.stock_minimo).toLocaleString('es-BO')}</td>
                        <td style="text-align:right;">${Number(item.precio_venta).toLocaleString('es-BO', { style: 'currency', currency: 'BOB' })}</td>
                        <td>${this.escapeAttr(item.unidad_medida)}</td>
                        <td>${item.es_insumo_grooming == 1 ? 'Insumo' : 'Producto'}</td>
                        <td>${badge}</td>
                    </tr>
                `;
            }).join('');

            container.innerHTML = `
                <div style="overflow-x:auto;">
                    <table style="width:100%; border-collapse:collapse; min-width:900px;">
                        <thead>
                            <tr style="background:#2C3E50; color:6C5B7B; text-align:left;">
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb;">Nombre</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb;">Categoría</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb; text-align:right;">Stock actual</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb; text-align:right;">Stock mínimo</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb; text-align:right;">Precio</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb;">Unidad</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb;">Tipo</th>
                                <th style="padding:12px 14px; border-bottom:1px solid #e5e7eb;">Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (error) {
            const container = document.getElementById('inventario-table-container');
            container.innerHTML = `<p style="color:#b91c1c;">Error cargando el inventario: ${this.escapeAttr(error.message || 'Error de conexión')}</p>`;
        }
    }

    showRecepcionDashboard() {
        return `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:16px; margin-bottom:20px;">
                <div class="card tile"><h3>Calendario Maestro</h3><p>Agenda operativa</p><a href="#/calendario-maestro" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Registro de Clientes</h3><p>Alta y edición</p><a href="#/registro-clientes-mascotas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Registro de Mascotas</h3><p>Administrar mascotas</p><a href="#/registro-clientes-mascotas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Confirmación de Citas</h3><p>Confirmar o reprogramar</p><a href="#/confirmacion-citas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Pagos</h3><p>Registrar cobros</p><a href="#/pagos" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Facturación</h3><p>Comprobantes y facturas</p><a href="#/facturacion" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
            </div>
        `;
    }

    showGroomerDashboard() {
        return `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:16px; margin-bottom:20px;">
                <div class="card tile"><h3>Mi Agenda de Hoy</h3><p>Citas asignadas</p><a href="#/mi-agenda-hoy" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Fichas Activas</h3><p>Servicios en curso</p><a href="#/fichas-activas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Checklist</h3><p>Tareas por servicio</p><a href="#/checklist" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Galería de Fotos</h3><p>Antes / Después</p><a href="#/galeria-fotos" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Insumos Asignados</h3><p>Materiales para el trabajo</p><a href="#/insumos-asignados" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
            </div>
        `;
    }

    showClienteDashboard() {
        return `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:16px; margin-bottom:20px;">
                <div class="card tile"><h3>Catálogo</h3><p>Productos y servicios</p><a href="#/catalogo" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Solicitar Cita</h3><p>Agendar servicio</p><a href="#/solicitar-cita" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Mis Mascotas</h3><p>Ver y editar</p><a href="#/mis-mascotas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Historial</h3><p>Servicios anteriores</p><a href="#/historial" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Perfil</h3><p>Mi información</p><a href="#/profile" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
            </div>
        `;
    }

    /**
     * Logout
     */
    async logout() {
        await Auth.logout();
        this.isAuthenticated = false;
        window.location.hash = '/login';
    }

    /**
     * Edita un usuario
     */
    editUser(usuarioId) {
        const user = this.usersCache.find(u => String(u.id_usuario) === String(usuarioId));

        if (!user) {
            UI.alert('No se encontró el usuario seleccionado', 'error');
            return;
        }

        if (![2, 3].includes(Number(user.rol_id))) {
            UI.alert('Solo se pueden editar empleados de Recepción o Groomer', 'error');
            return;
        }

        const modal = document.createElement('div');
        modal.id = 'editStaffModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Editar Empleado</h2>
                    <button onclick="document.getElementById('editStaffModal').remove()" class="btn-close">✕</button>
                </div>
                <div class="modal-body">
                    <form id="editStaffForm" data-user-id="${this.escapeAttr(user.id_usuario)}" onsubmit="app.submitEditUser(event)">
                        <div class="form-group">
                            <label for="edit_nombre_completo">Nombre Completo *</label>
                            <input type="text" id="edit_nombre_completo" name="nombre_completo" required value="${this.escapeAttr(user.nombre_completo)}">
                        </div>

                        <div class="form-group">
                            <label for="edit_email">Email *</label>
                            <input type="email" id="edit_email" name="email" required value="${this.escapeAttr(user.email)}">
                        </div>

                        <div class="form-group">
                            <label for="edit_telefono">Teléfono</label>
                            <input type="tel" id="edit_telefono" name="telefono" value="${this.escapeAttr(user.telefono)}">
                        </div>

                        <div class="form-group">
                            <label for="edit_ci">Cédula de Identidad (CI)</label>
                            <input type="text" id="edit_ci" name="ci" value="${this.escapeAttr(user.ci)}">
                        </div>

                        <div class="form-group">
                            <label for="edit_rol_id">Rol *</label>
                            <select id="edit_rol_id" name="rol_id" required>
                                <option value="2" ${Number(user.rol_id) === 2 ? 'selected' : ''}>Recepción</option>
                                <option value="3" ${Number(user.rol_id) === 3 ? 'selected' : ''}>Groomer</option>
                            </select>
                        </div>

                        <div class="form-actions" style="margin-top: 20px; display: flex; gap: 10px;">
                            <button type="submit" class="btn btn-primary" id="editSubmitBtn">Guardar cambios</button>
                            <button type="button" onclick="document.getElementById('editStaffModal').remove()" class="btn btn-secondary">Cancelar</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        this.addModalStyles();
    }

    async submitEditUser(event) {
        event.preventDefault();

        const form = document.getElementById('editStaffForm');
        const submitBtn = document.getElementById('editSubmitBtn');
        const formData = new FormData(form);
        const usuarioId = form ? (form.dataset.userId || '') : '';

        if (!usuarioId) {
            UI.alert('No se pudo identificar el usuario a editar', 'error');
            return;
        }

        const data = {
            nombre_completo: formData.get('nombre_completo'),
            email: formData.get('email'),
            telefono: formData.get('telefono'),
            ci: formData.get('ci'),
            rol_id: parseInt(formData.get('rol_id'), 10)
        };

        if (![2, 3].includes(data.rol_id)) {
            UI.alert('Rol inválido. Solo Recepción o Groomer', 'error');
            return;
        }

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Guardando...';

            const result = await api.updateUser(usuarioId, data);

            if (result.success) {
                UI.alert('Empleado actualizado correctamente', 'success');
                document.getElementById('editStaffModal').remove();
                await this.loadUsersList();
            } else {
                UI.alert(this.formatApiErrors(result.errors) || result.message || 'Error al actualizar empleado', 'error');
            }
        } catch (error) {
            console.error('Error updating user:', error);
            UI.alert('Error al actualizar empleado: ' + (error.message || 'Error de conexión'), 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Guardar cambios';
        }
    }

    async toggleUserStatus(usuarioId, activo) {
        try {
            const result = await api.changeUserStatus(usuarioId, Boolean(Number(activo)));

            if (result.success) {
                UI.alert(result.message || 'Estado actualizado', 'success');
                await this.loadUsersList();
            } else {
                UI.alert(this.formatApiErrors(result.errors) || result.message || 'No se pudo cambiar el estado', 'error');
            }
        } catch (error) {
            console.error('Error changing user status:', error);
            UI.alert('Error al cambiar estado: ' + (error.message || 'Error de conexión'), 'error');
        }
    }

    /**
     * Muestra modal de crear empleado (solo admin)
     */
    showCreateUserModal() {
        if (!Auth.hasRole('administrador')) {
            UI.alert('No tienes permisos para esta acción', 'error');
            return;
        }

        const modal = document.createElement('div');
        modal.id = 'createStaffModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Crear Nuevo Empleado</h2>
                    <button onclick="document.getElementById('createStaffModal').remove()" class="btn-close">✕</button>
                </div>
                <div class="modal-body">
                    <form id="createStaffForm" onsubmit="app.submitCreateStaff(event)">
                        <div class="form-group">
                            <label for="nombre_completo">Nombre Completo *</label>
                            <input type="text" id="nombre_completo" name="nombre_completo" required
                                   placeholder="Ej: Juan García López">
                        </div>

                        <div class="form-group">
                            <label for="email" class="text-white">Email *</label>
                            <input type="email" id="email" name="email" class="form-input" value="" autocomplete="off" required
                                   placeholder="ej@ejemplo.com">
                        </div>

                        <div class="form-group">
                            <label for="rol_id">Rol *</label>
                            <select id="rol_id" name="rol_id" required>
                                <option value="">-- Selecciona un rol --</option>
                                <option value="2">Recepción</option>
                                <option value="3">Groomer</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="ci" class="text-white">Cédula de Identidad (CI)</label>
                            <input type="text" id="ci" name="ci" class="form-input"
                                   placeholder="Ej: 1.234.567-8">
                        </div>

                        <div class="form-group">
                            <label for="telefono" class="text-white">Teléfono *</label>
                            <input type="tel" id="telefono" name="telefono" class="form-input" required
                                   placeholder="Ej: +598 99 123456">
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                    <label for="password" class="text-white">Contraseña *</label>
                                    <input type="password" id="password" name="password" class="form-input" required
                                        placeholder="Mín. 8 caracteres">
                                <small style="color: #666; margin-top: 4px; display: block;">
                                        Debe contener: mayúscula, minúscula, número y carácter especial
                                </small>
                            </div>

                            <div class="form-group">
                                    <label for="password_confirmation" class="text-white">Confirmar Contraseña *</label>
                                    <input type="password" id="password_confirmation" name="password_confirmation" class="form-input" required
                                        placeholder="Repite la contraseña">
                            </div>
                        </div>

                        <div class="form-group" id="passwordMessage" style="display: none; margin-top: 8px; padding: 8px; border-radius: 4px;"></div>
                        <div id="createStaffFormMessage" class="form-group" style="display: none; margin-top: 8px; padding: 10px; border-radius: 4px;"></div>

                        <div class="form-actions" style="margin-top: 20px; display: flex; gap: 10px;">
                            <button type="submit" class="btn btn-primary" id="submitBtn">
                                Crear Empleado
                            </button>
                            <button type="button" onclick="document.getElementById('createStaffModal').remove()" class="btn btn-secondary">
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Agregar estilos al modal
        this.addModalStyles();

        // Validar coincidencia de contraseñas en tiempo real
        const passwordInput = document.getElementById('password');
        const passwordConfirmInput = document.getElementById('password_confirmation');
        const passwordMessage = document.getElementById('passwordMessage');

        const validatePasswords = () => {
            if (passwordInput.value && passwordConfirmInput.value) {
                if (passwordInput.value === passwordConfirmInput.value) {
                    passwordMessage.style.display = 'block';
                    passwordMessage.style.backgroundColor = '#d4edda';
                    passwordMessage.style.color = '#155724';
                    passwordMessage.textContent = '✓ Las contraseñas coinciden';
                } else {
                    passwordMessage.style.display = 'block';
                    passwordMessage.style.backgroundColor = '#f8d7da';
                    passwordMessage.style.color = '#721c24';
                    passwordMessage.textContent = '✗ Las contraseñas no coinciden';
                }
            } else {
                passwordMessage.style.display = 'none';
            }
        };

        passwordInput.addEventListener('input', validatePasswords);
        passwordConfirmInput.addEventListener('input', validatePasswords);
    }

    /**
     * Agrega estilos dinámicos para el modal
     */
    addModalStyles() {
        if (document.getElementById('modalStyles')) return;

        const style = document.createElement('style');
        style.id = 'modalStyles';
        style.textContent = `
            .modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 1000;
            }

            .modal-content {
                background: var(--bg-card);
                border-radius: 8px;
                box-shadow: 0 8px 40px rgba(0, 0, 0, 0.4);
                width: 90%;
                max-width: 600px;
                max-height: 90vh;
                overflow-y: auto;
                border: 2px solid rgba(157,78,221,0.18);
            }

            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px;
                border-bottom: 1px solid #eee;
            }

            .modal-header h2 {
                margin: 0;
                font-size: 24px;
                color: var(--text-light);
            }

            .btn-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: var(--text-muted);
            }

            .btn-close:hover {
                color: #333;
            }

            .modal-body {
                padding: 20px;
            }

            .form-group {
                margin-bottom: 16px;
            }

            .form-group label {
                display: block;
                margin-bottom: 6px;
                font-weight: 500;
                color: var(--text-light);
            }

            .form-group input,
            .form-group select {
                width: 100%;
                padding: 10px;
                border: 2px solid rgba(45,45,68,0.6);
                border-radius: 4px;
                font-size: 14px;
                box-sizing: border-box;
                background: rgba(10,10,20,0.6);
                color: var(--text-light);
            }

            .form-group input:focus,
            .form-group select:focus {
                outline: none;
                border-color: var(--primary);
                box-shadow: 0 0 12px rgba(157, 78, 221, 0.35), inset 0 0 8px rgba(157,78,221,0.06);
            }

            .form-row {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 16px;
            }

            .form-actions {
                display: flex;
                gap: 10px;
            }

            .form-actions button {
                flex: 1;
            }

            @media (max-width: 600px) {
                .modal-content {
                    width: 95%;
                }

                .form-row {
                    grid-template-columns: 1fr;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Envía formulario de crear empleado
     */
    async submitCreateStaff(event) {
        event.preventDefault();

        const form = document.getElementById('createStaffForm');
        const submitBtn = document.getElementById('submitBtn');
        const messageBox = document.getElementById('createStaffFormMessage');
        const formData = new FormData(form);

        const showMessage = (text, type = 'error') => {
            if (!messageBox) return;
            messageBox.style.display = 'block';
            messageBox.style.backgroundColor = type === 'success' ? '#d4edda' : '#f8d7da';
            messageBox.style.color = type === 'success' ? '#155724' : '#721c24';
            messageBox.style.border = `1px solid ${type === 'success' ? '#c3e6cb' : '#f5c6cb'}`;
            messageBox.textContent = text;
        };

        const clearMessage = () => {
            if (!messageBox) return;
            messageBox.textContent = '';
            messageBox.style.display = 'none';
        };

        const data = {
            nombre_completo: formData.get('nombre_completo'),
            email: formData.get('email'),
            rol_id: parseInt(formData.get('rol_id')),
            ci: formData.get('ci'),
            telefono: formData.get('telefono'),
            password: formData.get('password'),
            password_confirmation: formData.get('password_confirmation')
        };

        // Validaciones básicas
        if (data.password !== data.password_confirmation) {
            const message = 'Las contraseñas no coinciden';
            UI.alert(message, 'error');
            showMessage(message, 'error');
            return;
        }

        if (data.password.length < 8) {
            const message = 'La contraseña debe tener mínimo 8 caracteres';
            UI.alert(message, 'error');
            showMessage(message, 'error');
            return;
        }

        const passwordHasUppercase = /[A-Z]/.test(data.password);
        const passwordHasNumber = /[0-9]/.test(data.password);
        const passwordHasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(data.password);

        if (!passwordHasUppercase || !passwordHasNumber || !passwordHasSpecial) {
            const message = 'La contraseña debe incluir mayúscula, número y carácter especial';
            UI.alert(message, 'error');
            showMessage(message, 'error');
            return;
        }

        if (![2, 3].includes(data.rol_id)) {
            const message = 'Rol inválido. Solo puedes crear Recepción o Groomer';
            UI.alert(message, 'error');
            showMessage(message, 'error');
            return;
        }

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creando...';
            clearMessage();

            const result = await api.createStaff(data);

            if (result.success) {
                UI.alert('Empleado creado correctamente', 'success');
                showMessage('Empleado creado correctamente', 'success');
                document.getElementById('createStaffModal').remove();
                await this.loadUsersList();
            } else {
                const errorDetails = this.formatApiErrors(result.errors);
                const message = errorDetails ? `${result.message || 'Error al crear empleado'}: ${errorDetails}` : (result.message || 'Error al crear empleado');
                UI.showValidationErrors(result.errors || {});
                UI.alert(message, 'error');
                showMessage(message, 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            const message = 'Error al crear empleado: ' + error.message;
            UI.alert(message, 'error');
            showMessage(message, 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Crear Empleado';
        }
    }
}

// Instancia global de la app
const app = new PetSpaApp();

// Inicia la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
