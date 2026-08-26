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
        router.register('/reportes', () => this.showReportesPage());
        router.register('/ventas', () => this.showModulePage('Ventas', 'Seguimiento de ingresos y cierres', ['Solo administrador', 'Panel de ventas', 'Historial comercial']));
        router.register('/ocupacion', () => this.showReceptionCitasPage());
        router.register('/horarios', () => this.showHorariosPage());
        router.register('/configuracion-precios', () => this.showConfiguracionPreciosPage());
        router.register('/inventario', () => this.showInventarioPage());
        router.register('/recepcion/clientes', () => this.showReceptionClientesPage());
        router.register('/calendario-maestro', () => this.showReceptionCitasPage());
        router.register('/registro-clientes-mascotas', () => this.showReceptionClientesPage());
        router.register('/confirmacion-citas', () => this.showReceptionCitasPage());
        router.register('/pagos', () => this.showReceptionPagosPage());
        router.register('/facturacion', () => this.showReceptionFacturacionPage());
        router.register('/mi-agenda-hoy', () => this.showMiAgendaPage());
        router.register('/fichas-activas', () => this.showFichasActivasPage());
        router.register('/checklist', () => this.showChecklistPage());
        router.register('/groomer/servicio', () => this.showServicioPage());
        router.register('/galeria-fotos', () => this.showGaleriaFotosPage());
        router.register('/insumos-asignados', () => this.showInsumosAsignadosPage());
        router.register('/catalogo', () => this.showCatalogoPage());
        router.register('/solicitar-cita', () => this.showSolicitarCitaPage());
        router.register('/mis-mascotas', () => this.showMisMascotasPage());
        router.register('/historial', () => this.showHistorialClientePage());
        router.register('/notificaciones', () => this.showNotificacionesPage());
        router.register('/', () => this.showHomePage());
    }

    /**
     * Ruteador principal
     */
    route() {
        const hash = window.location.hash.slice(1) || '/';
        const app = document.getElementById('app');

        if (!app) return;

        // Extraer la ruta (sin query params)
        const basePath = hash.split('?')[0];

        // Rutas públicas
        const publicRoutes = ['/login', '/register', '/verify-email', '/forgot-password', '/reset-password', '/'];

        if (!this.isAuthenticated && !publicRoutes.includes(basePath)) {
            window.location.hash = '/login';
            return;
        }

        if (this.isAuthenticated && ['/login', '/register'].includes(basePath)) {
            window.location.hash = '/dashboard';
            return;
        }

        if (this.isAuthenticated && !this.isRouteAllowedByRole(basePath)) {
            window.location.hash = '/dashboard';
            return;
        }

        let handler = router.routes[basePath];
        if (!handler) {
            // Buscar rutas registradas que sean prefijos (p.ej. /groomer/servicio/:id -> /groomer/servicio)
            for (const routeKey in router.routes) {
                if (routeKey === '/') continue;
                if (basePath === routeKey) {
                    handler = router.routes[routeKey];
                    break;
                }
                if (basePath.startsWith(routeKey + '/')) {
                    handler = router.routes[routeKey];
                    break;
                }
            }
        }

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

        if (Auth.hasRole('administrador')) {
            this.loadAdminDashboard();
        }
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
                { label: 'Reportes y Ventas', href: '/reportes' },
                { label: 'Gestión de Citas', href: '/ocupacion' },
                { label: 'Clientes', href: '/recepcion/clientes' },
                { label: 'Gestión de horarios', href: '/horarios' },
                { label: 'Configuración de precios', href: '/configuracion-precios' },
                { label: 'Gestión de personal', href: '/users' },
                { label: 'Inventario', href: '/inventario' }
            ],
            2: [
                { label: 'Calendario maestro', href: '/calendario-maestro' },
                { label: 'Gestión de horarios', href: '/horarios' },
                { label: 'Registro clientes y mascotas', href: '/registro-clientes-mascotas' },
                { label: 'Pagos', href: '/pagos' },
                { label: 'Facturación', href: '/facturacion' }
            ],
            3: [
                { label: 'Mi agenda de hoy', href: '/mi-agenda-hoy' },
                { label: 'Servicios activos', href: '/fichas-activas' },
                { label: 'Galería de fotos', href: '/galeria-fotos' },
                { label: 'Insumos', href: '/insumos-asignados' }
            ],
            4: [
                { label: 'Catálogo', href: '/catalogo' },
                { label: 'Solicitar cita', href: '/solicitar-cita' },
                { label: 'Mis mascotas', href: '/mis-mascotas' },
                { label: 'Historial de servicios', href: '/historial' },
                { label: 'Notificaciones', href: '/notificaciones' },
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
            '/groomer/servicio': [3],
            '/users': [1],
            '/reportes': [1],
            '/ventas': [1],
            '/ocupacion': [1],
            '/horarios': [1, 2],
            '/configuracion-precios': [1],
            '/inventario': [1],
            '/calendario-maestro': [1, 2],
            '/recepcion/citas': [1, 2],
            '/recepcion/clientes': [1, 2],
            '/registro-clientes-mascotas': [2],
            '/confirmacion-citas': [1, 2],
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
            '/notificaciones': [4],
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
                                <p style="color: #c1bfbf;">Módulo visible para ${this.getRoleLabel(user.rol_id)}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Página de reportes administrativos
     */
    async showReportesPage() {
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
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Reportes y Ventas</h1>
                            <p class="text-gray-600 mt-2">Datos reales de ventas, citas y productos en stock.</p>
                        </div>
                        <button type="button" id="refreshReportesBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="reportesStatus" class="mb-6"></div>

                    <div id="ventasMesCard" class="card mb-6"></div>
                    <div id="citasPorEstadoCard" class="card mb-6"></div>
                    <div id="productosStockCard" class="card mb-6"></div>
                </div>
            </div>
        `;

        const statusEl = document.getElementById('reportesStatus');
        const ventasMesCard = document.getElementById('ventasMesCard');
        const citasPorEstadoCard = document.getElementById('citasPorEstadoCard');
        const productosStockCard = document.getElementById('productosStockCard');
        const refreshBtn = document.getElementById('refreshReportesBtn');

        const renderEmpty = (message) => `
            <div class="card">
                <p style="margin:0; color:var(--text-light);">${this.escapeAttr(message)}</p>
            </div>
        `;

        const renderVentasMes = (ventas) => {
            const total = Number(ventas.total || 0).toFixed(2);
            const count = Number(ventas.cantidad || 0);

            return `
                <div class="card">
                    <h3 class="card-header">Ventas del mes</h3>
                    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:16px; margin-top:16px;">
                        <div class="card" style="padding:18px;">
                            <p style="margin:0; font-size:14px; color:var(--text-muted);">Total facturado</p>
                            <p style="margin:8px 0 0; font-size:30px; font-weight:700;">$${this.escapeAttr(total)}</p>
                        </div>
                        <div class="card" style="padding:18px;">
                            <p style="margin:0; font-size:14px; color:var(--text-muted);">Ventas registradas</p>
                            <p style="margin:8px 0 0; font-size:30px; font-weight:700;">${this.escapeAttr(String(count))}</p>
                        </div>
                    </div>
                </div>
            `;
        };

        const renderCitasPorEstado = (items) => {
            if (!items.length) {
                return renderEmpty('No hay citas registradas');
            }

            return `
                <div class="card">
                    <h3 class="card-header">Citas por estado</h3>
                    <div style="overflow-x:auto; margin-top:16px;">
                        <table class="table" style="min-width:320px;">
                            <thead>
                                <tr>
                                    <th>Estado</th>
                                    <th>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${items.map(item => `
                                    <tr>
                                        <td>${this.escapeAttr(item.estado || 'Desconocido')}</td>
                                        <td>${this.escapeAttr(String(item.cantidad || 0))}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        };

        const renderProductosBajoStock = (items) => {
            if (!items.length) {
                return renderEmpty('No hay productos bajo stock mínimo');
            }

            return `
                <div class="card">
                    <h3 class="card-header">Productos bajo stock</h3>
                    <div style="overflow-x:auto; margin-top:16px;">
                        <table class="table" style="min-width:320px;">
                            <thead>
                                <tr>
                                    <th>Nombre</th>
                                    <th>Stock actual</th>
                                    <th>Stock mínimo</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${items.map(item => `
                                    <tr>
                                        <td>${this.escapeAttr(item.nombre || 'Sin nombre')}</td>
                                        <td>${this.escapeAttr(String(item.stock_actual || 0))}</td>
                                        <td>${this.escapeAttr(String(item.stock_minimo || 0))}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        };

        const loadReportes = async () => {
            UI.showLoading(statusEl);
            ventasMesCard.innerHTML = '';
            citasPorEstadoCard.innerHTML = '';
            productosStockCard.innerHTML = '';

            try {
                const result = await api.getAdminReportes();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar los reportes');
                }

                const data = result.data || {};
                ventasMesCard.innerHTML = renderVentasMes(data.ventas_mes || {});
                citasPorEstadoCard.innerHTML = renderCitasPorEstado(Array.isArray(data.citas_por_estado) ? data.citas_por_estado : []);
                productosStockCard.innerHTML = renderProductosBajoStock(Array.isArray(data.productos_bajo_stock) ? data.productos_bajo_stock : []);
                statusEl.innerHTML = '';
            } catch (error) {
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>${this.escapeAttr(error.message || 'Error al cargar los reportes')}</span>
                    </div>
                `;
            }
        };

        refreshBtn.addEventListener('click', loadReportes);
        loadReportes();
    }

    /**
     * Página de Configuración de Precios (Servicios)
     */
    async showConfiguracionPreciosPage() {
        if (!this.isAuthenticated) {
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
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Configuración de Precios</h1>
                            <p class="text-gray-600 mt-2">Gestiona los servicios y sus tarifas</p>
                        </div>
                        <button onclick="app.showCreateServicioModal()" class="btn btn-primary">
                            + Nuevo Servicio
                        </button>
                    </div>

                    <div id="serviciosContainer" class="card">
                        <div class="spinner" style="margin: 20px auto;"></div>
                    </div>
                </div>
            </div>
        `;

        this.loadServicios();
    }

    /**
     * Cargar lista de servicios
     */
    async loadServicios() {
        const container = document.getElementById('serviciosContainer');
        if (!container) return;

        try {
            const result = await api.getServicios();
            if (!result || !result.success) {
                const errorMsg = result?.message || result?.error || 'Error al cargar servicios';
                const raw = result?.rawResponse ? ` - ${this.escapeHtml(result.rawResponse)}` : '';
                container.innerHTML = `<div class="alert alert-danger">${this.escapeHtml(errorMsg)}${raw}</div>`;
                return;
            }

            const servicios = result.data || [];

            if (!servicios.length) {
                container.innerHTML = `<p style="text-align:center; color:#6b7280;">No hay servicios registrados</p>`;
                return;
            }

            let html = `
                <div class="table-responsive">
                    <table class="table" style="width:100%;">
                        <thead>
                            <tr>
                                <th>Nombre</th>
                                <th>Descripción</th>
                                <th>Duración (min)</th>
                                <th>Precio</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

            servicios.forEach(s => {
                const estado = s.activo ? 'Activo' : 'Inactivo';
                const estadoColor = s.activo ? '#10b981' : '#ef4444';
                const btnEstado = s.activo ? 'Desactivar' : 'Activar';
                const btnEstadoClass = s.activo ? 'btn-secondary' : 'btn-success';

                html += `
                    <tr style="border-bottom:1px solid #e5e7eb;">
                        <td style="padding:12px; font-weight:500;">${this.escapeHtml(s.nombre)}</td>
                        <td style="padding:12px; font-size:14px;">${this.escapeHtml(s.descripcion || '')}</td>
                        <td style="padding:12px; text-align:center;">${s.duracion_minutos}</td>
                        <td style="padding:12px; font-weight:600;">$${parseFloat(s.precio).toFixed(2)}</td>
                        <td style="padding:12px;">
                            <span style="background:${estadoColor}; color:#fff; padding:4px 8px; border-radius:4px; font-size:12px;">
                                ${estado}
                            </span>
                        </td>
                        <td style="padding:12px;">
                            <button onclick="app.showEditServicioModal('${this.escapeAttr(s.id_servicio)}', '${this.escapeAttr(s.nombre)}', '${this.escapeAttr(s.descripcion || '')}', ${s.duracion_minutos}, ${parseFloat(s.precio)})" class="btn btn-sm btn-secondary" style="margin-right:4px;">Editar</button>
                            <button onclick="app.toggleServicioEstado('${this.escapeAttr(s.id_servicio)}', ${s.activo ? 0 : 1})" class="btn btn-sm ${btnEstadoClass}">${btnEstado}</button>
                        </td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                </div>
            `;

            container.innerHTML = html;
        } catch (error) {
            container.innerHTML = `<div class="alert alert-danger">Error: ${this.escapeAttr(error.message || 'Error desconocido')}</div>`;
        }
    }

    /**
     * Modal para crear nuevo servicio
     */
    showCreateServicioModal() {
        const modal = document.createElement('div');
        modal.id = 'createServicioModal';
        modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); display:flex; align-items:center; justify-content:center; z-index:1000;';

        modal.innerHTML = `
            <div class="card" style="width:90%; max-width:500px; max-height:90vh; overflow-y:auto;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                    <h2 class="text-2xl font-bold" style="margin:0;">Nuevo Servicio</h2>
                    <button onclick="document.getElementById('createServicioModal').remove()" style="background:none; border:none; font-size:24px; cursor:pointer;">×</button>
                </div>

                <form id="createServicioForm">
                    <div class="form-group">
                        <label class="form-label">Nombre del Servicio</label>
                        <input type="text" name="nombre" class="form-input" placeholder="Ej: Baño y corte" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Descripción</label>
                        <textarea name="descripcion" class="form-input" placeholder="Descripción del servicio" style="min-height:80px;"></textarea>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Duración (minutos)</label>
                        <input type="number" name="duracion_minutos" class="form-input" placeholder="60" min="1" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Precio</label>
                        <input type="number" name="precio" class="form-input" placeholder="0.00" step="0.01" min="0.01" required>
                    </div>

                    <div style="display:flex; gap:8px;">
                        <button type="submit" class="btn btn-primary" style="flex:1;">Guardar</button>
                        <button type="button" onclick="document.getElementById('createServicioModal').remove()" class="btn btn-secondary" style="flex:1;">Cancelar</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('createServicioForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = {
                nombre: document.querySelector('#createServicioForm input[name="nombre"]').value,
                descripcion: document.querySelector('#createServicioForm textarea[name="descripcion"]').value,
                duracion_minutos: parseInt(document.querySelector('#createServicioForm input[name="duracion_minutos"]').value),
                precio: parseFloat(document.querySelector('#createServicioForm input[name="precio"]').value)
            };

            try {
                const result = await api.createServicio(formData);
                if (result && result.success) {
                    modal.remove();
                    await this.loadServicios();
                    alert('Servicio creado correctamente');
                } else {
                    alert('Error al crear servicio: ' + (result?.error || 'Error desconocido'));
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    /**
     * Modal para editar servicio
     */
    showEditServicioModal(id, nombre, descripcion, duracion, precio) {
        const modal = document.createElement('div');
        modal.id = 'editServicioModal';
        modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); display:flex; align-items:center; justify-content:center; z-index:1000;';

        modal.innerHTML = `
            <div class="card" style="width:90%; max-width:500px; max-height:90vh; overflow-y:auto;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                    <h2 class="text-2xl font-bold" style="margin:0;">Editar Servicio</h2>
                    <button onclick="document.getElementById('editServicioModal').remove()" style="background:none; border:none; font-size:24px; cursor:pointer;">×</button>
                </div>

                <form id="editServicioForm">
                    <div class="form-group">
                        <label class="form-label">Nombre del Servicio</label>
                        <input type="text" name="nombre" class="form-input" value="${this.escapeAttr(nombre)}" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Descripción</label>
                        <textarea name="descripcion" class="form-input" style="min-height:80px;">${this.escapeHtml(descripcion)}</textarea>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Duración (minutos)</label>
                        <input type="number" name="duracion_minutos" class="form-input" value="${duracion}" min="1" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Precio</label>
                        <input type="number" name="precio" class="form-input" value="${precio.toFixed(2)}" step="0.01" min="0.01" required>
                    </div>

                    <div style="display:flex; gap:8px;">
                        <button type="submit" class="btn btn-primary" style="flex:1;">Guardar Cambios</button>
                        <button type="button" onclick="document.getElementById('editServicioModal').remove()" class="btn btn-secondary" style="flex:1;">Cancelar</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('editServicioForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = {
                nombre: document.querySelector('#editServicioForm input[name="nombre"]').value,
                descripcion: document.querySelector('#editServicioForm textarea[name="descripcion"]').value,
                duracion_minutos: parseInt(document.querySelector('#editServicioForm input[name="duracion_minutos"]').value),
                precio: parseFloat(document.querySelector('#editServicioForm input[name="precio"]').value)
            };

            try {
                const result = await api.updateServicio(id, formData);
                if (result && result.success) {
                    modal.remove();
                    await this.loadServicios();
                    alert('Servicio actualizado correctamente');
                } else {
                    alert('Error al actualizar servicio: ' + (result?.error || 'Error desconocido'));
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    }

    /**
     * Cambiar estado de servicio (activo/inactivo)
     */
    async toggleServicioEstado(id, nuevoEstado) {
        if (!confirm(`¿Deseas ${nuevoEstado ? 'activar' : 'desactivar'} este servicio?`)) {
            return;
        }

        try {
            const result = await api.updateServicioEstado(id, nuevoEstado ? true : false);
            if (result && result.success) {
                await this.loadServicios();
                alert('Estado actualizado correctamente');
            } else {
                alert('Error al actualizar estado: ' + (result?.error || 'Error desconocido'));
            }
        } catch (error) {
            alert('Error: ' + error.message);
        }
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
                    <h1 class="text-3xl font-bold text-gray-900 mb-8" style="color:#a78bfa;">Mi Perfil</h1>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div class="card text-center" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                            <div class="text-6xl mb-4">👤</div>
                            <h3 class="font-semibold text-gray-900" style="color:#e2e8f0;">${user.nombre_completo}</h3>
                            <p class="text-gray-600 text-sm" style="color:#e2e8f0;">${user.email}</p>
                                <p class="text-gray-500 text-sm mt-2" style="color:#94a3b8;">${this.getRoleLabel(user.rol_id)}</p>
                        </div>

                        <div class="card md:col-span-2" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                            <h3 class="card-header" style="color:#a78bfa;">Información Personal</h3>
                            <div id="profileInfo">
                                <div class="spinner" style="margin: 20px auto;"></div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                            <h3 class="card-header" style="color:#fff;">Cambiar Contraseña</h3>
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

                        <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                            <h3 class="card-header" style="color:#fff;">Sesiones Activas</h3>
                            <div id="sessionsList"style="color:#fff;>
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
                            <span style="color: #c4b5fd; font-size: 14px;">Email:</span>
                            <p style="color: #e2e8f0; font-weight: 500;">${data.email}</p>
                        </div>
                        <div style="margin-bottom: 16px;">
                            <span style="color: #c4b5fd; font-size: 14px;">Teléfono:</span>
                            <p style="color: #e2e8f0; font-weight: 500;">${data.telefono || 'No especificado'}</p>
                        </div>
                        <div style="margin-bottom: 16px;">
                            <span style="color: #c4b5fd; font-size: 14px;">Cédula:</span>
                            <p style="color: #e2e8f0; font-weight: 500;">${data.ci || 'No especificado'}</p>
                        </div>
                        <div style="margin-bottom: 16px;">
                            <span style="color: #c4b5fd; font-size: 14px;">Dirección:</span>
                            <p style="color: #e2e8f0; font-weight: 500;">${data.direccion_fisica || 'No especificado'}</p>
                        </div>
                        <div>
                            <span style="color: #c4b5fd; font-size: 14px;">Miembro desde:</span>
                            <p style="color: #e2e8f0; font-weight: 500;">${UI.formatDate(data.fecha_registro)}</p>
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
                                <p style="color: #c3bfbf; font-size: 14px; margin-bottom: 4px;">
                                    ${session.user_agent || 'Dispositivo desconocido'}
                                </p>
                                <p style="color: #fff; font-size: 12px;">IP: ${session.ip_address}</p>
                                <p style="color: #fff; font-size: 12px;">${UI.formatDate(session.created_at)}</p>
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

            if (this.isUnauthorizedResult(result)) {
                return;
            }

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

    escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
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

    isUnauthorizedResult(result) {
        return !!(result && result.unauthorized);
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
            <nav class="navbar" style="background:##16181F;border-bottom:1px solid #e5e7eb;padding:10px 0;">
                <div class="max-w-7xl mx-auto px-4 flex justify-between items-center">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <a href="#/dashboard" class="nav-brand" style="text-decoration: none; font-weight:700; font-size:18px;">🐾 Pet Spa</a>
                        <span style="color:#6b7280; font-size:14px;">|</span>
                        <span style="color:#fff; font-size:14px;">${this.getRoleLabel(user ? user.rol_id : null)}</span>
                    </div>
                    <div class="nav-menu" style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                        ${menuItems.map(item => `<a href="#${item.href}" class="btn btn-ghost" style="padding:8px 10px; border-radius:6px; background:#1A1A2E; color:#fff; text-decoration:none;">${item.label}</a>`).join('')}
                        <button onclick="app.logout()" class="btn btn-secondary" style="margin-left:8px; padding:8px 10px;">Salir</button>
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
            <div id="admin-dashboard-root" style="display:grid; gap:20px;">
                <div class="card" style="background:linear-gradient(135deg, #141314 0%, #1A2436 100%); border:1px solid rgba(148,163,184,.18); color:#f8fafc; box-shadow:0 20px 40px rgba(15,23,42,.18);">
                    <div style="display:flex; justify-content:space-between; gap:16px; align-items:flex-start; flex-wrap:wrap;">
                        <div>
                            <p style="margin:0; text-transform:uppercase; letter-spacing:.12em; font-size:12px; color:#94a3b8;">Dashboard administrativo</p>
                            <h2 style="margin:8px 0 6px; font-size:28px; line-height:1.1;">Operación real del día</h2>
                            <p style="margin:0; color:#cbd5e1; max-width:720px;">Datos en vivo desde la base de datos: citas, ventas, ingresos, stock, servicios más usados y pagos recientes.</p>
                        </div>
                        <div style="padding:12px 16px; border-radius:16px; background:rgba(15,23,42,.45); border:1px solid rgba(148,163,184,.18);">
                            <div style="font-size:12px; color:#94a3b8; text-transform:uppercase; letter-spacing:.08em;">Actualizado</div>
                            <div id="admin-dashboard-last-update" style="font-size:14px; font-weight:600; color:#e2e8f0;">Cargando...</div>
                        </div>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:16px;">
                    <div class="card tile" style="background:linear-gradient(180deg, #141314 0%, #1A2436 100%); border:1px solid #e2e8f0;">
                        <p style="margin:0; color:var(--text-light); font-size:13px;">Citas de hoy</p>
                        <h3 id="admin-kpi-citas-hoy" style="margin:10px 0 0; font-size:34px; line-height:1; color:#fff;">--</h3>
                        <p id="admin-kpi-citas-extra" style="margin:10px 0 0; color:#fff;">Cargando datos reales</p>
                    </div>
                    <div class="card tile" style="background:linear-gradient(180deg, #141314 0%, #1A2436 100%); border:1px solid #e2e8f0;">
                        <p style="margin:0; color:var(--text-light); font-size:13px;">Ventas de hoy</p>
                        <h3 id="admin-kpi-ventas-hoy" style="margin:10px 0 0; font-size:34px; line-height:1; color:#fff;">--</h3>
                        <p style="margin:10px 0 0; color:#fff;">Transacciones registradas hoy</p>
                    </div>
                    <div class="card tile" style="background:linear-gradient(180deg, #141314 0%, #1A2436 100%); border:1px solid #e2e8f0;">
                        <p style="margin:0; color:var(--text-light); font-size:13px;">Ingresos de hoy</p>
                        <h3 id="admin-kpi-ingresos-hoy" style="margin:10px 0 0; font-size:34px; line-height:1; color:#fff;">--</h3>
                        <p style="margin:10px 0 0; color:#fff;">Total acumulado del día</p>
                    </div>
                    <div class="card tile" style="background:linear-gradient(180deg, #141314 0%, #1A2436 100%); border:1px solid #e2e8f0;">
                        <p style="margin:0; color:var(--text-light); font-size:13px;">Productos con bajo stock</p>
                        <h3 id="admin-kpi-stock-bajo" style="margin:10px 0 0; font-size:34px; line-height:1; color:#fff;">--</h3>
                        <p style="margin:10px 0 0; color:#fff;">Requieren revisión inmediata</p>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px; align-items:start;">
                    <div class="card" style="padding:20px; border:1px solid #e2e8f0;">
                        <h3 style="margin:0 0 14px; font-size:18px; color:#fff;">Top servicios</h3>
                        <div id="admin-top-servicios" style="display:grid; gap:10px; color:#475569;">Cargando servicios...</div>
                    </div>
                    <div class="card" style="padding:20px; border:1px solid #e2e8f0;">
                        <h3 style="margin:0 0 14px; font-size:18px; color:#fff;">Métodos de pago</h3>
                        <div id="admin-metodos-pago" style="display:grid; gap:10px; color:#475569;">Cargando pagos...</div>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:16px; align-items:start;">
                    <div class="card" style="padding:20px; border:1px solid #eee2f0;">
                        <h3 style="margin:0 0 14px; font-size:18px; color:#fff;">Últimas ventas</h3>
                        <div id="admin-ultimas-ventas" style="display:grid; gap:12px; color:#475569;">Cargando ventas...</div>
                    </div>
                    <div class="card" style="padding:20px; border:1px solid #e2e8f0;">
                        <h3 style="margin:0 0 14px; font-size:18px; color:#fff;">Stock bajo</h3>
                        <div id="admin-productos-bajo-stock" style="display:grid; gap:12px; color:#475569;">Cargando productos...</div>
                    </div>
                </div>


            </div>
        `;
    }

    async loadAdminDashboard() {
        const root = document.getElementById('admin-dashboard-root');
        if (!root) {
            return;
        }

        const formatCurrency = (value) => {
            const amount = Number(value || 0);
            return new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB', maximumFractionDigits: 2 }).format(amount);
        };

        try {
            const response = await api.get('/admin/dashboard');
            if (!response || !response.success) {
                root.innerHTML = `<div class="alert alert-danger">${response?.message || 'No se pudo cargar el dashboard'}</div>`;
                return;
            }

            const data = response.data || {};
            const resumen = data.resumen || {};
            const topServicios = Array.isArray(data.top_servicios) ? data.top_servicios : [];
            const ultimasVentas = Array.isArray(data.ultimas_ventas) ? data.ultimas_ventas : [];
            const metodosPago = Array.isArray(data.metodos_pago) ? data.metodos_pago : [];
            const productosBajoStock = Array.isArray(data.productos_bajo_stock) ? data.productos_bajo_stock : [];

            const citasHoyEl = document.getElementById('admin-kpi-citas-hoy');
            if (citasHoyEl) citasHoyEl.textContent = String(resumen.citas_hoy ?? 0);

            const citasExtraEl = document.getElementById('admin-kpi-citas-extra');
            if (citasExtraEl) citasExtraEl.textContent = `${Number(resumen.citas_hoy ?? 0) === 1 ? 'Cita programada' : 'Citas programadas'} en el día`;

            const ventasHoyEl = document.getElementById('admin-kpi-ventas-hoy');
            if (ventasHoyEl) ventasHoyEl.textContent = String(resumen.ventas_hoy ?? 0);

            const ingresosHoyEl = document.getElementById('admin-kpi-ingresos-hoy');
            if (ingresosHoyEl) ingresosHoyEl.textContent = formatCurrency(resumen.ingresos_hoy ?? 0);

            const stockBajoEl = document.getElementById('admin-kpi-stock-bajo');
            if (stockBajoEl) stockBajoEl.textContent = String(resumen.productos_bajo_stock ?? 0);

            const lastUpdateEl = document.getElementById('admin-dashboard-last-update');
            if (lastUpdateEl) lastUpdateEl.textContent = new Date().toLocaleString('es-BO');

            const topServiciosEl = document.getElementById('admin-top-servicios');
            if (topServiciosEl) {
                topServiciosEl.innerHTML = topServicios.length
                    ? topServicios.map((item, index) => `
                        <div style="display:flex; justify-content:space-between; gap:12px; padding:12px 14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0;">
                            <div>
                                <div style="font-weight:700; color:#fff;">#${index + 1} ${item.nombre_servicio || 'Sin nombre'}</div>
                                <div style="font-size:13px; color:#fff;">${Number(item.total_citas || 0)} citas en 30 días</div>
                            </div>
                            <div style="text-align:right; font-size:13px; color:#fff; font-weight:600;">${formatCurrency(item.ingresos_generados || 0)}</div>
                        </div>
                    `).join('')
                    : '<div style="padding:12px 14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0; color:#fff;">Sin datos suficientes para mostrar top servicios.</div>';
            }

            const metodosPagoEl = document.getElementById('admin-metodos-pago');
            if (metodosPagoEl) {
                metodosPagoEl.innerHTML = metodosPago.length
                    ? metodosPago.map((item) => `
                        <div style="display:flex; justify-content:space-between; gap:12px; padding:12px 14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0;">
                            <div>
                                <div style="font-weight:700; color:#fff;">${item.metodo_pago || 'Sin método'}</div>
                                <div style="font-size:13px; color:#fff;">${Number(item.total_transacciones || 0)} transacciones</div>
                            </div>
                            <div style="text-align:right; font-size:13px; color:#fff; font-weight:600;">${formatCurrency(item.monto_total || 0)}</div>
                        </div>
                    `).join('')
                    : '<div style="padding:12px 14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0; color:#fff;">Aún no hay ventas registradas.</div>';
            }

            const ultimasVentasEl = document.getElementById('admin-ultimas-ventas');
            if (ultimasVentasEl) {
                ultimasVentasEl.innerHTML = ultimasVentas.length
                    ? ultimasVentas.map((item) => `
                        <div style="padding:14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0; display:grid; gap:6px;">
                            <div style="display:flex; justify-content:space-between; gap:12px; align-items:flex-start;">
                                <strong style="color:#fff;">${item.cliente_nombre || 'Cliente no identificado'}</strong>
                                <span style="font-weight:700; color:#fff;">${formatCurrency(item.total || 0)}</span>
                            </div>
                            <div style="font-size:13px; color:#64748b;">${item.servicio_nombre || 'Venta general'} · ${item.metodo_pago || 'Sin método'}</div>
                            <div style="font-size:12px; color:#94a3b8;">${item.fecha_venta || ''}</div>
                        </div>
                    `).join('')
                    : '<div style="padding:12px 14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0; color:#fff;">No hay ventas recientes.</div>';
            }

            const productosBajoStockEl = document.getElementById('admin-productos-bajo-stock');
            if (productosBajoStockEl) {
                productosBajoStockEl.innerHTML = productosBajoStock.length
                    ? productosBajoStock.map((item) => `
                        <div style="padding:14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0; display:grid; gap:6px;">
                            <div style="display:flex; justify-content:space-between; gap:12px; align-items:flex-start;">
                                <strong style="color:#fff;">${item.nombre || 'Producto'}</strong>
                                <span style="font-weight:700; color:#DE8BE8;">${Number(item.stock_actual || 0)} / ${Number(item.stock_minimo || 0)} ${item.unidad_medida || ''}</span>
                            </div>
                            <div style="font-size:13px; color:#64748b;">${item.tipo_producto || 'Sin categoría'}</div>
                        </div>
                    `).join('')
                    : '<div style="padding:12px 14px; border-radius:14px; background:#1A1A2E; border:1px solid #e2e8f0; color:#fff;">No hay productos con stock bajo.</div>';
            }
        } catch (error) {
            console.error('Dashboard admin error:', error);
            root.innerHTML = '<div class="alert alert-danger">No fue posible cargar el dashboard administrativo.</div>';
        }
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
                    ? '<span style="display:inline-flex; padding:4px 8px; border-radius:999px; background:#fee2e2; color:#991b1c; font-size:12px; font-weight:600;">Bajo stock</span>'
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
                            <tr style="background: linear-gradient(90deg, #1f1e21, ##1A1A2E); color: #C77DFF; text-align:left;">
                                <th style="padding:15px 17px; border-bottom:1px solid #e5e7eb;">Nombre</th>
                                <th style="padding:15px 17px; border-bottom:1px solid #e5e7eb;">Categoría</th>
                                <th style="padding:15px 17px; border-bottom:1px solid #e5e7eb; text-align:right;">Stock actual</th>
                                <th style="padding:15px 17px; border-bottom:1px solid #e5e7eb; text-align:right;">Stock mínimo</th>
                                <th style="padding:15px 26px; border-bottom:1px solid #e5e7eb; text-align:right;">Precio</th>
                                <th style="padding:15px 26px; border-bottom:1px solid #e5e7eb;">Unidad</th>
                                <th style="padding:15px 17px; border-bottom:1px solid #e5e7eb;">Tipo</th>
                                <th style="padding:15px 17px; border-bottom:1px solid #e5e7eb;">Estado</th>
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

    async showCatalogoPage() {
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
        const CART_KEY = 'catalogoCart';
        const WHATSAPP_NUMBER = '59177734197'; // Reemplazar por el número real del spa

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}

                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Catálogo</h1>
                            <p class="text-gray-600 mt-2">Explora productos disponibles y arma tu pedido para WhatsApp.</p>
                        </div>
                        <div class="flex flex-col sm:flex-row gap-3">
                            <button type="button" id="clearCartBtn" class="btn btn-secondary">Vaciar carrito</button>
                            <a id="whatsappCheckoutBtn" class="btn btn-primary" target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 xl:grid-cols-[1.4fr_0.6fr] gap-6">
                        <div>
                            <div class="card" style="padding:20px; margin-bottom:20px;">
                                <div class="grid sm:grid-cols-2 gap-4">
                                    <div class="form-group">
                                        <label class="form-label">Categoría</label>
                                        <select id="catalogoCategoryFilter" class="form-input">
                                            <option value="">Todas las categorías</option>
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Buscar producto</label>
                                        <input id="catalogoSearch" type="search" class="form-input" placeholder="Nombre, categoría" />
                                    </div>
                                </div>
                            </div>
                            <div id="catalogoProductsContainer" class="grid gap-4"></div>
                        </div>
                        <div class="card" style="padding:20px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                                <div>
                                    <h2 class="text-2xl font-bold text-gray-900">Carrito</h2>
                                    <p class="text-sm text-gray-600">Items guardados en tu navegador</p>
                                </div>
                                <span id="cartCountBadge" class="badge badge-primary">0</span>
                            </div>
                            <div id="catalogoCartContainer" style="min-height:220px;"></div>
                            <div id="catalogoCartTotal" class="mt-6 text-right text-lg font-semibold"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const categoryFilter = document.getElementById('catalogoCategoryFilter');
        const searchInput = document.getElementById('catalogoSearch');
        const productsContainer = document.getElementById('catalogoProductsContainer');
        const cartContainer = document.getElementById('catalogoCartContainer');
        const cartTotalEl = document.getElementById('catalogoCartTotal');
        const cartCountBadge = document.getElementById('cartCountBadge');
        const whatsappBtn = document.getElementById('whatsappCheckoutBtn');
        const clearCartBtn = document.getElementById('clearCartBtn');

        let products = [];
        let cart = [];

        const saveCart = () => {
            localStorage.setItem(CART_KEY, JSON.stringify(cart));
        };

        const loadCart = () => {
            try {
                const stored = localStorage.getItem(CART_KEY);
                cart = stored ? JSON.parse(stored) : [];
            } catch (error) {
                cart = [];
            }
        };

        const getFilteredProducts = () => {
            const category = categoryFilter.value;
            const search = searchInput.value.trim().toLowerCase();

            return products.filter((item) => {
                const matchesCategory = !category || item.categoria === category;
                const matchesSearch = !search || `${item.nombre} ${item.categoria}`.toLowerCase().includes(search);
                return matchesCategory && matchesSearch;
            });
        };

        const updateCartSummary = () => {
            const total = cart.reduce((sum, item) => sum + Number(item.precio_venta) * item.cantidad, 0);
            const totalItems = cart.reduce((sum, item) => sum + item.cantidad, 0);
            cartTotalEl.innerHTML = totalItems > 0
                ? `Total: ${total.toLocaleString('es-BO', { style: 'currency', currency: 'BOB' })}`
                : '<span style="color:#6b7280;">Tu carrito está vacío</span>';
            cartCountBadge.textContent = totalItems;

            const messageLines = cart.length
                ? cart.map((item) => `- ${item.nombre} (${item.cantidad} ${item.unidad_medida || 'u'}) = ${Number(item.precio_venta).toLocaleString('es-BO', { style: 'currency', currency: 'BOB' })}`)
                : ['Aún no seleccionaste productos'];
            const message = `Hola, quisiera hacer un pedido:\n${messageLines.join('\n')}`;
            whatsappBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
        };

        const renderCart = () => {
            loadCart();

            if (!cart.length) {
                cartContainer.innerHTML = `<p style="color:#374151;">Aún no agregaste productos al carrito.</p>`;
                updateCartSummary();
                return;
            }

            cartContainer.innerHTML = cart.map((item) => `
                <div class="card" style="padding:16px; margin-bottom:12px;">
                    <div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">
                        <div>
                            <strong>${this.escapeAttr(item.nombre)}</strong>
                            <div style="font-size:13px; color:#6b7280; margin-top:4px;">${this.escapeAttr(item.categoria)} · ${this.escapeAttr(item.unidad_medida)}</div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-weight:700; color:#111827;">${Number(item.precio_venta).toLocaleString('es-BO', { style: 'currency', currency: 'BOB' })}</div>
                            <div style="font-size:13px; color:#6b7280;">${Number(item.cantidad)} x</div>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; gap:8px; margin-top:12px; align-items:center;">
                        <div style="display:flex; gap:8px;">
                            <button class="btn btn-secondary btn-sm" data-action="decrement" data-product-id="${item.id_producto}">-</button>
                            <span>${item.cantidad}</span>
                            <button class="btn btn-secondary btn-sm" data-action="increment" data-product-id="${item.id_producto}">+</button>
                        </div>
                        <button class="btn btn-danger btn-sm" data-action="remove" data-product-id="${item.id_producto}">Eliminar</button>
                    </div>
                </div>
            `).join('');

            updateCartSummary();
        };

        const setCartItem = (product, quantity) => {
            const existing = cart.find((item) => item.id_producto === product.id_producto);
            if (!existing) {
                cart.push({ ...product, cantidad: quantity });
            } else {
                existing.cantidad = quantity;
            }
            saveCart();
            renderCart();
        };

        const addToCart = (product) => {
            const existing = cart.find((item) => item.id_producto === product.id_producto);
            const currentQuantity = existing ? existing.cantidad : 0;
            const nextQuantity = Math.min(currentQuantity + 1, Number(product.stock_actual) || 1);
            setCartItem(product, nextQuantity);
        };

        const removeFromCart = (productId) => {
            cart = cart.filter((item) => item.id_producto !== productId);
            saveCart();
            renderCart();
        };

        const updateCartQuantity = (productId, delta) => {
            const item = cart.find((entry) => entry.id_producto === productId);
            if (!item) return;
            const newQuantity = item.cantidad + delta;
            if (newQuantity < 1) {
                removeFromCart(productId);
                return;
            }
            const product = products.find((p) => p.id_producto === productId);
            item.cantidad = Math.min(newQuantity, Number(product?.stock_actual) || newQuantity);
            saveCart();
            renderCart();
        };

        const renderProducts = () => {
            const filtered = getFilteredProducts();

            if (!filtered.length) {
                productsContainer.innerHTML = `<div class="card" style="padding:20px; color:#374151;">No hay productos que coincidan con los filtros.</div>`;
                return;
            }

            productsContainer.innerHTML = filtered.map((item) => `
                <div class="card" style="padding:18px; display:grid; gap:12px;">
                    <div style="display:flex; justify-content:space-between; gap:12px; align-items:start;">
                        <div>
                            <h3 style="margin:0; font-size:1.1rem;">${this.escapeAttr(item.nombre)}</h3>
                            <p style="margin:6px 0 0; color:#6b7280; font-size:0.95rem;">${this.escapeAttr(item.categoria)}</p>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-weight:700; color:#111827;">${Number(item.precio_venta).toLocaleString('es-BO', { style: 'currency', currency: 'BOB' })}</div>
                            <div style="font-size:13px; color:#6b7280;">Stock: ${Number(item.stock_actual).toLocaleString('es-BO')} ${this.escapeAttr(item.unidad_medida)}</div>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
                        <span class="badge badge-secondary">${item.es_insumo_grooming == 1 ? 'Insumo' : 'Producto'}</span>
                        <button class="btn btn-primary" data-action="add-to-cart" data-product-id="${item.id_producto}">Agregar al carrito</button>
                    </div>
                </div>
            `).join('');
        };

        const renderCategoryOptions = () => {
            const categories = Array.from(new Set(products.map((item) => item.categoria || 'Sin categoría'))).sort();
            categoryFilter.innerHTML = '<option value="">Todas las categorías</option>' + categories.map((categoria) => `
                <option value="${this.escapeAttr(categoria)}">${this.escapeAttr(categoria)}</option>
            `).join('');
        };

        clearCartBtn.addEventListener('click', () => {
            cart = [];
            saveCart();
            renderCart();
        });

        categoryFilter.addEventListener('change', renderProducts);
        searchInput.addEventListener('input', renderProducts);

        productsContainer.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-action]');
            if (!button) return;
            const productId = button.dataset.productId;
            const action = button.dataset.action;

            const product = products.find((item) => item.id_producto === productId);
            if (!product) return;

            if (action === 'add-to-cart') {
                addToCart(product);
            }
        });

        cartContainer.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-action]');
            if (!button) return;
            const productId = button.dataset.productId;
            const action = button.dataset.action;

            if (action === 'remove') {
                removeFromCart(productId);
            } else if (action === 'increment') {
                updateCartQuantity(productId, 1);
            } else if (action === 'decrement') {
                updateCartQuantity(productId, -1);
            }
        });

        try {
            const result = await api.getCatalogo();
            if (!result || !result.success) {
                productsContainer.innerHTML = `<div class="alert alert-danger">No se pudo cargar el catálogo. Intenta de nuevo más tarde.</div>`;
                return;
            }

            products = Array.isArray(result.data) ? result.data : [];
            if (!products.length) {
                productsContainer.innerHTML = `<div class="alert alert-warning">No hay productos disponibles en el catálogo por el momento.</div>`;
                return;
            }

            renderCategoryOptions();
            loadCart();
            renderProducts();
            renderCart();
        } catch (error) {
            productsContainer.innerHTML = `<div class="alert alert-danger">Error al cargar el catálogo: ${this.escapeAttr(error.message || 'Error de conexión')}</div>`;
        }
    }

    showRecepcionDashboard() {
        return `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:16px; margin-bottom:20px;">
                <div class="card tile"><h3>Calendario Maestro</h3><p>Agenda operativa</p><a href="#/calendario-maestro" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Gestión de Horarios</h3><p>Disponibilidad de groomers</p><a href="#/horarios" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Registro de Clientes</h3><p>Alta y edición</p><a href="#/registro-clientes-mascotas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Registro de Mascotas</h3><p>Administrar mascotas</p><a href="#/registro-clientes-mascotas" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Pagos</h3><p>Registrar cobros</p><a href="#/pagos" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
                <div class="card tile"><h3>Facturación</h3><p>Comprobantes y facturas</p><a href="#/facturacion" class="btn btn-primary" style="margin-top:8px;">Abrir</a></div>
            </div>
        `;
    }

    /**
     * Vista de gestión de horarios (disponibilidad + bloqueos).
     */
    showHorariosPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Gestión de Horarios</h1>
                            <p class="text-gray-600 mt-2">Disponibilidad semanal y bloqueos de agenda</p>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" id="openHorarioFormBtn" class="btn btn-primary">Agregar horario</button>
                            <button type="button" id="openBloqueoFormBtn" class="btn btn-primary">Agregar bloqueo</button>
                            <button type="button" id="refreshHorariosBtn" class="btn btn-secondary">Actualizar</button>
                        </div>
                    </div>

                    <div id="horarioFormWrap" class="card" style="display:none; margin-bottom:16px;">
                        <h3 class="card-header">Nuevo Horario</h3>
                        <form id="horarioForm" class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div class="form-group">
                                <label class="form-label">Groomer</label>
                                <select name="groomer_id" id="horarioGroomerSelect" class="form-input" required>
                                    <option value="">Cargando groomers...</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Día de semana</label>
                                <select name="dia_semana" class="form-input" required>
                                    <option value="">Seleccionar</option>
                                    <option value="1">Lunes</option>
                                    <option value="2">Martes</option>
                                    <option value="3">Miércoles</option>
                                    <option value="4">Jueves</option>
                                    <option value="5">Viernes</option>
                                    <option value="6">Sábado</option>
                                    <option value="0">Domingo</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Buffer minutos</label>
                                <input type="number" name="buffer_minutos" class="form-input" min="0" step="1" value="15" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Hora inicio</label>
                                <input type="time" name="hora_inicio" class="form-input" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Hora fin</label>
                                <input type="time" name="hora_fin" class="form-input" required>
                            </div>
                            <div class="form-group" style="display:flex; align-items:flex-end; gap:8px;">
                                <button type="submit" class="btn btn-primary">Guardar horario</button>
                                <button type="button" id="cancelHorarioFormBtn" class="btn btn-secondary">Cancelar</button>
                            </div>
                        </form>
                    </div>

                    <div id="bloqueoFormWrap" class="card" style="display:none; margin-bottom:16px;">
                        <h3 class="card-header">Nuevo Bloqueo</h3>
                        <form id="bloqueoForm" class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div class="form-group">
                                <label class="form-label">Tipo de bloqueo</label>
                                <select name="tipo_bloqueo" class="form-input" required>
                                    <option value="">Seleccionar</option>
                                    <option value="Feriado">Feriado</option>
                                    <option value="Vacaciones">Vacaciones</option>
                                    <option value="Mantenimiento">Mantenimiento</option>
                                    <option value="Ausencia">Ausencia</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Groomer (opcional)</label>
                                <select name="groomer_id" id="bloqueoGroomerSelect" class="form-input">
                                    <option value="">Todos / General</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Motivo</label>
                                <input type="text" name="motivo" class="form-input" maxlength="255" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Fecha inicio</label>
                                <input type="datetime-local" name="fecha_inicio" class="form-input" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Fecha fin</label>
                                <input type="datetime-local" name="fecha_fin" class="form-input" required>
                            </div>
                            <div class="form-group" style="display:flex; align-items:flex-end; gap:8px;">
                                <button type="submit" class="btn btn-primary">Guardar bloqueo</button>
                                <button type="button" id="cancelBloqueoFormBtn" class="btn btn-secondary">Cancelar</button>
                            </div>
                        </form>
                    </div>

                    <div id="horarioEditModal" class="modal" style="display:none;">
                        <div class="modal-content" style="max-width:560px;">
                            <div class="modal-header">
                                <h3 class="modal-title">Editar Horario</h3>
                                <button type="button" id="closeHorarioEditModalBtn" class="modal-close">×</button>
                            </div>
                            <form id="horarioEditForm">
                                <input type="hidden" name="id_disponibilidad">
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div class="form-group">
                                        <label class="form-label">Hora inicio</label>
                                        <input type="time" name="hora_inicio" class="form-input" required>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Hora fin</label>
                                        <input type="time" name="hora_fin" class="form-input" required>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Buffer minutos</label>
                                        <input type="number" name="buffer_minutos" class="form-input" min="0" step="1" required>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Capacidad máxima</label>
                                        <input type="number" name="capacidad_maxima" class="form-input" min="1" step="1" required>
                                    </div>
                                    <div class="form-group md:col-span-2">
                                        <label class="form-label">Estado</label>
                                        <select name="activo" class="form-input" required>
                                            <option value="1">Activo</option>
                                            <option value="0">Inactivo</option>
                                        </select>
                                    </div>
                                </div>
                                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:16px;">
                                    <button type="button" id="cancelHorarioEditBtn" class="btn btn-secondary">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar cambios</button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <div id="horariosStatus" class="mb-4"></div>
                    <div id="horariosTable" class="mb-8"></div>

                    <div id="bloqueosStatus" class="mb-4"></div>
                    <div id="bloqueosTable"></div>
                </div>
            </div>
        `;

        const horariosStatusEl = document.getElementById('horariosStatus');
        const horariosTableEl = document.getElementById('horariosTable');
        const bloqueosStatusEl = document.getElementById('bloqueosStatus');
        const bloqueosTableEl = document.getElementById('bloqueosTable');
        const refreshBtn = document.getElementById('refreshHorariosBtn');
        const openHorarioFormBtn = document.getElementById('openHorarioFormBtn');
        const cancelHorarioFormBtn = document.getElementById('cancelHorarioFormBtn');
        const horarioFormWrap = document.getElementById('horarioFormWrap');
        const horarioForm = document.getElementById('horarioForm');
        const horarioGroomerSelect = document.getElementById('horarioGroomerSelect');
        const openFormBtn = document.getElementById('openBloqueoFormBtn');
        const cancelFormBtn = document.getElementById('cancelBloqueoFormBtn');
        const bloqueFormWrap = document.getElementById('bloqueoFormWrap');
        const bloqueForm = document.getElementById('bloqueoForm');
        const groomerSelect = document.getElementById('bloqueoGroomerSelect');
        const horarioEditModal = document.getElementById('horarioEditModal');
        const horarioEditForm = document.getElementById('horarioEditForm');
        const closeHorarioEditModalBtn = document.getElementById('closeHorarioEditModalBtn');
        const cancelHorarioEditBtn = document.getElementById('cancelHorarioEditBtn');

        const dias = {
            0: 'Domingo',
            1: 'Lunes',
            2: 'Martes',
            3: 'Miércoles',
            4: 'Jueves',
            5: 'Viernes',
            6: 'Sábado'
        };

        const state = {
            groomers: [],
            disponibilidad: []
        };

        const normalizeDateTime = (value) => {
            if (!value) return '';
            return `${String(value).replace('T', ' ')}:00`;
        };

        const renderHorariosError = (message) => {
            horariosStatusEl.innerHTML = `
                <div class="alert alert-danger">
                    <span>✕</span>
                    <span>${message}</span>
                </div>
            `;
            horariosTableEl.innerHTML = '';
        };

        const renderHorariosEmpty = () => {
            horariosStatusEl.innerHTML = `
                <div class="card">
                    <p class="text-gray-200" style="margin:0;">No hay horarios registrados</p>
                </div>
            `;
            horariosTableEl.innerHTML = '';
        };

        const renderBloqueosError = (message) => {
            bloqueosStatusEl.innerHTML = `
                <div class="alert alert-danger">
                    <span>✕</span>
                    <span>${message}</span>
                </div>
            `;
            bloqueosTableEl.innerHTML = '';
        };

        const renderBloqueosEmpty = () => {
            bloqueosStatusEl.innerHTML = `
                <div class="card">
                    <h3 class="card-header" style="margin-bottom:0;">Bloqueos de agenda</h3>
                    <p class="text-gray-200" style="margin:0;">No hay bloqueos registrados</p>
                </div>
            `;
            bloqueosTableEl.innerHTML = '';
        };

        const renderGroomerOptions = () => {
            const options = state.groomers
                .map((groomer) => `<option value="${this.escapeAttr(groomer.id)}">${this.escapeAttr(groomer.nombre)}</option>`)
                .join('');

            horarioGroomerSelect.innerHTML = `<option value="">Seleccionar groomer</option>${options}`;
            groomerSelect.innerHTML = `<option value="">Todos / General</option>${options}`;
        };

        const renderHorariosRows = (rows) => rows.map((item) => {
            const dia = dias[Number(item.dia_semana)] || `Día ${this.escapeAttr(String(item.dia_semana ?? ''))}`;
            const groomer = item.groomer_nombre ? this.escapeAttr(item.groomer_nombre) : 'Sin groomer';
            const horaInicio = item.hora_inicio ? this.escapeAttr(String(item.hora_inicio).slice(0, 5)) : '—';
            const horaFin = item.hora_fin ? this.escapeAttr(String(item.hora_fin).slice(0, 5)) : '—';
            const buffer = Number.isFinite(Number(item.buffer_minutos)) ? Number(item.buffer_minutos) : 0;
            const capacidad = Number.isFinite(Number(item.capacidad_maxima)) ? Number(item.capacidad_maxima) : 8;
            const activo = Number(item.activo) === 1;

            return `
                <tr>
                    <td><strong>${groomer}</strong></td>
                    <td>${dia}</td>
                    <td>${horaInicio}</td>
                    <td>${horaFin}</td>
                    <td>${buffer} min</td>
                    <td>${capacidad}</td>
                    <td>${activo ? '<span style="color:#06d6a0;font-weight:700;">Activo</span>' : '<span style="color:#ef476f;font-weight:700;">Inactivo</span>'}</td>
                    <td>
                        <button type="button" class="btn btn-secondary btn-edit-horario" data-id="${this.escapeAttr(item.id_disponibilidad)}">Editar</button>
                    </td>
                </tr>
            `;
        }).join('');

        const renderBloqueosRows = (rows) => rows.map((item) => {
            const tipo = this.escapeAttr(item.tipo_bloqueo || '—');
            const motivo = this.escapeAttr(item.motivo || '—');
            const groomer = item.groomer_nombre ? this.escapeAttr(item.groomer_nombre) : 'General';
            const fechaInicio = item.fecha_inicio ? UI.formatDate(item.fecha_inicio) : '—';
            const fechaFin = item.fecha_fin ? UI.formatDate(item.fecha_fin) : '—';

            return `
                <tr>
                    <td>${tipo}</td>
                    <td>${fechaInicio}</td>
                    <td>${fechaFin}</td>
                    <td>${motivo}</td>
                    <td>${groomer}</td>
                </tr>
            `;
        }).join('');

        const loadDisponibilidad = async () => {
            horariosStatusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted);">Cargando horarios...</p>
                </div>
            `;
            horariosTableEl.innerHTML = '';

            try {
                const result = await api.getHorariosDisponibilidad();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar los horarios');
                }

                const rows = Array.isArray(result.data) ? result.data : [];
                if (!rows.length) {
                    state.disponibilidad = [];
                    state.groomers = [];
                    renderGroomerOptions();
                    renderHorariosEmpty();
                    return;
                }

                const groomersMap = new Map();
                rows.forEach((item) => {
                    if (item.groomer_id) {
                        groomersMap.set(item.groomer_id, {
                            id: item.groomer_id,
                            nombre: item.groomer_nombre || item.groomer_id
                        });
                    }
                });
                state.disponibilidad = rows;
                state.groomers = Array.from(groomersMap.values());
                renderGroomerOptions();

                horariosStatusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0;">Disponibilidad semanal</h3>
                            <p style="margin:0;color:var(--text-muted);">Registros encontrados: ${rows.length}</p>
                        </div>
                    </div>
                `;

                horariosTableEl.innerHTML = `
                    <div class="card" style="overflow-x:auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Groomer</th>
                                    <th>Día</th>
                                    <th>Hora inicio</th>
                                    <th>Hora fin</th>
                                    <th>Buffer</th>
                                    <th>Capacidad</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderHorariosRows(rows)}
                            </tbody>
                        </table>
                    </div>
                `;

                document.querySelectorAll('.btn-edit-horario').forEach((button) => {
                    button.addEventListener('click', () => {
                        const id = button.getAttribute('data-id');
                        const horario = state.disponibilidad.find((row) => String(row.id_disponibilidad) === String(id));
                        if (!horario) return;

                        horarioEditForm.id_disponibilidad.value = horario.id_disponibilidad;
                        horarioEditForm.hora_inicio.value = horario.hora_inicio ? String(horario.hora_inicio).slice(0, 5) : '';
                        horarioEditForm.hora_fin.value = horario.hora_fin ? String(horario.hora_fin).slice(0, 5) : '';
                        horarioEditForm.buffer_minutos.value = Number.isFinite(Number(horario.buffer_minutos)) ? Number(horario.buffer_minutos) : 15;
                        horarioEditForm.capacidad_maxima.value = Number.isFinite(Number(horario.capacidad_maxima)) ? Number(horario.capacidad_maxima) : 8;
                        horarioEditForm.activo.value = Number(horario.activo) === 1 ? '1' : '0';
                        horarioEditModal.style.display = 'flex';
                    });
                });
            } catch (error) {
                renderHorariosError(`Error al cargar horarios: ${error.message || 'Error de conexión'}`);
            }
        };

        const loadGroomers = async () => {
            try {
                const result = await api.getHorariosGroomers();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar groomers');
                }

                const rows = Array.isArray(result.data) ? result.data : [];
                state.groomers = rows.map((item) => ({
                    id: item.id_groomer,
                    nombre: item.nombre_completo
                }));
                renderGroomerOptions();
            } catch (error) {
                horarioGroomerSelect.innerHTML = '<option value="">No se pudieron cargar groomers</option>';
            }
        };

        const loadBloqueos = async () => {
            bloqueosStatusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted);">Cargando bloqueos...</p>
                </div>
            `;
            bloqueosTableEl.innerHTML = '';

            try {
                const result = await api.getHorariosBloqueos();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar los bloqueos');
                }

                const rows = Array.isArray(result.data) ? result.data : [];
                if (!rows.length) {
                    renderBloqueosEmpty();
                    return;
                }

                bloqueosStatusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0;">Bloqueos de agenda</h3>
                            <p style="margin:0;color:var(--text-muted);">Registros encontrados: ${rows.length}</p>
                        </div>
                    </div>
                `;

                bloqueosTableEl.innerHTML = `
                    <div class="card" style="overflow-x:auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Tipo</th>
                                    <th>Fecha inicio</th>
                                    <th>Fecha fin</th>
                                    <th>Motivo</th>
                                    <th>Groomer</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderBloqueosRows(rows)}
                            </tbody>
                        </table>
                    </div>
                `;
            } catch (error) {
                renderBloqueosError(`Error al cargar bloqueos: ${error.message || 'Error de conexión'}`);
            }
        };

        const loadAll = async () => {
            await loadGroomers();
            await loadDisponibilidad();
            await loadBloqueos();
        };

        const closeHorarioModal = () => {
            horarioEditForm.reset();
            horarioEditModal.style.display = 'none';
        };

        openFormBtn.addEventListener('click', () => {
            bloqueFormWrap.style.display = bloqueFormWrap.style.display === 'none' ? 'block' : 'none';
        });

        openHorarioFormBtn.addEventListener('click', () => {
            horarioFormWrap.style.display = horarioFormWrap.style.display === 'none' ? 'block' : 'none';
        });

        cancelHorarioFormBtn.addEventListener('click', () => {
            horarioForm.reset();
            horarioFormWrap.style.display = 'none';
        });

        cancelFormBtn.addEventListener('click', () => {
            bloqueForm.reset();
            bloqueFormWrap.style.display = 'none';
        });

        bloqueForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = bloqueForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;

            const payload = {
                tipo_bloqueo: bloqueForm.tipo_bloqueo.value,
                groomer_id: bloqueForm.groomer_id.value,
                motivo: bloqueForm.motivo.value,
                fecha_inicio: normalizeDateTime(bloqueForm.fecha_inicio.value),
                fecha_fin: normalizeDateTime(bloqueForm.fecha_fin.value)
            };

            try {
                btn.disabled = true;
                btn.textContent = 'Guardando...';

                const result = await api.createHorarioBloqueo(payload);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo crear el bloqueo');
                }

                UI.alert(result.message || 'Bloqueo creado correctamente', 'success');
                bloqueForm.reset();
                bloqueFormWrap.style.display = 'none';
                await loadBloqueos();
            } catch (error) {
                UI.alert(`Error al crear bloqueo: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });

        horarioForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = horarioForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;

            const payload = {
                groomer_id: horarioForm.groomer_id.value,
                dia_semana: Number(horarioForm.dia_semana.value),
                hora_inicio: horarioForm.hora_inicio.value,
                hora_fin: horarioForm.hora_fin.value,
                buffer_minutos: Number(horarioForm.buffer_minutos.value || 15)
            };

            try {
                btn.disabled = true;
                btn.textContent = 'Guardando...';

                const result = await api.createHorariosDisponibilidad(payload);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo crear el horario');
                }

                UI.alert(result.message || 'Horario creado correctamente', 'success');
                horarioForm.reset();
                horarioFormWrap.style.display = 'none';
                await loadAll();
            } catch (error) {
                UI.alert(`Error al crear horario: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });

        closeHorarioEditModalBtn.addEventListener('click', closeHorarioModal);
        cancelHorarioEditBtn.addEventListener('click', closeHorarioModal);

        horarioEditForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = horarioEditForm.id_disponibilidad.value;
            const btn = horarioEditForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;

            const payload = {
                hora_inicio: horarioEditForm.hora_inicio.value,
                hora_fin: horarioEditForm.hora_fin.value,
                buffer_minutos: Number(horarioEditForm.buffer_minutos.value || 0),
                capacidad_maxima: Number(horarioEditForm.capacidad_maxima.value || 8),
                activo: horarioEditForm.activo.value === '1'
            };

            try {
                btn.disabled = true;
                btn.textContent = 'Guardando...';

                const result = await api.updateHorariosDisponibilidad(id, payload);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo actualizar el horario');
                }

                UI.alert(result.message || 'Horario actualizado correctamente', 'success');
                closeHorarioModal();
                await loadDisponibilidad();
            } catch (error) {
                UI.alert(`Error al actualizar horario: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });

        refreshBtn.addEventListener('click', loadAll);
        loadAll();
    }

    /**
     * Vista de clientes y mascotas para recepción.
     */
    showReceptionClientesPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        if (!user || ![1, 2].includes(user.rol_id)) {
            window.location.hash = '/dashboard';
            return;
        }

        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="mb-6">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Clientes</h1>
                            <p class="text-gray-600 mt-2">Registro de clientes y mascotas</p>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:16px;">
                            <button type="button" id="newClientBtn" class="btn btn-primary">+ Nuevo Cliente</button>
                            <button type="button" id="newMascotaBtn" class="btn btn-primary">+ Nueva Mascota</button>
                            <button type="button" id="refreshClientesBtn" class="btn btn-secondary">Actualizar</button>
                        </div>
                    </div>
                    <div id="clientesStatus" class="mb-6"></div>
                    <div class="card">
                        <table id="clientesTable" style="width:100%; border-collapse:collapse;">
                            <thead>
                                <tr style="border-bottom:2px solid #e5e7eb;">
                                    <th style="text-align:left; padding:12px; font-weight:700;">Nombre</th>
                                    <th style="text-align:left; padding:12px; font-weight:700;">Email</th>
                                    <th style="text-align:left; padding:12px; font-weight:700;">Teléfono</th>
                                    <th style="text-align:center; padding:12px; font-weight:700;">Mascotas</th>
                                    <th style="text-align:center; padding:12px; font-weight:700;">Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="clientesBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div id="newClientModal" class="modal" style="display:none;">
                <div class="modal-content" style="width:100%; max-width:500px;">
                    <div class="modal-header">
                        <h2 style="flex:1;">Nuevo Cliente</h2>
                        <button type="button" id="closeNewClientModalBtn" class="modal-close">×</button>
                    </div>
                    <div class="modal-body" style="padding:20px;">
                        <div id="newClientModalError" style="margin-bottom:12px;"></div>
                        <form id="newClientForm" style="display:flex; flex-direction:column; gap:12px;">
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Nombre completo *</span>
                                <input id="newClientNombre" type="text" class="input" placeholder="Ej. Juan Pérez" required>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Email *</span>
                                <input id="newClientEmail" type="email" class="input" placeholder="Ej. juan@email.com" required>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Teléfono *</span>
                                <input id="newClientTelefono" type="tel" class="input" placeholder="Ej. +595 973 123456" required>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">CI *</span>
                                <input id="newClientCi" type="text" class="input" placeholder="Ej. 1234567" required>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Dirección *</span>
                                <input id="newClientDireccion" type="text" class="input" placeholder="Ej. Calle Principal 123" required>
                            </label>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" id="cancelNewClientBtn" class="btn btn-secondary">Cancelar</button>
                        <button type="button" id="saveNewClientBtn" class="btn btn-primary">Guardar cliente</button>
                    </div>
                </div>
            </div>

            <div id="newMascotaModal" class="modal" style="display:none;">
                <div class="modal-content" style="width:100%; max-width:500px;">
                    <div class="modal-header">
                        <h2 style="flex:1;">Nueva Mascota</h2>
                        <button type="button" id="closeNewMascotaModalBtn" class="modal-close">×</button>
                    </div>
                    <div class="modal-body" style="padding:20px;">
                        <div id="newMascotaModalError" style="margin-bottom:12px;"></div>
                        <form id="newMascotaForm" style="display:flex; flex-direction:column; gap:12px;">
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Cliente *</span>
                                <select id="newMascotaClienteEl" class="input" required>
                                    <option value="">Selecciona un cliente</option>
                                </select>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Nombre *</span>
                                <input id="newMascotaNombreEl" type="text" class="input" placeholder="Ej. Firulais" required>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Especie *</span>
                                <select id="newMascotaEspecieEl" class="input" required>
                                    <option value="">Selecciona especie</option>
                                    <option value="Perro">Perro</option>
                                    <option value="Gato">Gato</option>
                                    <option value="Otro">Otro</option>
                                </select>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Raza *</span>
                                <input id="newMascotaRazaEl" type="text" class="input" placeholder="Ej. Golden Retriever" required>
                            </label>
                            <label style="display:flex; flex-direction:column; gap:8px;">
                                <span style="font-weight:700; color:var(--text-light);">Tamaño *</span>
                                <select id="newMascotaTamanoEl" class="input" required>
                                    <option value="">Selecciona tamaño</option>
                                    <option value="Pequeño">Pequeño</option>
                                    <option value="Mediano">Mediano</option>
                                    <option value="Grande">Grande</option>
                                </select>
                            </label>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" id="cancelNewMascotaBtn" class="btn btn-secondary">Cancelar</button>
                        <button type="button" id="saveNewMascotaBtn" class="btn btn-primary">Guardar mascota</button>
                    </div>
                </div>
            </div>
        `;

        // Get DOM elements
        const statusEl = document.getElementById('clientesStatus');
        const bodyEl = document.getElementById('clientesBody');
        const newClientBtn = document.getElementById('newClientBtn');
        const newMascotaBtn = document.getElementById('newMascotaBtn');
        const refreshBtn = document.getElementById('refreshClientesBtn');
        
        // Client modal elements
        const newClientModal = document.getElementById('newClientModal');
        const closeNewClientModalBtn = document.getElementById('closeNewClientModalBtn');
        const cancelNewClientBtn = document.getElementById('cancelNewClientBtn');
        const saveNewClientBtn = document.getElementById('saveNewClientBtn');
        const newClientModalError = document.getElementById('newClientModalError');
        const newClientNombreEl = document.getElementById('newClientNombre');
        const newClientEmailEl = document.getElementById('newClientEmail');
        const newClientTelefonoEl = document.getElementById('newClientTelefono');
        const newClientCiEl = document.getElementById('newClientCi');
        const newClientDireccionEl = document.getElementById('newClientDireccion');
        
        // Pet modal elements
        const newMascotaModal = document.getElementById('newMascotaModal');
        const closeNewMascotaModalBtn = document.getElementById('closeNewMascotaModalBtn');
        const cancelNewMascotaBtn = document.getElementById('cancelNewMascotaBtn');
        const saveNewMascotaBtn = document.getElementById('saveNewMascotaBtn');
        const newMascotaModalError = document.getElementById('newMascotaModalError');
        const newMascotaClienteEl = document.getElementById('newMascotaClienteEl');
        const newMascotaNombreEl = document.getElementById('newMascotaNombreEl');
        const newMascotaEspecieEl = document.getElementById('newMascotaEspecieEl');
        const newMascotaRazaEl = document.getElementById('newMascotaRazaEl');
        const newMascotaTamanoEl = document.getElementById('newMascotaTamanoEl');

        let allClientes = [];

        const loadClientes = async () => {
            try {
                statusEl.innerHTML = '<div class="alert alert-info">Cargando clientes...</div>';
                const result = await api.getReceptionClientes();
                if (this.isUnauthorizedResult(result)) return;
                if (!result.success) throw new Error(this.formatApiErrors(result.errors) || result.message || 'Error al cargar');
                allClientes = Array.isArray(result.data) ? result.data : [];
                renderClientes();
            } catch (error) {
                statusEl.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        const renderClientes = () => {
            statusEl.innerHTML = '';
            if (!allClientes.length) {
                bodyEl.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px;">No hay clientes registrados</td></tr>';
                return;
            }
            bodyEl.innerHTML = allClientes.map((cliente, idx) => `
                <tr style="border-bottom:1px solid #e5e7eb;" id="cliente-${idx}">
                    <td style="padding:12px;">${this.escapeAttr(cliente.nombre_completo || '')}</td>
                    <td style="padding:12px;">${this.escapeAttr(cliente.email || '')}</td>
                    <td style="padding:12px;">${this.escapeAttr(cliente.telefono || '')}</td>
                    <td style="text-align:center; padding:12px;">${cliente.cantidad_mascotas || 0}</td>
                    <td style="text-align:center; padding:12px;">
                        <button type="button" class="btn btn-sm" data-idx="${idx}">Ver mascotas</button>
                    </td>
                </tr>
            `).join('');
            bodyEl.querySelectorAll('button').forEach((btn) => {
                btn.addEventListener('click', (e) => showMascotasRow(parseInt(e.target.getAttribute('data-idx'))));
            });
        };

        const showMascotasRow = (idx) => {
            const cliente = allClientes[idx];
            const row = document.getElementById(`cliente-${idx}`);
            const next = row.nextElementSibling;
            if (next && next.id === `mascotas-${idx}`) {
                next.remove();
            } else {
                const mascotasRow = document.createElement('tr');
                mascotasRow.id = `mascotas-${idx}`;
                mascotasRow.style.backgroundColor = '#1A1A2E';
                mascotasRow.innerHTML = `<td colspan="5" style="padding:12px;"><div id="mascotas-list-${idx}">Cargando mascotas...</div></td>`;
                row.after(mascotasRow);
                loadMascotasForCliente(cliente.id_usuario, idx);
            }
        };

        const loadMascotasForCliente = async (clienteId, idx) => {
            try {
                const result = await api.getReceptionMascotasByCliente(clienteId);
                if (!result.success) throw new Error('Error al cargar mascotas');
                const mascotas = Array.isArray(result.data) ? result.data : [];
                const el = document.getElementById(`mascotas-list-${idx}`);
                if (mascotas.length === 0) {
                    el.innerHTML = '<p style="margin:0; color:#6b7280;">No hay mascotas registradas</p>';
                } else {
                    el.innerHTML = '<ul style="margin:0; padding-left:20px;">' + mascotas.map(m => `<li>${this.escapeAttr(m.nombre || '')} (${this.escapeAttr(m.especie || '')}) - ${this.escapeAttr(m.raza || '')}</li>`).join('') + '</ul>';
                }
            } catch (error) {
                document.getElementById(`mascotas-list-${idx}`).innerHTML = `<p style="margin:0; color:#dc2626;">Error: ${error.message}</p>`;
            }
        };

        const openNewClientModal = () => {
            newClientModalError.innerHTML = '';
            newClientNombreEl.value = '';
            newClientEmailEl.value = '';
            newClientTelefonoEl.value = '';
            newClientCiEl.value = '';
            newClientDireccionEl.value = '';
            newClientModal.style.display = 'flex';
        };

        const closeNewClientModal = () => {
            newClientModal.style.display = 'none';
            newClientModalError.innerHTML = '';
        };

        const saveNewClient = async () => {
            try {
                saveNewClientBtn.disabled = true;
                saveNewClientBtn.textContent = 'Guardando...';
                newClientModalError.innerHTML = '';
                const result = await api.createReceptionCliente({
                    nombre_completo: newClientNombreEl.value.trim(),
                    email: newClientEmailEl.value.trim(),
                    telefono: newClientTelefonoEl.value.trim(),
                    ci: newClientCiEl.value.trim(),
                    direccion_fisica: newClientDireccionEl.value.trim()
                });
                if (!result.success) throw new Error(this.formatApiErrors(result.errors) || result.message);
                UI.alert(result.message || 'Cliente creado correctamente', 'success');
                closeNewClientModal();
                await loadClientes();
                populateClienteSelect();
            } catch (error) {
                newClientModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error'}</div>`;
            } finally {
                saveNewClientBtn.disabled = false;
                saveNewClientBtn.textContent = 'Guardar cliente';
            }
        };

        const openNewMascotaModal = () => {
            newMascotaModalError.innerHTML = '';
            newMascotaClienteEl.value = '';
            newMascotaNombreEl.value = '';
            newMascotaEspecieEl.value = '';
            newMascotaRazaEl.value = '';
            newMascotaTamanoEl.value = '';
            newMascotaModal.style.display = 'flex';
        };

        const closeNewMascotaModal = () => {
            newMascotaModal.style.display = 'none';
            newMascotaModalError.innerHTML = '';
        };

        const populateClienteSelect = () => {
            newMascotaClienteEl.innerHTML = '<option value="">Selecciona un cliente</option>' + allClientes.map(c => `<option value="${this.escapeAttr(c.id_usuario)}">${this.escapeAttr(c.nombre_completo || '')}</option>`).join('');
        };

        const saveNewMascota = async () => {
            try {
                saveNewMascotaBtn.disabled = true;
                saveNewMascotaBtn.textContent = 'Guardando...';
                newMascotaModalError.innerHTML = '';
                const result = await api.createReceptionMascota({
                    cliente_id: newMascotaClienteEl.value,
                    nombre: newMascotaNombreEl.value.trim(),
                    especie: newMascotaEspecieEl.value,
                    raza: newMascotaRazaEl.value.trim(),
                    tamano: newMascotaTamanoEl.value
                });
                if (!result.success) throw new Error(this.formatApiErrors(result.errors) || result.message);
                UI.alert(result.message || 'Mascota creada correctamente', 'success');
                closeNewMascotaModal();
                await loadClientes();
            } catch (error) {
                newMascotaModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error'}</div>`;
            } finally {
                saveNewMascotaBtn.disabled = false;
                saveNewMascotaBtn.textContent = 'Guardar mascota';
            }
        };

        // Event listeners
        newClientBtn.addEventListener('click', openNewClientModal);
        newMascotaBtn.addEventListener('click', openNewMascotaModal);
        closeNewClientModalBtn.addEventListener('click', closeNewClientModal);
        cancelNewClientBtn.addEventListener('click', closeNewClientModal);
        saveNewClientBtn.addEventListener('click', saveNewClient);
        closeNewMascotaModalBtn.addEventListener('click', closeNewMascotaModal);
        cancelNewMascotaBtn.addEventListener('click', closeNewMascotaModal);
        saveNewMascotaBtn.addEventListener('click', saveNewMascota);
        newClientModal.addEventListener('click', (e) => e.target === newClientModal && closeNewClientModal());
        newMascotaModal.addEventListener('click', (e) => e.target === newMascotaModal && closeNewMascotaModal());
        refreshBtn.addEventListener('click', loadClientes);

        loadClientes();
        populateClienteSelect();
    }

    /**
     * Vista real de citas para recepción.
     */
    showReceptionCitasPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Calendario / Citas</h1>
                            <p class="text-gray-600 mt-2">Lista real de citas desde la base de datos</p>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" id="newCitaBtn" class="btn btn-primary">+ Nueva Cita</button>
                            <button type="button" id="refreshCitasBtn" class="btn btn-secondary">Actualizar</button>
                        </div>
                    </div>

                    <div class="card mb-6" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px; align-items:end;">
                        <label style="display:flex; flex-direction:column; gap:8px;">
                            <span style="font-weight:700; color:var(--text-light);">Estado</span>
                            <select id="filterEstado" class="input">
                                <option value="">Todos</option>
                                <option value="Pendiente">Pendiente</option>
                                <option value="Agendada">Agendada</option>
                                <option value="Confirmada">Confirmada</option>
                                <option value="En Progreso">En Progreso</option>
                                <option value="Completada">Completada</option>
                                <option value="Cancelada">Cancelada</option>
                                <option value="No Asistio">No Asistio</option>
                            </select>
                        </label>
                        <label style="display:flex; flex-direction:column; gap:8px;">
                            <span style="font-weight:700; color:var(--text-light);">Fecha</span>
                            <input id="filterFecha" class="input" type="date">
                        </label>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" id="applyFiltersBtn" class="btn btn-primary">Filtrar</button>
                            <button type="button" id="clearFiltersBtn" class="btn btn-secondary">Limpiar</button>
                        </div>
                    </div>

                    <div id="citasStatus" class="mb-6"></div>
                    <div id="citasTable"></div>
                </div>

                <div id="reprogramarModal" class="modal" style="display:none;">
                    <div class="modal-content" style="max-width:540px;">
                        <div class="modal-header">
                            <h3 class="modal-title">Reprogramar cita</h3>
                            <button type="button" id="closeReprogramarModalBtn" class="modal-close">×</button>
                        </div>
                        <div class="modal-body">
                            <p id="reprogramarModalMeta" style="margin-top:0;color:var(--text-muted);"></p>
                            <label style="display:flex; flex-direction:column; gap:8px; margin-top:12px;">
                                <span style="font-weight:700; color:var(--text-light);">Nueva fecha y hora</span>
                                <input id="reprogramarFechaInput" type="datetime-local" class="input">
                            </label>
                            <div id="reprogramarModalError" style="margin-top:12px;"></div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" id="cancelReprogramarBtn" class="btn btn-secondary">Cancelar</button>
                            <button type="button" id="saveReprogramarBtn" class="btn btn-primary">Guardar</button>
                        </div>
                    </div>
                </div>

                <div id="newCitaModal" class="modal" style="display:none;">
                    <div class="modal-content" style="max-width:760px; width:calc(100% - 32px);">
                        <div class="modal-header">
                            <h3 class="modal-title">Nueva cita</h3>
                            <button type="button" id="closeNewCitaModalBtn" class="modal-close">×</button>
                        </div>
                        <div class="modal-body">
                            <div id="newCitaModalError" style="margin-bottom:12px;"></div>
                            <div class="card" style="margin-bottom:16px;">
                                <p style="margin:0;color:var(--text-light);">Estado inicial: <strong>Confirmada</strong></p>
                            </div>
                            <form id="newCitaForm" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px;">
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Cliente</span>
                                    <select id="newCitaCliente" class="input" required></select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Mascota</span>
                                    <select id="newCitaMascota" class="input" required></select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Groomer</span>
                                    <select id="newCitaGroomer" class="input" required></select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Servicio</span>
                                    <select id="newCitaServicio" class="input" required></select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Fecha y hora</span>
                                    <input id="newCitaFechaHora" type="datetime-local" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px; grid-column:1 / -1;">
                                    <span style="font-weight:700; color:var(--text-light);">Observaciones</span>
                                    <textarea id="newCitaObservaciones" class="input" rows="3" placeholder="Opcional"></textarea>
                                </label>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" id="cancelNewCitaBtn" class="btn btn-secondary">Cancelar</button>
                            <button type="button" id="saveNewCitaBtn" class="btn btn-primary">Guardar cita</button>
                        </div>
                    </div>
                </div>

                <div id="newClientModal" class="modal" style="display:none;">
                    <div class="modal-content" style="max-width:640px; width:calc(100% - 32px);">
                        <div class="modal-header">
                            <h3 class="modal-title">Nuevo Cliente</h3>
                            <button type="button" id="closeNewClientModalBtn" class="modal-close">×</button>
                        </div>
                        <div class="modal-body">
                            <div id="newClientModalError" style="margin-bottom:12px;"></div>
                            <form id="newClientForm" style="display:grid; gap:16px;">
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Nombre completo</span>
                                    <input id="newClientNombre" type="text" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Email</span>
                                    <input id="newClientEmail" type="email" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Teléfono</span>
                                    <input id="newClientTelefono" type="tel" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>CI</span>
                                    <input id="newClientCi" type="text" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Dirección</span>
                                    <input id="newClientDireccion" type="text" class="input" required>
                                </label>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" id="cancelNewClientBtn" class="btn btn-secondary">Cancelar</button>
                            <button type="button" id="saveNewClientBtn" class="btn btn-primary">Guardar cliente</button>
                        </div>
                    </div>
                </div>

                <div id="newMascotaModal" class="modal" style="display:none;">
                    <div class="modal-content" style="max-width:640px; width:calc(100% - 32px);">
                        <div class="modal-header">
                            <h3 class="modal-title">Nueva Mascota</h3>
                            <button type="button" id="closeNewMascotaModalBtn" class="modal-close">×</button>
                        </div>
                        <div class="modal-body">
                            <div id="newMascotaModalError" style="margin-bottom:12px;"></div>
                            <form id="newMascotaForm" style="display:grid; gap:16px;">
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Cliente</span>
                                    <select id="newMascotaCliente" class="input" required></select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Nombre</span>
                                    <input id="newMascotaNombre" type="text" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Especie</span>
                                    <select id="newMascotaEspecie" class="input" required>
                                        <option value="">Selecciona una especie</option>
                                        <option value="Perro">Perro</option>
                                        <option value="Gato">Gato</option>
                                        <option value="Otro">Otro</option>
                                    </select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Raza</span>
                                    <input id="newMascotaRaza" type="text" class="input" required>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span>Tamaño</span>
                                    <select id="newMascotaTamano" class="input" required>
                                        <option value="">Selecciona tamaño</option>
                                        <option value="Pequeño">Pequeño</option>
                                        <option value="Mediano">Mediano</option>
                                        <option value="Grande">Grande</option>
                                    </select>
                                </label>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" id="cancelNewMascotaBtn" class="btn btn-secondary">Cancelar</button>
                            <button type="button" id="saveNewMascotaBtn" class="btn btn-primary">Guardar mascota</button>
                        </div>
                    </div>
                </div>

                <div id="pagoModal" class="modal" style="display:none;">
                    <div class="modal-content" style="max-width:560px; width:calc(100% - 32px);">
                        <div class="modal-header">
                            <h3 class="modal-title">Registrar pago</h3>
                            <button type="button" id="closePagoModalBtn" class="modal-close">×</button>
                        </div>
                        <div class="modal-body">
                            <p id="pagoModalMeta" style="margin-top:0;color:#e2e8f0;"></p>
                            <div id="pagoModalError"></div>
                            <form id="pagoForm" style="display:grid; gap:16px; margin-top:12px;">
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Monto</span>
                                    <input id="pagoMonto" type="number" step="0.01" min="0" class="input" required style="font-weight:700; color:var(--text-muted);>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Método de pago</span>
                                    <select id="pagoMetodo" class="input" required style="font-weight:700; color:var(--text-muted);>
                                        <option value="">Selecciona un método</option>
                                        <option value="Efectivo">Efectivo</option>
                                        <option value="QR">QR</option>
                                        <option value="Transferencia">Transferencia</option>
                                    </select>
                                </label>
                                <label style="display:flex; flex-direction:column; gap:8px;">
                                    <span style="font-weight:700; color:var(--text-light);">Referencia de transacción</span>
                                    <input id="pagoReferencia" type="text" class="input" placeholder="Opcional para QR / Transferencia"style="font-weight:700; color:var(--text-muted);>
                                </label>
                            </form>
                        </div>
                        <br>
                        <br>
                        <div class="modal-footer">
                            <button type="button" id="cancelPagoBtn" class="btn btn-secondary" style="border-color: var(--secondary);">Cancelar</button>
                            <button type="button" id="viewReciboBtn" class="btn btn-secondary" style="display:none; margin-right:8px;">Ver recibo</button>
                            <button type="button" id="savePagoBtn" class="btn btn-primary">Registrar pago</button>
                        </div>
                    </div>
                </div>

                <div id="reciboModal" class="modal" style="display:none;">
                    <div class="modal-content" style="max-width:520px; width:calc(100% - 32px);">
                        <div class="modal-header">
                            <h3 class="modal-title">Recibo de pago</h3>
                            <button type="button" id="closeReciboModalBtn" class="modal-close">×</button>
                        </div>
                        <div class="modal-body" id="reciboModalBody" style="display:grid; gap:12px;">
                            <p style="color:#cbd5e1; margin:0;">Cargando recibo...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const statusEl = document.getElementById('citasStatus');
        const tableEl = document.getElementById('citasTable');
        const newCitaBtn = document.getElementById('newCitaBtn');
        const refreshBtn = document.getElementById('refreshCitasBtn');
        const filterEstadoEl = document.getElementById('filterEstado');
        const filterFechaEl = document.getElementById('filterFecha');
        const applyFiltersBtn = document.getElementById('applyFiltersBtn');
        const clearFiltersBtn = document.getElementById('clearFiltersBtn');
        const reprogramarModal = document.getElementById('reprogramarModal');
        const newCitaModal = document.getElementById('newCitaModal');
        const pagoModal = document.getElementById('pagoModal');
        const closeReprogramarModalBtn = document.getElementById('closeReprogramarModalBtn');
        const cancelReprogramarBtn = document.getElementById('cancelReprogramarBtn');
        const saveReprogramarBtn = document.getElementById('saveReprogramarBtn');
        const reprogramarFechaInput = document.getElementById('reprogramarFechaInput');
        const reprogramarModalMeta = document.getElementById('reprogramarModalMeta');
        const reprogramarModalError = document.getElementById('reprogramarModalError');
        const closeNewCitaModalBtn = document.getElementById('closeNewCitaModalBtn');
        const cancelNewCitaBtn = document.getElementById('cancelNewCitaBtn');
        const saveNewCitaBtn = document.getElementById('saveNewCitaBtn');
        const newCitaModalError = document.getElementById('newCitaModalError');
        const newCitaClienteEl = document.getElementById('newCitaCliente');
        const newCitaMascotaEl = document.getElementById('newCitaMascota');
        const newCitaGroomerEl = document.getElementById('newCitaGroomer');
        const newCitaServicioEl = document.getElementById('newCitaServicio');
        const newCitaFechaHoraEl = document.getElementById('newCitaFechaHora');
        const newCitaObservacionesEl = document.getElementById('newCitaObservaciones');
        const newClientBtn = document.getElementById('newClientBtn');
        const newMascotaBtn = document.getElementById('newMascotaBtn');
        const newClientModal = document.getElementById('newClientModal');
        const closeNewClientModalBtn = document.getElementById('closeNewClientModalBtn');
        const cancelNewClientBtn = document.getElementById('cancelNewClientBtn');
        const saveNewClientBtn = document.getElementById('saveNewClientBtn');
        const newClientModalError = document.getElementById('newClientModalError');
        const newClientNombreEl = document.getElementById('newClientNombre');
        const newClientEmailEl = document.getElementById('newClientEmail');
        const newClientTelefonoEl = document.getElementById('newClientTelefono');
        const newClientCiEl = document.getElementById('newClientCi');
        const newClientDireccionEl = document.getElementById('newClientDireccion');
        const newMascotaModal = document.getElementById('newMascotaModal');
        const closeNewMascotaModalBtn = document.getElementById('closeNewMascotaModalBtn');
        const cancelNewMascotaBtn = document.getElementById('cancelNewMascotaBtn');
        const saveNewMascotaBtn = document.getElementById('saveNewMascotaBtn');
        const newMascotaModalError = document.getElementById('newMascotaModalError');
        const newMascotaClienteEl = document.getElementById('newMascotaCliente');
        const newMascotaNombreEl = document.getElementById('newMascotaNombre');
        const newMascotaEspecieEl = document.getElementById('newMascotaEspecie');
        const newMascotaRazaEl = document.getElementById('newMascotaRaza');
        const newMascotaTamanoEl = document.getElementById('newMascotaTamano');
        const closePagoModalBtn = document.getElementById('closePagoModalBtn');
        const cancelPagoBtn = document.getElementById('cancelPagoBtn');
        const viewReciboBtn = document.getElementById('viewReciboBtn');
        const savePagoBtn = document.getElementById('savePagoBtn');
        const pagoModalMeta = document.getElementById('pagoModalMeta');
        const pagoModalError = document.getElementById('pagoModalError');
        const pagoMontoEl = document.getElementById('pagoMonto');
        const pagoMetodoEl = document.getElementById('pagoMetodo');
        const pagoReferenciaEl = document.getElementById('pagoReferencia');
        const reciboModal = document.getElementById('reciboModal');
        const reciboModalBody = document.getElementById('reciboModalBody');
        const closeReciboModalBtn = document.getElementById('closeReciboModalBtn');

        let allCitas = [];
        let citaReprogramarSeleccionada = null;
        let citaPagoSeleccionada = null;
        let reciboPagoId = null;
        let citaFormOptions = { clientes: [], groomers: [], servicios: [] };
        let mascotasFormOptions = [];

        const renderSelectOptions = (selectEl, options, placeholder, valueKey, labelFn) => {
            if (!selectEl) return;
            const items = Array.isArray(options) ? options : [];
            selectEl.innerHTML = [`<option value="">${placeholder}</option>`].concat(items.map((item) => {
                const value = this.escapeAttr(String(item[valueKey] ?? ''));
                const label = this.escapeAttr(labelFn(item));
                return `<option value="${value}">${label}</option>`;
            })).join('');
        };

        const openReprogramarModal = (cita) => {
            citaReprogramarSeleccionada = cita;
            reprogramarModalMeta.textContent = `${cita.cliente_nombre || 'Sin cliente'} · ${cita.mascota_nombre || 'Sin mascota'} · ${cita.servicio_nombre || 'Sin servicio'}`;
            reprogramarFechaInput.value = (cita.fecha_cita || '').replace(' ', 'T').slice(0, 16);
            reprogramarModalError.innerHTML = '';
            reprogramarModal.style.display = 'flex';
        };

        const closeReprogramarModal = () => {
            citaReprogramarSeleccionada = null;
            reprogramarModal.style.display = 'none';
            reprogramarModalError.innerHTML = '';
        };

        const openPagoModal = (cita) => {
            citaPagoSeleccionada = cita;
            pagoModalMeta.textContent = `${cita.cliente_nombre || 'Sin cliente'} · ${cita.mascota_nombre || 'Sin mascota'} · ${cita.servicio_nombre || 'Sin servicio'}`;
            pagoMontoEl.value = Number(cita.servicio_precio || 0).toFixed(2);
            pagoMetodoEl.value = '';
            pagoReferenciaEl.value = '';
            pagoModalError.innerHTML = '';
            if (viewReciboBtn) {
                viewReciboBtn.style.display = 'none';
                viewReciboBtn.dataset.pagoId = '';
            }
            reciboPagoId = null;
            pagoModal.style.display = 'flex';
        };

        const closeReciboModal = () => {
            if (reciboModal) {
                reciboModal.style.display = 'none';
            }
            if (reciboModalBody) {
                reciboModalBody.innerHTML = '';
            }
        };

        const openReciboModal = async (pagoId) => {
            if (!pagoId || !reciboModal || !reciboModalBody) {
                return;
            }

            reciboModalBody.innerHTML = '<p style="color:#cbd5e1; margin:0;">Cargando recibo...</p>';
            reciboModal.style.display = 'flex';

            try {
                const result = await api.getReceptionPago(pagoId);
                if (!result.success) {
                    reciboModalBody.innerHTML = `<div class="alert alert-danger">${this.formatApiErrors(result.errors) || result.message || 'No se pudo cargar el recibo'}</div>`;
                    return;
                }

                const pago = result.data || {};
                reciboModalBody.innerHTML = `
                    <div style="display:grid; gap:10px;">
                        <div><strong>Cliente:</strong> ${this.escapeHtml(pago.cliente_nombre || 'No disponible')}</div>
                        <div><strong>Servicio:</strong> ${this.escapeHtml(pago.servicio_nombre || 'No disponible')}</div>
                        <div><strong>Monto:</strong> ${this.escapeHtml(Number(pago.pago_monto || 0).toFixed(2))}</div>
                        <div><strong>Método:</strong> ${this.escapeHtml(pago.pago_metodo || pago.factura_metodo || 'No disponible')}</div>
                        <div><strong>Fecha:</strong> ${this.escapeHtml(pago.fecha_pago || pago.factura_fecha_emision || 'No disponible')}</div>
                        <div><strong>Número de factura:</strong> ${this.escapeHtml(String(pago.numero_factura || 'No disponible'))}</div>
                    </div>
                `;
            } catch (error) {
                reciboModalBody.innerHTML = `<div class="alert alert-danger">${error.message || 'Error cargando recibo'}</div>`;
            }
        };

        const closePagoModal = () => {
            citaPagoSeleccionada = null;
            pagoModal.style.display = 'none';
            pagoModalError.innerHTML = '';
        };

        const openNewCitaModal = async () => {
            newCitaModalError.innerHTML = '';
            newCitaModal.style.display = 'flex';
            newCitaFechaHoraEl.value = '';
            newCitaObservacionesEl.value = '';
            newCitaClienteEl.value = '';
            newCitaMascotaEl.innerHTML = '<option value="">Selecciona un cliente</option>';

            try {
                newCitaModalError.innerHTML = '<div class="alert alert-info">Cargando opciones...</div>';
                const result = await api.getReceptionCitaFormOptions();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las opciones');
                }

                citaFormOptions = result.data || { clientes: [], groomers: [], servicios: [] };
                renderSelectOptions(newCitaClienteEl, citaFormOptions.clientes || [], 'Selecciona un cliente', 'id_usuario', (item) => `${item.nombre_completo || 'Cliente'}${item.email ? ` · ${item.email}` : ''}`);
                renderSelectOptions(newCitaGroomerEl, citaFormOptions.groomers || [], 'Selecciona un groomer', 'id_groomer', (item) => item.nombre_completo || 'Groomer');
                renderSelectOptions(newCitaServicioEl, citaFormOptions.servicios || [], 'Selecciona un servicio', 'id_servicio', (item) => item.nombre_servicio || 'Servicio');
                newCitaModalError.innerHTML = '';
            } catch (error) {
                newCitaModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        const closeNewCitaModal = () => {
            newCitaModal.style.display = 'none';
            newCitaModalError.innerHTML = '';
        };

        const loadReceptionFormOptions = async () => {
            const result = await api.getReceptionCitaFormOptions();
            if (this.isUnauthorizedResult(result)) {
                return false;
            }
            if (!result.success) {
                throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las opciones');
            }

            citaFormOptions = result.data || { clientes: [], groomers: [], servicios: [] };
            return true;
        };

        const refreshClientSelectors = () => {
            renderSelectOptions(newCitaClienteEl, citaFormOptions.clientes || [], 'Selecciona un cliente', 'id_usuario', (item) => `${item.nombre_completo || 'Cliente'}${item.email ? ` · ${item.email}` : ''}`);
            renderSelectOptions(newMascotaClienteEl, citaFormOptions.clientes || [], 'Selecciona un cliente', 'id_usuario', (item) => `${item.nombre_completo || 'Cliente'}${item.email ? ` · ${item.email}` : ''}`);
        };

        const openNewClientModal = () => {
            newClientModalError.innerHTML = '';
            newClientModal.style.display = 'flex';
            newClientNombreEl.value = '';
            newClientEmailEl.value = '';
            newClientTelefonoEl.value = '';
            newClientCiEl.value = '';
            newClientDireccionEl.value = '';
        };

        const closeNewClientModal = () => {
            newClientModal.style.display = 'none';
            newClientModalError.innerHTML = '';
        };

        const openNewMascotaModal = async () => {
            newMascotaModalError.innerHTML = '';
            newMascotaModal.style.display = 'flex';
            newMascotaNombreEl.value = '';
            newMascotaEspecieEl.value = '';
            newMascotaRazaEl.value = '';
            newMascotaTamanoEl.value = '';
            newMascotaClienteEl.innerHTML = '<option value="">Cargando clientes...</option>';

            if (!citaFormOptions.clientes || !citaFormOptions.clientes.length) {
                try {
                    await loadReceptionFormOptions();
                } catch (error) {
                    newMascotaModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error al cargar clientes'}</div>`;
                    return;
                }
            }

            refreshClientSelectors();
        };

        const closeNewMascotaModal = () => {
            newMascotaModal.style.display = 'none';
            newMascotaModalError.innerHTML = '';
        };

        const saveNewClient = async () => {
            const payload = {
                nombre_completo: newClientNombreEl.value.trim(),
                email: newClientEmailEl.value.trim(),
                telefono: newClientTelefonoEl.value.trim(),
                ci: newClientCiEl.value.trim(),
                direccion_fisica: newClientDireccionEl.value.trim()
            };

            try {
                saveNewClientBtn.disabled = true;
                saveNewClientBtn.textContent = 'Guardando...';
                newClientModalError.innerHTML = '';

                const result = await api.createReceptionCliente(payload);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo crear el cliente');
                }

                UI.alert(result.message || 'Cliente creado correctamente', 'success');
                closeNewClientModal();
                await loadReceptionFormOptions();
                refreshClientSelectors();
            } catch (error) {
                newClientModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            } finally {
                saveNewClientBtn.disabled = false;
                saveNewClientBtn.textContent = 'Guardar cliente';
            }
        };

        const saveNewMascota = async () => {
            const payload = {
                cliente_id: newMascotaClienteEl.value,
                nombre: newMascotaNombreEl.value.trim(),
                especie: newMascotaEspecieEl.value,
                raza: newMascotaRazaEl.value.trim(),
                tamano: newMascotaTamanoEl.value
            };

            try {
                saveNewMascotaBtn.disabled = true;
                saveNewMascotaBtn.textContent = 'Guardando...';
                newMascotaModalError.innerHTML = '';

                const result = await api.createReceptionMascota(payload);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo crear la mascota');
                }

                UI.alert(result.message || 'Mascota creada correctamente', 'success');
                closeNewMascotaModal();
                await loadReceptionFormOptions();
                refreshClientSelectors();
            } catch (error) {
                newMascotaModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            } finally {
                saveNewMascotaBtn.disabled = false;
                saveNewMascotaBtn.textContent = 'Guardar mascota';
            }
        };

        const loadMascotasForCliente = async (clienteId) => {
            mascotasFormOptions = [];
            newCitaMascotaEl.innerHTML = '<option value="">Cargando mascotas...</option>';

            if (!clienteId) {
                newCitaMascotaEl.innerHTML = '<option value="">Selecciona un cliente</option>';
                return;
            }

            const result = await api.getReceptionMascotasByCliente(clienteId);
            if (this.isUnauthorizedResult(result)) {
                return;
            }

            if (!result.success) {
                throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las mascotas');
            }

            mascotasFormOptions = Array.isArray(result.data) ? result.data : [];
            renderSelectOptions(newCitaMascotaEl, mascotasFormOptions, 'Selecciona una mascota', 'id_mascota', (item) => `${item.nombre || 'Mascota'}${item.especie ? ` · ${item.especie}` : ''}${item.raza ? ` · ${item.raza}` : ''}`);
        };

        const getFilteredCitas = () => {
            const estado = String(filterEstadoEl?.value || '').trim().toLowerCase();
            const fecha = String(filterFechaEl?.value || '').trim();

            return allCitas.filter((cita) => {
                const estadoCita = String(cita.estado || '').toLowerCase();
                const fechaCita = String(cita.fecha_cita || '').slice(0, 10);
                if (estado && estadoCita !== estado) return false;
                if (fecha && fechaCita !== fecha) return false;
                return true;
            });
        };

        const renderError = (message) => {
            statusEl.innerHTML = `
                <div class="alert alert-danger">
                    <span>✕</span>
                    <span>${message}</span>
                </div>
            `;
            tableEl.innerHTML = '';
        };

        const renderEmpty = (message = 'No hay citas registradas') => {
            statusEl.innerHTML = `
                <div class="card">
                    <p class="text-gray-200" style="margin:0;">${message}</p>
                </div>
            `;
            tableEl.innerHTML = '';
        };

        const renderBadge = (estado) => {
            const meta = {
                pendiente: { label: 'Pendiente', bg: 'rgba(255, 214, 10, 0.16)', color: '#ffd60a' },
                confirmada: { label: 'Confirmada', bg: 'rgba(6, 214, 160, 0.16)', color: '#06d6a0' },
                cancelada: { label: 'Cancelada', bg: 'rgba(239, 71, 111, 0.16)', color: '#ef476f' }
            }[String(estado || '').toLowerCase()] || { label: estado || 'Desconocido', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' };

            return `<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${meta.bg}; color:${meta.color}; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">${meta.label}</span>`;
        };

        const renderRows = (citas) => citas.map((cita) => {
            const fecha = cita.fecha_cita ? UI.formatDate(cita.fecha_cita) : 'Sin fecha';
            const servicio = cita.servicio_nombre ? this.escapeAttr(cita.servicio_nombre) : 'Sin servicio';
            const notas = cita.notas ? this.escapeAttr(cita.notas) : '—';
            const estado = String(cita.estado || '').toLowerCase();
            const isPaid = Boolean(cita.pago_id || String(cita.estado_factura || '').toLowerCase() === 'pagada');
            const canConfirm = estado === 'pendiente' || estado === 'agendada';
            const canCancel = estado !== 'cancelada' && estado !== 'completada';
            const canRegisterPago = !isPaid && ['confirmada', 'completada'].includes(estado);
            const pagoBadge = isPaid ? '<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:rgba(6, 214, 160, 0.16); color:#06d6a0; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; margin-right:8px;">Pagado</span>' : '';

            return `
                <tr>
                    <td>${fecha}</td>
                    <td>
                        <strong>${this.escapeAttr(cita.cliente_nombre)}</strong><br>
                        <span style="color: var(--text-muted); font-size: 12px;">${this.escapeAttr(cita.cliente_email || '')}</span><br>
                        <span style="color: var(--text-muted); font-size: 12px;">${this.escapeAttr(cita.cliente_telefono || '')}</span>
                    </td>
                    <td>${this.escapeAttr(cita.mascota_nombre)}</td>
                    <td>${servicio}</td>
                    <td>${renderBadge(cita.estado)}</td>
                    <td>${notas}</td>
                    <td>
                        ${pagoBadge}
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            ${canConfirm ? `<button type="button" class="btn btn-primary btn-cita-action" data-action="confirm" data-id="${this.escapeAttr(cita.id_cita)}">Confirmar</button>` : ''}
                            <button type="button" class="btn btn-secondary btn-cita-action" data-action="reprogramar" data-id="${this.escapeAttr(cita.id_cita)}">Reprogramar</button>
                            ${canCancel ? `<button type="button" class="btn btn-secondary btn-cita-action" data-action="cancel" data-id="${this.escapeAttr(cita.id_cita)}">Cancelar</button>` : ''}
                            ${canRegisterPago ? `<button type="button" class="btn btn-primary btn-cita-action" data-action="pago" data-id="${this.escapeAttr(cita.id_cita)}">Registrar Pago</button>` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        const bindActions = () => {
            document.querySelectorAll('.btn-cita-action').forEach((button) => {
                button.addEventListener('click', async () => {
                    const citaId = button.getAttribute('data-id');
                    const action = button.getAttribute('data-action');
                    const cita = allCitas.find((item) => String(item.id_cita) === String(citaId));
                    const originalText = button.textContent;

                    if (action === 'reprogramar') {
                        if (cita) {
                            openReprogramarModal(cita);
                        }
                        return;
                    }

                    if (action === 'pago') {
                        if (cita) {
                            openPagoModal(cita);
                        }
                        return;
                    }

                    try {
                        button.disabled = true;
                        button.textContent = action === 'confirm' ? 'Confirmando...' : 'Cancelando...';

                        const result = action === 'confirm'
                            ? await api.confirmReceptionCita(citaId)
                            : await api.cancelReceptionCita(citaId);

                        if (result.success) {
                            UI.alert(result.message || 'Estado de cita actualizado', 'success');
                            await loadCitas();
                        } else {
                            UI.alert(this.formatApiErrors(result.errors) || result.message || 'No se pudo actualizar la cita', 'danger');
                        }
                    } catch (error) {
                        UI.alert('Error al actualizar cita: ' + (error.message || 'Error de conexión'), 'danger');
                    } finally {
                        button.disabled = false;
                        button.textContent = originalText;
                    }
                });
            });
        };

        const renderFiltered = () => {
            const filtered = getFilteredCitas();

            if (!allCitas.length) {
                renderEmpty('No hay citas registradas');
                return;
            }

            if (!filtered.length) {
                statusEl.innerHTML = `
                    <div class="card">
                        <p class="text-gray-200" style="margin:0;">No hay citas que coincidan con los filtros seleccionados</p>
                    </div>
                `;
                tableEl.innerHTML = '';
                return;
            }

            const totales = {
                total: filtered.length,
                pendientes: filtered.filter(cita => String(cita.estado || '').toLowerCase() === 'pendiente').length,
                agendadas: filtered.filter(cita => String(cita.estado || '').toLowerCase() === 'agendada').length,
                confirmadas: filtered.filter(cita => String(cita.estado || '').toLowerCase() === 'confirmada').length,
                canceladas: filtered.filter(cita => String(cita.estado || '').toLowerCase() === 'cancelada').length
            };

            statusEl.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div class="card"><h3 class="card-header">Total filtradas</h3><p style="margin:0; font-size:28px; font-weight:700; color:var(--text-light);">${totales.total}</p></div>
                    <div class="card"><h3 class="card-header">Pendientes</h3><p style="margin:0; font-size:28px; font-weight:700; color:#ffd60a;">${totales.pendientes}</p></div>
                    <div class="card"><h3 class="card-header">Agendadas</h3><p style="margin:0; font-size:28px; font-weight:700; color:#00bfff;">${totales.agendadas}</p></div>
                    <div class="card"><h3 class="card-header">Confirmadas</h3><p style="margin:0; font-size:28px; font-weight:700; color:#06d6a0;">${totales.confirmadas}</p></div>
                    <div class="card"><h3 class="card-header">Canceladas</h3><p style="margin:0; font-size:28px; font-weight:700; color:#ef476f;">${totales.canceladas}</p></div>
                </div>
            `;

            tableEl.innerHTML = `
                <div class="card" style="overflow-x:auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th>Cliente</th>
                                <th>Mascota</th>
                                <th>Servicio</th>
                                <th>Estado</th>
                                <th>Notas</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${renderRows(filtered)}
                        </tbody>
                    </table>
                </div>
            `;

            bindActions();
        };

        const loadCitas = async () => {
            UI.showLoading(statusEl);
            tableEl.innerHTML = '';

            try {
                const result = await api.getReceptionCitas();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las citas');
                }

                allCitas = Array.isArray(result.data) ? result.data : [];
                renderFiltered();
            } catch (error) {
                renderError(`Error al cargar citas: ${error.message || 'Error de conexión'}`);
            }
        };

        const applyCurrentFilters = () => {
            renderFiltered();
        };

        const clearCurrentFilters = () => {
            if (filterEstadoEl) filterEstadoEl.value = '';
            if (filterFechaEl) filterFechaEl.value = '';
            renderFiltered();
        };

        const saveReprogramacion = async () => {
            if (!citaReprogramarSeleccionada) return;

            const rawValue = String(reprogramarFechaInput.value || '').trim();
            if (!rawValue) {
                reprogramarModalError.innerHTML = `<div class="alert alert-danger">Debes seleccionar una fecha y hora.</div>`;
                return;
            }

            const formattedValue = rawValue.length === 16 ? `${rawValue}:00` : rawValue.replace('T', ' ');

            try {
                saveReprogramarBtn.disabled = true;
                saveReprogramarBtn.textContent = 'Guardando...';
                const result = await api.reprogramarReceptionCita(citaReprogramarSeleccionada.id_cita, formattedValue);

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo reprogramar la cita');
                }

                UI.alert(result.message || 'Cita reprogramada correctamente', 'success');
                closeReprogramarModal();
                await loadCitas();
            } catch (error) {
                reprogramarModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            } finally {
                saveReprogramarBtn.disabled = false;
                saveReprogramarBtn.textContent = 'Guardar';
            }
        };

        const savePago = async () => {
            if (!citaPagoSeleccionada) return;

            const monto = Number(pagoMontoEl.value || 0);
            const metodoPago = String(pagoMetodoEl.value || '').trim();
            const referencia = String(pagoReferenciaEl.value || '').trim();

            if (!monto || monto <= 0) {
                pagoModalError.innerHTML = `<div class="alert alert-danger">Debes indicar un monto válido.</div>`;
                return;
            }

            if (!metodoPago) {
                pagoModalError.innerHTML = `<div class="alert alert-danger">Debes seleccionar un método de pago.</div>`;
                return;
            }

            try {
                savePagoBtn.disabled = true;
                savePagoBtn.textContent = 'Registrando...';
                pagoModalError.innerHTML = '';

                const result = await api.createReceptionPago({
                    cita_id: citaPagoSeleccionada.id_cita,
                    monto,
                    metodo_pago: metodoPago,
                    referencia_transaccion: referencia
                });

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo registrar el pago');
                }

                UI.alert(result.message || 'Pago registrado correctamente', 'success');
                if (viewReciboBtn) {
                    viewReciboBtn.dataset.pagoId = result.data.id_pago || '';
                    viewReciboBtn.style.display = 'inline-flex';
                }
                reciboPagoId = result.data.id_pago || null;
                pagoModalError.innerHTML = '<div class="alert alert-success">Pago registrado correctamente. Puedes ver el recibo.</div>';
                await loadCitas();
            } catch (error) {
                pagoModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            } finally {
                savePagoBtn.disabled = false;
                savePagoBtn.textContent = 'Registrar pago';
            }
        };

        const saveNewCita = async () => {
            const payload = {
                cliente_id: newCitaClienteEl.value,
                mascota_id: newCitaMascotaEl.value,
                groomer_id: newCitaGroomerEl.value,
                servicio_id: newCitaServicioEl.value,
                fecha_hora_inicio: newCitaFechaHoraEl.value,
                observaciones: newCitaObservacionesEl.value || ''
            };

            try {
                saveNewCitaBtn.disabled = true;
                saveNewCitaBtn.textContent = 'Guardando...';
                newCitaModalError.innerHTML = '';

                const result = await api.createReceptionCita(payload);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo crear la cita');
                }

                UI.alert(result.message || 'Cita creada correctamente', 'success');
                closeNewCitaModal();
                await loadCitas();
            } catch (error) {
                newCitaModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            } finally {
                saveNewCitaBtn.disabled = false;
                saveNewCitaBtn.textContent = 'Guardar cita';
            }
        };

        newCitaBtn.addEventListener('click', openNewCitaModal);
        refreshBtn.addEventListener('click', loadCitas);
        applyFiltersBtn.addEventListener('click', applyCurrentFilters);
        clearFiltersBtn.addEventListener('click', clearCurrentFilters);
        filterEstadoEl.addEventListener('change', applyCurrentFilters);
        filterFechaEl.addEventListener('change', applyCurrentFilters);
        closeReprogramarModalBtn.addEventListener('click', closeReprogramarModal);
        cancelReprogramarBtn.addEventListener('click', closeReprogramarModal);
        saveReprogramarBtn.addEventListener('click', saveReprogramacion);
        closePagoModalBtn.addEventListener('click', closePagoModal);
        cancelPagoBtn.addEventListener('click', closePagoModal);
        if (viewReciboBtn) {
            viewReciboBtn.addEventListener('click', () => {
                const pagoId = viewReciboBtn.dataset.pagoId || reciboPagoId;
                if (pagoId) {
                    openReciboModal(pagoId);
                }
            });
        }
        savePagoBtn.addEventListener('click', savePago);
        closeNewCitaModalBtn.addEventListener('click', closeNewCitaModal);
        cancelNewCitaBtn.addEventListener('click', closeNewCitaModal);
        saveNewCitaBtn.addEventListener('click', saveNewCita);
        newCitaClienteEl.addEventListener('change', async () => {
            try {
                await loadMascotasForCliente(newCitaClienteEl.value);
            } catch (error) {
                newCitaModalError.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        });
        if (newClientBtn) {
            newClientBtn.addEventListener('click', openNewClientModal);
        }
        if (newMascotaBtn) {
            newMascotaBtn.addEventListener('click', openNewMascotaModal);
        }
        closeNewClientModalBtn.addEventListener('click', closeNewClientModal);
        cancelNewClientBtn.addEventListener('click', closeNewClientModal);
        saveNewClientBtn.addEventListener('click', saveNewClient);
        closeNewMascotaModalBtn.addEventListener('click', closeNewMascotaModal);
        cancelNewMascotaBtn.addEventListener('click', closeNewMascotaModal);
        saveNewMascotaBtn.addEventListener('click', saveNewMascota);
        newClientModal.addEventListener('click', (event) => {
            if (event.target === newClientModal) {
                closeNewClientModal();
            }
        });
        newMascotaModal.addEventListener('click', (event) => {
            if (event.target === newMascotaModal) {
                closeNewMascotaModal();
            }
        });
        reprogramarModal.addEventListener('click', (event) => {
            if (event.target === reprogramarModal) {
                closeReprogramarModal();
            }
        });
        pagoModal.addEventListener('click', (event) => {
            if (event.target === pagoModal) {
                closePagoModal();
            }
        });
        newCitaModal.addEventListener('click', (event) => {
            if (event.target === newCitaModal) {
                closeNewCitaModal();
            }
        });

        if (reciboModal) {
            reciboModal.addEventListener('click', (event) => {
                if (event.target === reciboModal) {
                    closeReciboModal();
                }
            });
            if (closeReciboModalBtn) {
                closeReciboModalBtn.addEventListener('click', closeReciboModal);
            }
        }

        // Ejecutar carga inicial de citas una vez que la vista está montada.
        requestAnimationFrame(async () => {
            console.log('Ejecutando loadCitas...');
            await loadCitas();
        });
    }

    async showReceptionPagosPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Pagos</h1>
                            <p class="text-gray-600 mt-2">Cobros registrados desde recepción.</p>
                        </div>
                        <button type="button" id="refreshPagosBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="pagosStatus" class="mb-6"></div>
                    <div id="pagosTable"></div>
                </div>
            </div>
        `;

        const statusEl = document.getElementById('pagosStatus');
        const tableEl = document.getElementById('pagosTable');
        const refreshBtn = document.getElementById('refreshPagosBtn');

        let pagos = [];

        const renderRows = (items) => items.map((pago) => `
            <tr>
                <td>${this.escapeHtml(pago.numero_factura || 'Sin factura')}</td>
                <td>${this.escapeHtml(pago.cliente_nombre || 'Sin cliente')}</td>
                <td>${this.escapeHtml(pago.servicio_nombre || 'Sin servicio')}</td>
                <td>${this.escapeHtml(Number(pago.pago_monto || 0).toFixed(2))}</td>
                <td>${this.escapeHtml(pago.pago_metodo || 'No definido')}</td>
                <td>${this.escapeHtml(pago.fecha_pago || 'No disponible')}</td>
                <td>${this.escapeHtml(pago.estado_pago || 'No disponible')}</td>
                <td>${this.escapeHtml(pago.referencia_transaccion || '-')}</td>
            </tr>
        `).join('');

        const renderPagos = () => {
            if (!pagos.length) {
                statusEl.innerHTML = `<div class="alert alert-info">No hay pagos registrados.</div>`;
                tableEl.innerHTML = '';
                return;
            }

            statusEl.innerHTML = '';
            tableEl.innerHTML = `
                <div class="overflow-auto">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Factura</th>
                                <th>Cliente</th>
                                <th>Servicio</th>
                                <th>Monto</th>
                                <th>Método</th>
                                <th>Fecha pago</th>
                                <th>Estado</th>
                                <th>Referencia</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${renderRows(pagos)}
                        </tbody>
                    </table>
                </div>
            `;
        };

        const loadPagos = async () => {
            UI.showLoading(statusEl);
            tableEl.innerHTML = '';

            try {
                const result = await api.getReceptionPagos();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar los pagos');
                }

                pagos = Array.isArray(result.data) ? result.data : [];
                renderPagos();
            } catch (error) {
                statusEl.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        refreshBtn.addEventListener('click', loadPagos);
        requestAnimationFrame(loadPagos);
    }

    async showReceptionFacturacionPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Facturación</h1>
                            <p class="text-gray-600 mt-2">Facturas generadas desde recepción.</p>
                        </div>
                        <button type="button" id="refreshFacturasBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="facturasStatus" class="mb-6"></div>
                    <div id="facturasTable"></div>
                </div>
            </div>
        `;

        const statusEl = document.getElementById('facturasStatus');
        const tableEl = document.getElementById('facturasTable');
        const refreshBtn = document.getElementById('refreshFacturasBtn');

        let facturas = [];

        const renderRows = (items) => items.map((factura) => `
            <tr>
                <td>${this.escapeHtml(factura.numero_factura || 'Sin factura')}</td>
                <td>${this.escapeHtml(factura.cliente_nombre || 'Sin cliente')}</td>
                <td>${this.escapeHtml(factura.servicio_nombre || 'Sin servicio')}</td>
                <td>${this.escapeHtml(Number(factura.factura_total || 0).toFixed(2))}</td>
                <td>${this.escapeHtml(factura.factura_metodo || 'No definido')}</td>
                <td>${this.escapeHtml(factura.factura_fecha_emision || 'No disponible')}</td>
                <td>${this.escapeHtml(factura.estado_factura || 'No disponible')}</td>
                <td>${this.escapeHtml(factura.pago_metodo || '-')}</td>
            </tr>
        `).join('');

        const renderFacturas = () => {
            if (!facturas.length) {
                statusEl.innerHTML = `<div class="alert alert-info">No hay facturas registradas.</div>`;
                tableEl.innerHTML = '';
                return;
            }

            statusEl.innerHTML = '';
            tableEl.innerHTML = `
                <div class="overflow-auto">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Factura</th>
                                <th>Cliente</th>
                                <th>Servicio</th>
                                <th>Total</th>
                                <th>Método</th>
                                <th>Fecha emisión</th>
                                <th>Estado</th>
                                <th>Pago</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${renderRows(facturas)}
                        </tbody>
                    </table>
                </div>
            `;
        };

        const loadFacturas = async () => {
            UI.showLoading(statusEl);
            tableEl.innerHTML = '';

            try {
                const result = await api.getReceptionPagos();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las facturas');
                }

                facturas = Array.isArray(result.data) ? result.data : [];
                renderFacturas();
            } catch (error) {
                statusEl.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        refreshBtn.addEventListener('click', loadFacturas);
        requestAnimationFrame(loadFacturas);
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
     * Vista de Solicitar Cita para cliente autenticado.
     */
    showSolicitarCitaPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 class="text-4xl font-bold text-gray-900">Solicitar Cita</h1>
                                <p class="text-gray-600 mt-2">Agenda un servicio para una de tus mascotas</p>
                            </div>
                            <div style="display:flex;gap:8px;align-items:center;">
                                <button type="button" id="refreshCitaFormBtn" class="btn btn-secondary">Actualizar opciones</button>
                                <button type="button" id="refreshClienteCitasBtn" class="btn btn-secondary">Actualizar Mis Citas</button>
                            </div>
                        </div>

                        <div id="solicitarCitaMessage" class="mb-6"></div>

                        <div id="clienteCitasMessage" class="mb-6"></div>

                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div class="card" style="max-width:900px;">
                                <form id="solicitarCitaForm">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div class="form-group">
                                    <label class="form-label">Mascota</label>
                                    <select name="mascota_id" class="form-input" required>
                                        <option value="">Cargando mascotas...</option>
                                    </select>
                                </div>

                                <div class="form-group">
                                    <label class="form-label">Servicio</label>
                                    <select name="servicio_id" class="form-input" required>
                                        <option value="">Cargando servicios...</option>
                                    </select>
                                </div>

                                <div class="form-group">
                                    <label class="form-label">Groomer (opcional)</label>
                                    <select name="groomer_id" class="form-input">
                                        <option value="">Asignar automáticamente</option>
                                    </select>
                                </div>

                                <div class="form-group">
                                    <label class="form-label">Fecha</label>
                                    <input type="date" name="fecha" class="form-input" required>
                                </div>

                                <div class="form-group">
                                    <label class="form-label">Franja horaria</label>
                                    <select name="franja_horaria" class="form-input" required>
                                        <option value="">Selecciona fecha y groomer</option>
                                    </select>
                                </div>

                                <div class="form-group md:col-span-2">
                                    <label class="form-label">Observaciones (opcional)</label>
                                    <textarea name="observaciones" class="form-input" rows="3" placeholder="Notas para recepción/groomer"></textarea>
                                </div>
                            </div>

                            <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:16px;">
                                <button type="button" id="resetCitaFormBtn" class="btn btn-secondary">Limpiar</button>
                                <button type="submit" class="btn btn-primary">Enviar solicitud</button>
                            </div>
                        </form>
                        </div>

                        <div id="clienteCitasSection">
                            <div id="clienteCitasStatus" class="mb-4"></div>
                            <div id="clienteCitasList"></div>
                        </div>
                    </div>

                    <div id="cancelCitaModal" class="modal" style="display:none;">
                        <div class="modal-content" style="max-width:560px;">
                            <div class="modal-header">
                                <h3 class="modal-title">Anular cita</h3>
                                <button type="button" id="closeCancelCitaModalBtn" class="modal-close">×</button>
                            </div>
                            <form id="cancelCitaForm">
                                <div id="cancelCitaMessage" style="margin-bottom:16px;"></div>
                                <input type="hidden" name="cita_id">
                                <div class="form-group">
                                    <label class="form-label">Motivo de cancelación</label>
                                    <textarea name="motivo" class="form-input" rows="4" required maxlength="500" placeholder="Indica por qué deseas cancelar esta cita"></textarea>
                                </div>
                                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:16px;">
                                    <button type="button" id="cancelCancelCitaBtn" class="btn btn-secondary">Volver</button>
                                    <button type="submit" class="btn btn-danger">Anular cita</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const form = document.getElementById('solicitarCitaForm');
        const messageEl = document.getElementById('solicitarCitaMessage');
        const citasMessageEl = document.getElementById('clienteCitasMessage');
        const refreshCitasBtn = document.getElementById('refreshClienteCitasBtn');
        const statusEl = document.getElementById('clienteCitasStatus');
        const listEl = document.getElementById('clienteCitasList');
        const refreshBtn = document.getElementById('refreshCitaFormBtn');
        const resetBtn = document.getElementById('resetCitaFormBtn');
        const cancelModal = document.getElementById('cancelCitaModal');
        const closeCancelBtn = document.getElementById('closeCancelCitaModalBtn');
        const cancelBackBtn = document.getElementById('cancelCancelCitaBtn');
        const cancelForm = document.getElementById('cancelCitaForm');
        const cancelMessageEl = document.getElementById('cancelCitaMessage');
        const handleOutsideSelectPointerDown = (event) => {
            const clickedElement = event.target;
            const selectElements = [mascotaSelect, servicioSelect, groomerSelect, franjaSelect];
            const clickedInsideSelect = selectElements.includes(clickedElement) || selectElements.some((select) => select.contains(clickedElement));

            if (!clickedInsideSelect && selectElements.includes(document.activeElement)) {
                document.activeElement.blur();
            }
        };

        if (app._solicitarCitaPointerHandler) {
            app.removeEventListener('pointerdown', app._solicitarCitaPointerHandler, true);
        }
        app._solicitarCitaPointerHandler = handleOutsideSelectPointerDown;
        app.addEventListener('pointerdown', handleOutsideSelectPointerDown, true);

        const mascotaSelect = form.mascota_id;
        const servicioSelect = form.servicio_id;
        const groomerSelect = form.groomer_id;
        const fechaInput = form.fecha;
        const franjaSelect = form.franja_horaria;

        const state = {
            disponibilidad: [],
            mascotas: [],
            servicios: [],
            groomers: []
        };

        let submitting = false;

        const showMessage = (message, type = 'danger') => {
            messageEl.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const clearMessage = () => {
            messageEl.innerHTML = '';
        };

        const showCitasMessage = (message, type = 'danger') => {
            citasMessageEl.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const clearCitasMessage = () => {
            citasMessageEl.innerHTML = '';
        };

        const showCancelMessage = (message, type = 'danger') => {
            cancelMessageEl.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const clearCancelMessage = () => {
            cancelMessageEl.innerHTML = '';
        };

        const openCancelModal = (citaId) => {
            cancelForm.cita_id.value = citaId;
            cancelForm.motivo.value = '';
            clearCancelMessage();
            cancelModal.style.display = 'flex';
        };

        const closeCancelModal = () => {
            cancelModal.style.display = 'none';
            cancelForm.reset();
            clearCancelMessage();
        };

        const renderEstado = (estado) => {
            const raw = String(estado || '');
            const lower = raw.toLowerCase();
            const isRevision = lower === 'pendiente' || lower === 'en revisión' || lower === 'en revision';

            const meta = isRevision
                ? { label: 'En revisión', bg: 'rgba(255, 214, 10, 0.16)', color: '#ffd60a' }
                : lower === 'confirmada'
                    ? { label: 'Confirmada', bg: 'rgba(6, 214, 160, 0.16)', color: '#06d6a0' }
                    : lower === 'cancelada'
                        ? { label: 'Cancelada', bg: 'rgba(239, 71, 111, 0.16)', color: '#ef476f' }
                        : { label: raw || 'Sin estado', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' };

            return `<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${meta.bg}; color:${meta.color}; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">${meta.label}</span>`;
        };

        const renderRows = (rows) => rows.map((row) => {
            const fecha = row.fecha_hora_inicio ? UI.formatDate(row.fecha_hora_inicio) : 'Sin fecha';
            const mascota = this.escapeAttr(row.mascota_nombre || '—');
            const servicio = this.escapeAttr(row.servicio_nombre || '—');
            const groomer = this.escapeAttr(row.groomer_nombre || 'Sin asignar');
            const citaId = this.escapeAttr(row.id_cita || '');
            const estadoRaw = String(row.estado || '').toLowerCase();
            const puedeAnular = estadoRaw === 'pendiente' || estadoRaw === 'confirmada';
            const accion = puedeAnular
                ? `<button type="button" class="btn btn-danger btn-cancel-cita" data-cita-id="${citaId}">Anular</button>`
                : '<span style="color:var(--text-muted); font-size:12px;">—</span>';

            return `
                <tr>
                    <td>${mascota}</td>
                    <td>${servicio}</td>
                    <td>${groomer}</td>
                    <td>${fecha}</td>
                    <td>${renderEstado(row.estado_label || row.estado)}</td>
                    <td>${accion}</td>
                </tr>
            `;
        }).join('');

        const renderEmpty = () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted);">No tienes citas registradas</p>
                </div>
            `;
            listEl.innerHTML = '';
        };

        const loadClienteCitas = async () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted);">Cargando citas...</p>
                </div>
            `;
            listEl.innerHTML = '';
            let timeoutId = null;

            try {
                const timeoutPromise = new Promise((_, reject) => {
                    timeoutId = setTimeout(() => reject(new Error('timeout')), 10000);
                });
                const result = await Promise.race([api.getClienteCitas(), timeoutPromise]);

                if (timeoutId) {
                    clearTimeout(timeoutId);
                }

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo cargar el historial');
                }

                const rows = Array.isArray(result.data) ? result.data : [];
                if (!rows.length) {
                    renderEmpty();
                    return;
                }

                statusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0;">Historial de citas</h3>
                            <p style="margin:0;color:var(--text-muted);">Registros encontrados: ${rows.length}</p>
                        </div>
                    </div>
                `;

                listEl.innerHTML = `
                    <div class="card" style="overflow-x:auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Mascota</th>
                                    <th>Servicio</th>
                                    <th>Groomer</th>
                                    <th>Fecha</th>
                                    <th>Estado</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderRows(rows)}
                            </tbody>
                        </table>
                    </div>
                `;
            } catch (error) {
                if (timeoutId) {
                    clearTimeout(timeoutId);
                }
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>${error && error.message === 'timeout' ? 'Error al cargar citas' : `Error al cargar historial: ${error.message || 'Error de conexión'}`}</span>
                    </div>
                `;
                listEl.innerHTML = '';
            }
        };

        listEl.addEventListener('click', (event) => {
            const btn = event.target.closest('.btn-cancel-cita');
            if (!btn) {
                return;
            }

            openCancelModal(btn.dataset.citaId || '');
        });

        cancelBackBtn.addEventListener('click', closeCancelModal);
        closeCancelBtn.addEventListener('click', closeCancelModal);
        cancelModal.addEventListener('click', (event) => {
            if (event.target === cancelModal) {
                closeCancelModal();
            }
        });

        cancelForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const citaId = cancelForm.cita_id.value;
            const motivo = cancelForm.motivo.value.trim();

            if (!motivo) {
                showCancelMessage('Debes indicar un motivo de cancelación', 'danger');
                return;
            }

            const submitBtn = cancelForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;

            try {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Anulando...';

                const result = await api.cancelClienteCita(citaId, motivo);

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo anular la cita');
                }

                closeCancelModal();
                showCitasMessage(result.message || 'Cita anulada correctamente', 'success');
                await loadClienteCitas();
            } catch (error) {
                showCancelMessage(`Error al anular cita: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });

        const toMinutes = (hhmmss) => {
            const value = String(hhmmss || '00:00:00').slice(0, 5);
            const parts = value.split(':');
            const h = Number(parts[0] || 0);
            const m = Number(parts[1] || 0);
            return (h * 60) + m;
        };

        const formatMinutes = (minutes) => {
            const h = Math.floor(minutes / 60).toString().padStart(2, '0');
            const m = (minutes % 60).toString().padStart(2, '0');
            return `${h}:${m}`;
        };

        const renderFranjas = async () => {
            const fecha = fechaInput.value;
            const groomerId = groomerSelect.value;

            if (!fecha) {
                franjaSelect.innerHTML = '<option value="">Selecciona una fecha</option>';
                return;
            }

            const day = new Date(`${fecha}T00:00:00`).getDay();
            const rows = state.disponibilidad.filter((item) => {
                const sameDay = Number(item.dia_semana) === Number(day);
                if (!sameDay) {
                    return false;
                }

                if (!groomerId) {
                    return true;
                }

                return String(item.groomer_id) === String(groomerId);
            });

            if (!rows.length) {
                franjaSelect.innerHTML = '<option value="">Sin franjas disponibles para la selección</option>';
                return;
            }

            // Determine service duration (minutes) to build slots step
            const servicioId = servicioSelect.value;
            const servicioObj = state.servicios.find(s => String(s.id_servicio) === String(servicioId));
            const servicioDur = servicioObj ? Number(servicioObj.duracion_base_minutos || 30) : 30;

            const slotSet = new Set();
            rows.forEach((item) => {
                const inicio = toMinutes(item.hora_inicio);
                const fin = toMinutes(item.hora_fin);
                const buffer = Number(item.buffer_minutos || 0);

                // step by service duration (respecting buffer by adding it when checking overlaps)
                for (let minute = inicio; minute + servicioDur <= fin; minute += servicioDur) {
                    slotSet.add(formatMinutes(minute));
                }
            });

            const slots = Array.from(slotSet).sort();
            if (!slots.length) {
                franjaSelect.innerHTML = '<option value="">Sin franjas disponibles para la selección</option>';
                return;
            }

            // Fetch occupied bookings for the selected date/groomer. Try reception endpoint first (may require role),
            // otherwise fallback to client's own citas.
            let occupiedBookings = [];
            try {
                const token = localStorage.getItem('token');
                const params = new URLSearchParams();
                params.set('fecha', fecha);
                if (groomerId) params.set('groomer_id', groomerId);

                const resp = await fetch(`${api.baseURL}/recepcion/citas?${params.toString()}`, {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                });

                if (resp.ok) {
                    const json = await resp.json();
                    if (json && Array.isArray(json.data)) {
                        occupiedBookings = json.data;
                    }
                } else {
                    // fallback: use client's own citas (may include some overlaps)
                    const me = await api.getClienteCitas();
                    if (me.success && Array.isArray(me.data)) {
                        occupiedBookings = me.data.filter(b => {
                            if (groomerId && String(b.groomer_id) !== String(groomerId)) return false;
                            const startsOn = b.fecha_hora_inicio && b.fecha_hora_inicio.slice(0, 10) === fecha;
                            return !!startsOn;
                        });
                    }
                }
            } catch (e) {
                // ignore and fallback to client's citas
                try {
                    const me = await api.getClienteCitas();
                    if (me.success && Array.isArray(me.data)) {
                        occupiedBookings = me.data.filter(b => {
                            if (groomerId && String(b.groomer_id) !== String(groomerId)) return false;
                            const startsOn = b.fecha_hora_inicio && b.fecha_hora_inicio.slice(0, 10) === fecha;
                            return !!startsOn;
                        });
                    }
                } catch (ee) {
                    occupiedBookings = [];
                }
            }

            // Helper to parse datetime to minutes since midnight
            const dtToMinutes = (dt) => {
                if (!dt) return null;
                const d = new Date(dt);
                return d.getHours() * 60 + d.getMinutes();
            };

            // Build array of occupied intervals [startMin, endMin]
            const occupiedIntervals = occupiedBookings.map((b) => {
                const start = dtToMinutes(b.fecha_hora_inicio);
                const end = dtToMinutes(b.fecha_hora_fin) || (start + (b.duracion_minutos ? Number(b.duracion_minutos) : servicioDur));
                return [start, end];
            }).filter(i => i[0] !== null);

            const optionHtml = [];
            let availableCount = 0;

            slots.forEach((slot) => {
                const slotMin = toMinutes(slot + ':00');
                const slotEnd = slotMin + servicioDur;

                const overlaps = occupiedIntervals.some(([s, e]) => {
                    return (slotMin < e) && (slotEnd > s);
                });

                if (overlaps) {
                    optionHtml.push(`<option value="${this.escapeAttr(slot)}" disabled>${this.escapeAttr(slot)} (ocupado)</option>`);
                } else {
                    optionHtml.push(`<option value="${this.escapeAttr(slot)}">${this.escapeAttr(slot)}</option>`);
                    availableCount++;
                }
            });

            if (availableCount === 0) {
                franjaSelect.innerHTML = '<option value="">No hay disponibilidad para esta fecha</option>';
                return;
            }

            franjaSelect.innerHTML = `
                <option value="">Seleccionar franja</option>
                ${optionHtml.join('')}
            `;
        };

        const loadOptions = async () => {
            clearMessage();

            mascotaSelect.innerHTML = '<option value="">Cargando mascotas...</option>';
            servicioSelect.innerHTML = '<option value="">Cargando servicios...</option>';
            groomerSelect.innerHTML = '<option value="">Asignar automáticamente</option>';

            try {
                const result = await api.getClienteCitaFormOptions();
                if (result.unauthorized) {
                    return;
                }
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar opciones del formulario');
                }

                const mascotas = Array.isArray(result.data?.mascotas) ? result.data.mascotas : [];
                const servicios = Array.isArray(result.data?.servicios) ? result.data.servicios : [];
                const groomers = Array.isArray(result.data?.groomers) ? result.data.groomers : [];
                state.disponibilidad = Array.isArray(result.data?.disponibilidad) ? result.data.disponibilidad : [];
                state.mascotas = mascotas;
                state.servicios = servicios;
                state.groomers = groomers;

                mascotaSelect.innerHTML = mascotas.length
                    ? `<option value="">Seleccionar mascota</option>${mascotas.map((m) => `<option value="${this.escapeAttr(m.id_mascota)}">${this.escapeAttr(m.nombre)} · ${this.escapeAttr(m.especie || '—')} · ${this.escapeAttr(m.raza || '—')}</option>`).join('')}`
                    : '<option value="">No tienes mascotas registradas</option>';

                servicioSelect.innerHTML = servicios.length
                    ? `<option value="">Seleccionar servicio</option>${servicios.map((s) => `<option value="${this.escapeAttr(s.id_servicio)}">${this.escapeAttr(s.nombre_servicio)} (${this.escapeAttr(String(s.duracion_base_minutos))} min)</option>`).join('')}`
                    : '<option value="">No hay servicios disponibles</option>';

                groomerSelect.innerHTML = `<option value="">Asignar automáticamente</option>${groomers.map((g) => `<option value="${this.escapeAttr(g.id_groomer)}">${this.escapeAttr(g.nombre_completo)}</option>`).join('')}`;

                const today = new Date().toISOString().slice(0, 10);
                fechaInput.min = today;
                if (!fechaInput.value) {
                    fechaInput.value = today;
                }

                renderFranjas();
            } catch (error) {
                if (error && error.unauthorized) {
                    return;
                }
                showMessage(`Error al cargar formulario: ${error.message || 'Error de conexión'}`, 'danger');
                state.disponibilidad = [];
                franjaSelect.innerHTML = '<option value="">No disponible</option>';
            }
        };

        refreshBtn.addEventListener('click', loadOptions);
        if (refreshCitasBtn) refreshCitasBtn.addEventListener('click', loadClienteCitas);
        resetBtn.addEventListener('click', () => {
            form.reset();
            const today = new Date().toISOString().slice(0, 10);
            fechaInput.value = today;
            renderFranjas();
            clearMessage();
        });

        fechaInput.addEventListener('change', renderFranjas);
        groomerSelect.addEventListener('change', renderFranjas);

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (submitting) {
                return;
            }

            clearMessage();

            const btn = form.querySelector('button[type="submit"]');
            const originalText = btn.textContent;

            const payload = {
                mascota_id: mascotaSelect.value,
                servicio_id: servicioSelect.value,
                groomer_id: groomerSelect.value,
                fecha: fechaInput.value,
                franja_horaria: franjaSelect.value,
                observaciones: form.observaciones.value
            };

            try {
                submitting = true;
                btn.disabled = true;
                btn.textContent = 'Enviando...';

                const result = await api.createClienteCita(payload);
                if (!result.success) {
                    showMessage(this.formatApiErrors(result.errors) || result.message || 'No se pudo enviar la solicitud', 'danger');
                    return;
                }

                showMessage(result.message || 'Solicitud enviada correctamente', 'success');
                form.reset();
                const today = new Date().toISOString().slice(0, 10);
                fechaInput.value = today;
                await loadClienteCitas();
            } catch (error) {
                showMessage(`Error al enviar solicitud: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                submitting = false;
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });

        loadOptions();
        // carga inicial de Mis Citas
        loadClienteCitas();
    }

    /**
     * Vista de historial de citas del cliente autenticado.
     */
    showHistorialClientePage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Mis Citas</h1>
                            <p class="text-gray-600 mt-2">Historial de solicitudes y servicios</p>
                        </div>
                        <button type="button" id="refreshClienteCitasBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="clienteCitasMessage" class="mb-6"></div>
                    <div id="clienteCitasStatus" class="mb-6"></div>
                    <div id="clienteCitasList"></div>

                    <div id="cancelCitaModal" class="modal" style="display:none;">
                        <div class="modal-content" style="max-width:560px;">
                            <div class="modal-header">
                                <h3 class="modal-title">Anular cita</h3>
                                <button type="button" id="closeCancelCitaModalBtn" class="modal-close">×</button>
                            </div>
                            <form id="cancelCitaForm">
                                <div id="cancelCitaMessage" style="margin-bottom:16px;"></div>
                                <input type="hidden" name="cita_id">
                                <div class="form-group">
                                    <label class="form-label">Motivo de cancelación</label>
                                    <textarea name="motivo" class="form-input" rows="4" required maxlength="500" placeholder="Indica por qué deseas cancelar esta cita"></textarea>
                                </div>
                                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:16px;">
                                    <button type="button" id="cancelCancelCitaBtn" class="btn btn-secondary">Volver</button>
                                    <button type="submit" class="btn btn-danger">Anular cita</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const messageEl = document.getElementById('clienteCitasMessage');
        const statusEl = document.getElementById('clienteCitasStatus');
        const listEl = document.getElementById('clienteCitasList');
        const refreshBtn = document.getElementById('refreshClienteCitasBtn');
        const cancelModal = document.getElementById('cancelCitaModal');
        const closeCancelBtn = document.getElementById('closeCancelCitaModalBtn');
        const cancelBackBtn = document.getElementById('cancelCancelCitaBtn');
        const cancelForm = document.getElementById('cancelCitaForm');
        const cancelMessageEl = document.getElementById('cancelCitaMessage');

        const showMessage = (message, type = 'danger') => {
            messageEl.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const clearMessage = () => {
            messageEl.innerHTML = '';
        };

        const showCancelMessage = (message, type = 'danger') => {
            cancelMessageEl.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const clearCancelMessage = () => {
            cancelMessageEl.innerHTML = '';
        };

        const openCancelModal = (citaId) => {
            cancelForm.cita_id.value = citaId;
            cancelForm.motivo.value = '';
            clearCancelMessage();
            cancelModal.style.display = 'flex';
        };

        const closeCancelModal = () => {
            cancelModal.style.display = 'none';
            cancelForm.reset();
            clearCancelMessage();
        };

        const renderEstado = (estado) => {
            const raw = String(estado || '');
            const lower = raw.toLowerCase();
            const isRevision = lower === 'pendiente' || lower === 'en revisión' || lower === 'en revision';

            const meta = isRevision
                ? { label: 'En revisión', bg: 'rgba(255, 214, 10, 0.16)', color: '#ffd60a' }
                : lower === 'confirmada'
                    ? { label: 'Confirmada', bg: 'rgba(6, 214, 160, 0.16)', color: '#06d6a0' }
                    : lower === 'cancelada'
                        ? { label: 'Cancelada', bg: 'rgba(239, 71, 111, 0.16)', color: '#ef476f' }
                        : { label: raw || 'Sin estado', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' };

            return `<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${meta.bg}; color:${meta.color}; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">${meta.label}</span>`;
        };

        const renderEmpty = () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted);">No tienes citas registradas</p>
                </div>
            `;
            listEl.innerHTML = '';
        };

        const renderRows = (rows) => rows.map((row) => {
            const fecha = row.fecha_hora_inicio ? UI.formatDate(row.fecha_hora_inicio) : 'Sin fecha';
            const mascota = this.escapeAttr(row.mascota_nombre || '—');
            const servicio = this.escapeAttr(row.servicio_nombre || '—');
            const groomer = this.escapeAttr(row.groomer_nombre || 'Sin asignar');
            const citaId = this.escapeAttr(row.id_cita || '');
            const estadoRaw = String(row.estado || '').toLowerCase();
            const puedeAnular = estadoRaw === 'pendiente' || estadoRaw === 'confirmada';
            const accion = puedeAnular
                ? `<button type="button" class="btn btn-danger btn-cancel-cita" data-cita-id="${citaId}">Anular</button>`
                : '<span style="color:var(--text-muted); font-size:12px;">—</span>';

            return `
                <tr>
                    <td>${mascota}</td>
                    <td>${servicio}</td>
                    <td>${groomer}</td>
                    <td>${fecha}</td>
                    <td>${renderEstado(row.estado_label || row.estado)}</td>
                    <td>${accion}</td>
                </tr>
            `;
        }).join('');

        const loadCitas = async () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted);">Cargando citas...</p>
                </div>
            `;
            listEl.innerHTML = '';

            try {
                const result = await api.getClienteCitas();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo cargar el historial');
                }

                const rows = Array.isArray(result.data) ? result.data : [];
                if (!rows.length) {
                    renderEmpty();
                    return;
                }

                statusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0;">Historial de citas</h3>
                            <p style="margin:0;color:var(--text-muted);">Registros encontrados: ${rows.length}</p>
                        </div>
                    </div>
                `;

                listEl.innerHTML = `
                    <div class="card" style="overflow-x:auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Mascota</th>
                                    <th>Servicio</th>
                                    <th>Groomer</th>
                                    <th>Fecha</th>
                                    <th>Estado</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderRows(rows)}
                            </tbody>
                        </table>
                    </div>
                `;
            } catch (error) {
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>Error al cargar historial: ${error.message || 'Error de conexión'}</span>
                    </div>
                `;
                listEl.innerHTML = '';
            }
        };

        listEl.addEventListener('click', (event) => {
            const btn = event.target.closest('.btn-cancel-cita');
            if (!btn) {
                return;
            }

            openCancelModal(btn.dataset.citaId || '');
        });

        cancelBackBtn.addEventListener('click', closeCancelModal);
        closeCancelBtn.addEventListener('click', closeCancelModal);
        cancelModal.addEventListener('click', (event) => {
            if (event.target === cancelModal) {
                closeCancelModal();
            }
        });

        cancelForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const citaId = cancelForm.cita_id.value;
            const motivo = cancelForm.motivo.value.trim();

            if (!motivo) {
                showCancelMessage('Debes indicar un motivo de cancelación', 'danger');
                return;
            }

            const submitBtn = cancelForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;

            try {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Anulando...';

                const result = await api.cancelClienteCita(citaId, motivo);
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo anular la cita');
                }

                closeCancelModal();
                showMessage(result.message || 'Cita anulada correctamente', 'success');
                await loadCitas();
            } catch (error) {
                showCancelMessage(`Error al anular cita: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });

        refreshBtn.addEventListener('click', loadCitas);
        loadCitas();
    }

    /**
     * Vista de notificaciones del cliente autenticado.
     */
    showNotificacionesPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900" style="color:#a78bfa;">Notificaciones</h1>
                            <p class="text-gray-600 mt-2" style="color:#e2e8f0;">Avisos y estados de tus servicios</p>
                        </div>
                        <button type="button" id="refreshNotificacionesBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="notificacionesMessage" class="mb-6"></div>
                    <div id="notificacionesStatus" class="mb-6"></div>
                    <div id="notificacionesList"></div>
                </div>
            </div>
        `;

        const messageEl = document.getElementById('notificacionesMessage');
        const statusEl = document.getElementById('notificacionesStatus');
        const listEl = document.getElementById('notificacionesList');
        const refreshBtn = document.getElementById('refreshNotificacionesBtn');

        const renderBadge = (tipoEvento) => {
            const raw = String(tipoEvento || '');
            const normalized = raw.toLowerCase();
            let label = raw || 'Notificación';
            let background = 'rgba(124, 58, 237, 0.16)';
            let color = '#c77dff';

            if (normalized === 'confirmacion') {
                label = 'Confirmación';
                background = 'rgba(6, 214, 160, 0.16)';
                color = '#06d6a0';
            } else if (normalized.startsWith('recordatorio')) {
                label = 'Recordatorio';
                background = 'rgba(255, 193, 7, 0.16)';
                color = '#fbbf24';
            } else if (normalized === 'listo_recoger') {
                label = 'Listo para recoger';
                background = 'rgba(59, 130, 246, 0.16)';
                color = '#60a5fa';
            }

            return `<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${background}; color:${color}; font-size:12px; font-weight:700; letter-spacing:0.04em; text-transform:uppercase;">${label}</span>`;
        };

        const renderEmpty = () => {
            statusEl.innerHTML = `
                <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2); text-align:center;">
                    <p style="margin:0 0 8px 0; font-size:30px;">🔔</p>
                    <p style="margin:0;color:#e2e8f0;">No tienes notificaciones</p>
                </div>
            `;
            listEl.innerHTML = '';
        };

        const renderRows = (rows) => rows.map((row) => {
            const fecha = row.fecha_programacion ? UI.formatDate(row.fecha_programacion) : 'Sin fecha';
            return `
                <tr>
                    <td>${renderBadge(row.tipo_evento)}</td>
                    <td style="white-space:normal; color:#e2e8f0;">${this.escapeAttr(row.mensaje || '')}</td>
                    <td style="color:#94a3b8;">${fecha}</td>
                    <td style="color:#e2e8f0;">${this.escapeAttr(row.estado_envio || 'Pendiente')}</td>
                </tr>
            `;
        }).join('');

        const loadNotificaciones = async () => {
            statusEl.innerHTML = `
                <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                    <p style="margin:0;color:#e2e8f0;">Cargando notificaciones...</p>
                </div>
            `;
            listEl.innerHTML = '';
            messageEl.innerHTML = '';

            try {
                const result = await api.getClienteNotificaciones();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las notificaciones');
                }

                const rows = Array.isArray(result.data) ? result.data : [];
                if (!rows.length) {
                    renderEmpty();
                    return;
                }

                statusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0; color:#a78bfa;">Notificaciones recibidas</h3>
                            <p style="margin:0;color:#e2e8f0;">Total: ${rows.length}</p>
                        </div>
                    </div>
                `;

                listEl.innerHTML = `
                    <div class="card" style="overflow-x:auto; background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Tipo</th>
                                    <th>Mensaje</th>
                                    <th>Programación</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderRows(rows)}
                            </tbody>
                        </table>
                    </div>
                `;
            } catch (error) {
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>Error al cargar notificaciones: ${error.message || 'Error de conexión'}</span>
                    </div>
                `;
                listEl.innerHTML = '';
            }
        };

        refreshBtn.addEventListener('click', loadNotificaciones);
        loadNotificaciones();
    }

    /**
     * Vista real de mascotas del cliente autenticado.
     */
    showMisMascotasPage() {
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
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900" style="color:#a78bfa;">Mis Mascotas</h1>
                            <p class="text-gray-600 mt-2" style="color:#94a3b8;">Mascotas registradas en tu cuenta</p>
                        </div>
                        <button type="button" id="openMascotaFormBtn" class="btn btn-primary">Registrar Mascota</button>
                    </div>

                    <div id="mascotaFormModal" class="modal" style="display:none;">
                        <div class="modal-content" style="max-width:720px;">
                            <div class="modal-header">
                                <h3 class="modal-title">Registrar Mascota</h3>
                                <button type="button" id="closeMascotaFormBtn" class="modal-close">×</button>
                            </div>
                            <form id="mascotaForm">
                                <div id="mascotaFormMessage" style="margin-bottom:16px;"></div>
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div class="form-group">
                                        <label class="form-label">Nombre</label>
                                        <input type="text" name="nombre" class="form-input" required maxlength="50">
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Especie</label>
                                        <select name="especie" class="form-input" required>
                                            <option value="">Seleccionar</option>
                                            <option value="Perro">Perro</option>
                                            <option value="Gato">Gato</option>
                                            <option value="Otro">Otro</option>
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Raza</label>
                                        <input type="text" name="raza" class="form-input" required maxlength="50">
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Tamaño</label>
                                        <select name="tamano" class="form-input" required>
                                            <option value="">Seleccionar</option>
                                            <option value="Pequeño">Pequeño</option>
                                            <option value="Mediano">Mediano</option>
                                            <option value="Grande">Grande</option>
                                            <option value="Gigante">Gigante</option>
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Fecha de nacimiento</label>
                                        <input type="date" name="fecha_nacimiento" class="form-input" required>
                                    </div>
                                    <div class="form-group md:col-span-2">
                                        <label class="form-label">Alergias</label>
                                        <textarea name="alergias" class="form-input" rows="2" placeholder="Ej: Evitar perfumes fuertes"></textarea>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Temperamento</label>
                                        <select name="temperamento" class="form-input" required>
                                            <option value="">Seleccionar</option>
                                            <option value="Tranquilo">Tranquilo</option>
                                            <option value="Nervioso">Nervioso</option>
                                            <option value="Agresivo">Agresivo</option>
                                            <option value="Inquieto">Inquieto</option>
                                        </select>
                                    </div>
                                    <div class="form-group md:col-span-2">
                                        <label class="form-label">Observaciones</label>
                                        <textarea name="observaciones" class="form-input" rows="3" placeholder="Comportamiento, cuidados especiales, etc."></textarea>
                                    </div>
                                </div>
                                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:16px;">
                                    <button type="button" id="cancelMascotaFormBtn" class="btn btn-secondary">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar mascota</button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <div id="misMascotasStatus" class="mb-6"></div>
                    <div id="misMascotasList"></div>
                </div>
            </div>
        `;

        const statusEl = document.getElementById('misMascotasStatus');
        const listEl = document.getElementById('misMascotasList');
        const openMascotaFormBtn = document.getElementById('openMascotaFormBtn');
        const closeMascotaFormBtn = document.getElementById('closeMascotaFormBtn');
        const cancelMascotaFormBtn = document.getElementById('cancelMascotaFormBtn');
        const mascotaFormModal = document.getElementById('mascotaFormModal');
        const mascotaForm = document.getElementById('mascotaForm');
        const mascotaFormMessage = document.getElementById('mascotaFormMessage');

        let mascotaFormSubmitting = false;
        let currentEditingMascotaId = null;

        const showFormMessage = (message, type = 'danger') => {
            mascotaFormMessage.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const clearFormMessage = () => {
            mascotaFormMessage.innerHTML = '';
        };

        const setFormMode = (mode) => {
            const titleEl = document.querySelector('#mascotaFormModal .modal-title');
            const submitBtn = mascotaForm.querySelector('button[type="submit"]');
            if (!titleEl || !submitBtn) {
                return;
            }

            if (mode === 'edit') {
                titleEl.textContent = 'Editar Mascota';
                submitBtn.textContent = 'Guardar cambios';
            } else {
                titleEl.textContent = 'Registrar Mascota';
                submitBtn.textContent = 'Guardar mascota';
            }
        };

        const openForm = () => {
            currentEditingMascotaId = null;
            setFormMode('create');
            clearFormMessage();
            mascotaForm.reset();
            mascotaFormModal.style.display = 'flex';
        };

        const normalizeDateForInput = (value) => {
            if (!value) {
                return '';
            }

            if (typeof value === 'string') {
                const trimmed = value.trim();
                if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
                    return trimmed;
                }

                if (/^\d{4}-\d{2}-\d{2}[T\s]/.test(trimmed)) {
                    return trimmed.slice(0, 10);
                }
            }

            const parsed = new Date(value);
            if (Number.isNaN(parsed.getTime())) {
                return '';
            }

            return parsed.toISOString().slice(0, 10);
        };

        const openEditForm = (mascota) => {
            currentEditingMascotaId = mascota.id_mascota;
            setFormMode('edit');
            clearFormMessage();

            const fechaNacimiento = normalizeDateForInput(
                mascota.fecha_nacimiento
                || mascota.fechaNacimiento
                || mascota.fechaNacimientoMascota
            );

            const observaciones = (
                mascota.observaciones
                || mascota.observaciones_comportamiento
                || mascota.observacionesComportamiento
                || mascota.observacion
                || ''
            );

            mascotaForm.nombre.value = mascota.nombre || '';
            mascotaForm.especie.value = mascota.especie || '';
            mascotaForm.raza.value = mascota.raza || '';
            mascotaForm.tamano.value = mascota.tamano || mascota.tamaño || '';
            mascotaForm.fecha_nacimiento.value = fechaNacimiento;
            mascotaForm.alergias.value = mascota.alergias || '';
            mascotaForm.temperamento.value = mascota.temperamento || '';
            mascotaForm.observaciones.value = observaciones;
            mascotaFormModal.style.display = 'flex';
        };

        const closeForm = () => {
            mascotaFormModal.style.display = 'none';
            clearFormMessage();
            mascotaForm.reset();
            currentEditingMascotaId = null;
            setFormMode('create');
        };

        const renderEmpty = () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p class="text-gray-200" style="margin:0;">No tienes mascotas registradas</p>
                </div>
            `;
            listEl.innerHTML = '';
        };

        const renderCards = (mascotas) => mascotas.map((mascota) => {
            const nombre = this.escapeAttr(mascota.nombre || 'Sin nombre');
            const especie = this.escapeAttr(mascota.especie || '—');
            const raza = this.escapeAttr(mascota.raza || '—');
            const tamano = this.escapeAttr(mascota.tamano || 'Sin dato');
            const temperamento = this.escapeAttr(mascota.temperamento || '—');
            const alergias = this.escapeAttr(mascota.alergias || '—');
            const mascotaId = this.escapeAttr(mascota.id_mascota || '');

            return `
                <div class="card" style="border:1px solid #5e5e5e; background:#211D37; box-shadow:0 8px 20px rgba(0,0,0,0.2); margin-bottom:16px;">
                    <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; align-items:flex-start;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:6px; color:#a78bfa;">${nombre}</h3>
                            <p style="margin:0; color:#e2e8f0;">${especie} · ${raza}</p>
                        </div>
                        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; justify-content:flex-end;">
                            <span style="display:inline-flex; padding:4px 10px; border-radius:999px; background:rgba(199,125,255,0.16); color:#c77dff; font-weight:700;">${tamano}</span>
                            <button type="button" class="btn btn-secondary btn-edit-mascota" data-id="${mascotaId}">Editar</button>
                            <button type="button" class="btn btn-secondary btn-delete-mascota" data-id="${mascotaId}" style="background:#ef476f;color:#fff;border-color:#ef476f;">Eliminar</button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        <div>
                            <p style="margin:0 0 4px; color:#c4b5fd; font-size:12px;">Temperamento</p>
                            <p style="margin:0; color:#e2e8f0;">${temperamento}</p>
                        </div>
                        <div>
                            <p style="margin:0 0 4px; color:#c4b5fd; font-size:12px;">Alergias</p>
                            <p style="margin:0; color:#e2e8f0;">${alergias}</p>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        const bindCardActions = (mascotas) => {
            document.querySelectorAll('.btn-edit-mascota').forEach((button) => {
                button.addEventListener('click', () => {
                    const mascotaId = button.getAttribute('data-id');
                    const mascota = mascotas.find((item) => String(item.id_mascota) === String(mascotaId));
                    if (!mascota) {
                        UI.alert('No se encontró la mascota seleccionada', 'error');
                        return;
                    }

                    openEditForm(mascota);
                });
            });

            document.querySelectorAll('.btn-delete-mascota').forEach((button) => {
                button.addEventListener('click', async () => {
                    const mascotaId = button.getAttribute('data-id');
                    const mascota = mascotas.find((item) => String(item.id_mascota) === String(mascotaId));
                    if (!mascota) {
                        UI.alert('No se encontró la mascota seleccionada', 'error');
                        return;
                    }

                    const ok = window.confirm(`¿Eliminar a ${mascota.nombre || 'esta mascota'}? Esta acción no se puede deshacer.`);
                    if (!ok) {
                        return;
                    }

                    const originalText = button.textContent;
                    button.disabled = true;
                    button.textContent = 'Eliminando...';

                    try {
                        const result = await api.deleteClienteMascota(mascotaId);
                        if (!result.success) {
                            UI.alert(this.formatApiErrors(result.errors) || result.message || 'No se pudo eliminar la mascota', 'error');
                            return;
                        }

                        UI.alert(result.message || 'Mascota eliminada correctamente', 'success');
                        await loadMascotas();
                    } catch (error) {
                        UI.alert(error.message || 'Error al eliminar mascota', 'error');
                    } finally {
                        button.disabled = false;
                        button.textContent = originalText;
                    }
                });
            });
        };

        const loadMascotas = async () => {
            statusEl.innerHTML = `
                <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                    <p style="margin:0;color:#94a3b8;">Cargando mascotas...</p>
                </div>
            `;
            listEl.innerHTML = '';

            try {
                const result = await api.getClienteMascotas();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las mascotas');
                }

                const mascotas = Array.isArray(result.data) ? result.data : [];
                if (!mascotas.length) {
                    renderEmpty();
                    return;
                }

                statusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; background:#211D37; border:1px solid #4c1d95; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0; color:#a78bfa;">Tus mascotas</h3>
                            <p style="margin:0;color:#94a3b8;">Registros encontrados: ${mascotas.length}</p>
                        </div>
                    </div>
                `;

                listEl.innerHTML = renderCards(mascotas);
                bindCardActions(mascotas);
            } catch (error) {
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>Error al cargar mascotas: ${error.message || 'Error de conexión'}</span>
                    </div>
                `;
                listEl.innerHTML = '';
            }
        };

        openMascotaFormBtn.addEventListener('click', openForm);
        closeMascotaFormBtn.addEventListener('click', closeForm);
        cancelMascotaFormBtn.addEventListener('click', closeForm);

        mascotaForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (mascotaFormSubmitting) {
                return;
            }

            clearFormMessage();

            const btn = mascotaForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;
            mascotaFormSubmitting = true;
            btn.disabled = true;
            btn.textContent = currentEditingMascotaId ? 'Guardando cambios...' : 'Guardando...';

            const payload = {
                nombre: mascotaForm.nombre.value,
                especie: mascotaForm.especie.value,
                raza: mascotaForm.raza.value,
                tamano: mascotaForm.tamano.value,
                fecha_nacimiento: mascotaForm.fecha_nacimiento.value,
                alergias: mascotaForm.alergias.value,
                temperamento: mascotaForm.temperamento.value,
                observaciones: mascotaForm.observaciones.value
            };

            try {
                const result = currentEditingMascotaId
                    ? await api.updateClienteMascota(currentEditingMascotaId, payload)
                    : await api.createClienteMascota(payload);

                if (!result.success) {
                    showFormMessage(this.formatApiErrors(result.errors) || result.message || 'No se pudo guardar la mascota', 'danger');
                    return;
                }

                UI.alert(result.message || (currentEditingMascotaId ? 'Mascota actualizada correctamente' : 'Mascota registrada correctamente'), 'success');
                closeForm();
                await loadMascotas();
            } catch (error) {
                showFormMessage(`Error al guardar mascota: ${error.message || 'Error de conexión'}`, 'danger');
            } finally {
                mascotaFormSubmitting = false;
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });

        loadMascotas();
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
     * GROOMER MODULE - PHASE 1: Personal Agenda
     * Vista operativa de citas del groomer autenticado
     */
    showMiAgendaPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        if (!Auth.hasRole('groomer')) {
            UI.alert('Solo los groomers pueden acceder a esta vista', 'danger');
            window.location.hash = '/dashboard';
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}

                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Mi Agenda de Hoy</h1>
                            <p class="text-gray-600 mt-2">Citas asignadas para hoy</p>
                        </div>
                        <button type="button" id="refreshAgendaBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="agendaMessage" class="mb-6"></div>
                    <div id="agendaStatus" class="mb-6"></div>
                    <div id="agendaList"></div>

                    <div id="fichaTecnicaModal" class="modal" style="display:none;">
                        <div class="modal-content" style="max-width:900px;">
                            <div class="modal-header">
                                <h3 class="modal-title">Ficha Técnica</h3>
                                <button type="button" id="closeFichaTecnicaModalBtn" class="modal-close">×</button>
                            </div>
                            <div id="fichaTecnicaContent" style="max-height:600px; overflow-y:auto; padding:20px;">
                                <div class="spinner" style="margin: 20px auto;"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const messageEl = document.getElementById('agendaMessage');
        const statusEl = document.getElementById('agendaStatus');
        const listEl = document.getElementById('agendaList');
        const refreshBtn = document.getElementById('refreshAgendaBtn');
        const fichaTecnicaModal = document.getElementById('fichaTecnicaModal');
        const closeFichaTecnicaBtn = document.getElementById('closeFichaTecnicaModalBtn');
        const fichaTecnicaContent = document.getElementById('fichaTecnicaContent');

        const clearMessage = () => {
            messageEl.innerHTML = '';
        };

        const showMessage = (message, type = 'danger') => {
            messageEl.innerHTML = `
                <div class="alert alert-${type === 'success' ? 'success' : 'danger'}">
                    <span>${type === 'success' ? '✓' : '✕'}</span>
                    <span>${message}</span>
                </div>
            `;
        };

        const renderEstado = (estado) => {
            const raw = String(estado || '');
            const lower = raw.toLowerCase();
            const meta = {
                'pendiente': { label: 'Pendiente', bg: 'rgba(255, 214, 10, 0.16)', color: '#ffd60a' },
                'confirmada': { label: 'Confirmada', bg: 'rgba(6, 214, 160, 0.16)', color: '#06d6a0' },
                'en revisión': { label: 'En revisión', bg: 'rgba(255, 214, 10, 0.16)', color: '#ffd60a' },
                'finalizado': { label: 'Finalizado', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' }
            }[lower] || { label: raw || 'Sin estado', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' };

            return `<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${meta.bg}; color:${meta.color}; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">${meta.label}</span>`;
        };

        const renderRows = (citas) => citas.map((cita) => {
            const fecha = cita.fecha_hora_inicio ? UI.formatDate(cita.fecha_hora_inicio) : 'Sin fecha';
            const mascota = this.escapeAttr(cita.mascota_nombre || '—');
            const especie = this.escapeAttr(cita.mascota_especie || '');
            const raza = this.escapeAttr(cita.mascota_raza || '');
            const servicio = this.escapeAttr(cita.servicio_nombre || '—');
            const cliente = this.escapeAttr(cita.cliente_nombre || 'Sin cliente');
            const citaId = this.escapeAttr(cita.id_cita || '');
            const tieneficha = cita.id_ficha ? 'Sí' : 'No';
            const accion = `
                <button type="button" class="btn btn-primary btn-open-service" data-cita-id="${citaId}" data-mascota="${this.escapeAttr(mascota)}" data-servicio="${servicio}" style="margin-right:6px;">Abrir servicio</button>
                <button type="button" class="btn btn-outline btn-open-ficha" data-cita-id="${citaId}" data-mascota="${this.escapeAttr(mascota)}" data-servicio="${servicio}">Ficha</button>
            `;

            return `
                <tr>
                    <td>
                        <strong>${mascota}</strong><br>
                        <span style="color: var(--text-muted); font-size: 12px;">${especie} · ${raza}</span>
                    </td>
                    <td>${servicio}</td>
                    <td>${cliente}</td>
                    <td>${fecha}</td>
                    <td>${renderEstado(cita.estado)}</td>
                    <td>${tieneficha}</td>
                    <td>${accion}</td>
                </tr>
            `;
        }).join('');

        const renderEmpty = () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted); padding:20px; text-align:center;">
                        No tienes servicios asignados
                    </p>
                </div>
            `;
            listEl.innerHTML = '';
        };

        const openFichaTecnica = async (citaId, datosCita = {}) => {
            fichaTecnicaContent.innerHTML = '<div class="spinner" style="margin: 20px auto;"></div>';
            fichaTecnicaModal.style.display = 'flex';

            try {
                const fichaRes = await api.getGroomerFichaTecnica(citaId);

                if (this.isUnauthorizedResult(fichaRes)) {
                    return;
                }

                // Fallback seguro para citas reprogramadas sin ficha asociada al nuevo cita_id.
                const ficha = fichaRes?.data || {};
                const mascotaNombre = ficha?.mascota_nombre || datosCita?.mascota || 'Sin nombre';
                const servicioNombre = ficha?.servicio_nombre || datosCita?.servicio || '';

                const sinFicha = !fichaRes?.success || !fichaRes?.data || Object.keys(ficha).length === 0;
                if (sinFicha) {
                    fichaTecnicaContent.innerHTML = this.renderFichaTecnicaForm(citaId, {}, mascotaNombre, servicioNombre);
                    return;
                }

                fichaTecnicaContent.innerHTML = this.renderFichaTecnicaForm(citaId, ficha, mascotaNombre, servicioNombre);

                // Bind form submit
                const form = document.getElementById('fichaTecnicaForm');
                if (form) {
                    form.addEventListener('submit', async (e) => {
                        e.preventDefault();
                        await this.saveFichaTecnica(citaId, form);
                    });
                }
            } catch (error) {
                const mascotaNombre = datosCita?.mascota || 'Sin nombre';
                const servicioNombre = datosCita?.servicio || '';
                fichaTecnicaContent.innerHTML = this.renderFichaTecnicaForm(citaId, {}, mascotaNombre, servicioNombre);
                showMessage(`No se pudo obtener la ficha existente. Se abrió un formulario vacío: ${error.message || 'Error de conexión'}`, 'danger');
            }
        };

        const loadCitas = async () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted); padding:20px;">Cargando citas...</p>
                </div>
            `;
            listEl.innerHTML = '';
            clearMessage();

            try {
                const result = await api.getGroomerCitas();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las citas');
                }

                const citas = Array.isArray(result.data) ? result.data : [];

                if (!citas.length) {
                    renderEmpty();
                    return;
                }

                statusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0;"></h3>
                            <p style="margin:0;color:var(--text-muted);">Total: ${citas.length} cita(s)</p>
                        </div>
                    </div>
                `;

                listEl.innerHTML = `
                    <div class="card" style="overflow-x:auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Mascota</th>
                                    <th>Servicio</th>
                                    <th>Cliente</th>
                                    <th>Fecha y Hora</th>
                                    <th>Estado</th>
                                    <th>Ficha</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderRows(citas)}
                            </tbody>
                        </table>
                    </div>
                `;

                // Bind ficha buttons
                listEl.querySelectorAll('.btn-open-ficha').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        openFichaTecnica(btn.dataset.citaId, {
                            mascota: btn.dataset.mascota || '',
                            servicio: btn.dataset.servicio || ''
                        });
                    });
                });

                // Bind abrir servicio buttons
                listEl.querySelectorAll('.btn-open-service').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        // Navegar a la vista de servicio concreta
                        window.location.hash = `/groomer/servicio/${btn.dataset.citaId}`;
                    });
                });
            } catch (error) {
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>Error al cargar citas: ${error.message || 'Error de conexión'}</span>
                    </div>
                `;
                listEl.innerHTML = '';
            }
        };

        refreshBtn.addEventListener('click', loadCitas);
        closeFichaTecnicaBtn.addEventListener('click', () => {
            fichaTecnicaModal.style.display = 'none';
        });

        fichaTecnicaModal.addEventListener('click', (e) => {
            if (e.target === fichaTecnicaModal) {
                fichaTecnicaModal.style.display = 'none';
            }
        });

        loadCitas();
    }

    /**
     * Renderiza el formulario de ficha técnica
     * Lee los campos reales de la BD: estado_ingreso, comentarios_post_servicio, notas_internas
     */
    renderFichaTecnicaForm(citaId, ficha, mascotaNombre, servicioNombre = '') {
        // Leer campos reales de la BD
        const estado_inicial = ficha?.estado_ingreso || '';
        const estado_final = ficha?.estado_final || '';
        const observaciones = ficha?.comentarios_post_servicio || '';
        const notas_internas = ficha?.notas_internas || '';
        const citaIdEscaped = this.escapeAttr(citaId);
        const mascotaNombreEscaped = this.escapeAttr(mascotaNombre);
        const servicioNombreEscaped = this.escapeAttr(servicioNombre);

        return `
            <style>
                #fichaTecnicaForm .ficha-label {
                    color: #c4b5fd;
                }

                #fichaTecnicaForm .ficha-input {
                    background: #2d2b55;
                    color: #e2e8f0;
                    border: 1px solid #4c1d95;
                }

                #fichaTecnicaForm .ficha-input::placeholder {
                    color: #94a3b8;
                    opacity: 1;
                }

                #fichaTecnicaForm .ficha-help {
                    color: #94a3b8;
                    font-size: 12px;
                }
            </style>
            <div style="padding-bottom:16px; border-bottom:1px solid #e5e7eb; margin-bottom:20px;">
                <h4 style="margin:0 0 8px 0; color:#a78bfa; font-weight:700;">Mascota:</h4>
                <p style="margin:0; color:#a78bfa; font-weight:700;">${mascotaNombreEscaped}</p>
                ${servicioNombreEscaped ? `<p style="margin:6px 0 0 0; color:#94a3b8; font-size:13px;">Servicio: ${servicioNombreEscaped}</p>` : ''}
            </div>

            <form id="fichaTecnicaForm">
                <input type="hidden" name="cita_id" value="${citaIdEscaped}">

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="form-group">
                        <label class="form-label ficha-label">Estado de Ingreso</label>
                        <textarea name="estado_inicial" class="form-input ficha-input" rows="4" placeholder="Nudos, heridas, pulgas, suciedad, comportamiento..." maxlength="1000">${this.escapeAttr(estado_inicial)}</textarea>
                        <small class="ficha-help">Describe el estado del perro al inicio del servicio</small>
                    </div>

                    <div class="form-group">
                        <label class="form-label ficha-label">Observaciones</label>
                        <textarea name="observaciones" class="form-input ficha-input" rows="4" placeholder="Notas y comentarios..." maxlength="1000">${this.escapeAttr(observaciones)}</textarea>
                        <small class="ficha-help">Observaciones durante el proceso</small>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4" style="margin-top:16px;">
                    <div class="form-group">
                        <label class="form-label ficha-label">Estado Final</label>
                        <textarea name="estado_final" class="form-input ficha-input" rows="3" placeholder="Resultado final del grooming..." maxlength="1000">${this.escapeAttr(estado_final)}</textarea>
                    </div>

                    <div class="form-group">
                        <label class="form-label ficha-label">Notas Internas</label>
                        <textarea name="notas_internas" class="form-input ficha-input" rows="3" placeholder="Notas internas del groomer..." maxlength="1000">${this.escapeAttr(notas_internas)}</textarea>
                    </div>
                </div>

                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:20px;">
                    <button type="button" id="closeFichaTecnicaFormBtn" class="btn btn-secondary">Cerrar</button>
                    <button type="submit" class="btn btn-primary">Guardar Ficha</button>
                </div>
            </form>
        `;
    }

    /**
     * Guarda la ficha técnica
     */
    async saveFichaTecnica(citaId, form, loadChecklistTab = null) {
        const btn = form.querySelector('button[type="submit"]');
        const originalText = btn.textContent;

        try {
            btn.disabled = true;
            btn.textContent = 'Guardando...';

            const estado_inicial = form.estado_inicial.value.trim();
            const observaciones = form.observaciones.value.trim();
            const estado_final = form.estado_final.value.trim();
            const notas_internas = form.notas_internas.value.trim();

            const payload = {
                estado_inicial: estado_inicial || null,
                observaciones: observaciones || null,
                estado_final: estado_final || null,
                notas_internas: notas_internas || null
            };

            const result = await api.saveGroomerFichaTecnica(citaId, payload);

            if (!result.success) {
                UI.alert(this.formatApiErrors(result.errors) || result.message || 'No se pudo guardar la ficha', 'danger');
                return;
            }

            UI.alert('Ficha técnica guardada correctamente', 'success');

            if (typeof loadChecklistTab === 'function') {
                const fichaActualizada = await api.getGroomerFichaTecnica(citaId);
                if (fichaActualizada?.success && fichaActualizada?.data) {
                    const checklistEl = document.getElementById('tab-checklist');
                    if (checklistEl) {
                        await loadChecklistTab(fichaActualizada.data);
                    }
                }
            }

            const fichaTecnicaModal = document.getElementById('fichaTecnicaModal');
            if (fichaTecnicaModal) {
                fichaTecnicaModal.style.display = 'none';
            }
        } catch (error) {
            UI.alert(`Error al guardar ficha: ${error.message || 'Error de conexión'}`, 'danger');
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }

    /**
     * Muestra Fichas Activas del Groomer
     */
    showFichasActivasPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        if (!Auth.hasRole('groomer')) {
            UI.alert('Solo los groomers pueden acceder a esta vista', 'danger');
            window.location.hash = '/dashboard';
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}

                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900">Fichas Activas</h1>
                            <p class="text-gray-600 mt-2">Fichas técnicas en progreso</p>
                        </div>
                        <button type="button" id="refreshFichasBtn" class="btn btn-secondary">Actualizar</button>
                    </div>

                    <div id="fichasMessage" class="mb-6"></div>
                    <div id="fichasStatus" class="mb-6"></div>
                    <div id="fichasList"></div>
                </div>
            </div>
        `;

        const messageEl = document.getElementById('fichasMessage');
        const statusEl = document.getElementById('fichasStatus');
        const listEl = document.getElementById('fichasList');
        const refreshBtn = document.getElementById('refreshFichasBtn');

        const clearMessage = () => {
            messageEl.innerHTML = '';
        };

        const renderEstado = (estado) => {
            const raw = String(estado || '');
            const lower = raw.toLowerCase();
            const meta = {
                'pendiente': { label: 'Pendiente', bg: 'rgba(255, 214, 10, 0.16)', color: '#ffd60a' },
                'confirmada': { label: 'Confirmada', bg: 'rgba(6, 214, 160, 0.16)', color: '#06d6a0' },
                'en progreso': { label: 'En Progreso', bg: 'rgba(0, 191, 255, 0.16)', color: '#00bfff' },
                'completada': { label: 'Completada', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' }
            }[lower] || { label: raw || 'Sin estado', bg: 'rgba(157, 78, 221, 0.16)', color: '#c77dff' };

            return `<span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${meta.bg}; color:${meta.color}; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">${meta.label}</span>`;
        };

        const renderRows = (fichas) => fichas.map((ficha) => {
            const fecha = ficha.fecha_hora_inicio ? UI.formatDate(ficha.fecha_hora_inicio) : 'Sin fecha';
            const mascota = this.escapeAttr(ficha.mascota_nombre || '—');
            const especie = this.escapeAttr(ficha.especie || '');
            const raza = this.escapeAttr(ficha.raza || '');
            const servicio = this.escapeAttr(ficha.nombre_servicio || '—');
            const cliente = this.escapeAttr(ficha.cliente_nombre || 'Sin cliente');
            const fichaId = this.escapeAttr(ficha.id_ficha || '');
                const botones = `
                <button type="button" class="btn btn-primary btn-open-checklist" data-ficha-id="${fichaId}" data-cita-id="${this.escapeAttr(ficha.id_cita || '')}" data-mascota="${this.escapeAttr(mascota)}" style="margin-right:4px;">Abrir</button>
            `;

            return `
                <tr>
                    <td>
                        <strong>${mascota}</strong><br>
                        <span style="color: var(--text-muted); font-size: 12px;">${especie} · ${raza}</span>
                    </td>
                    <td>${servicio}</td>
                    <td>${cliente}</td>
                    <td>${fecha}</td>
                    <td>${renderEstado(ficha.cita_estado)}</td>
                    <td>${botones}</td>
                </tr>
            `;
        }).join('');

        const renderEmpty = () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted); padding:20px; text-align:center;">
                        📋 No tienes fichas activas
                    </p>
                </div>
            `;
            listEl.innerHTML = '';
        };

        const loadFichas = async () => {
            statusEl.innerHTML = `
                <div class="card">
                    <p style="margin:0;color:var(--text-muted); padding:20px;">Cargando fichas...</p>
                </div>
            `;
            listEl.innerHTML = '';
            clearMessage();

            try {
                const result = await api.getGroomerFichasActivas();

                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las fichas');
                }

                const fichas = Array.isArray(result.data) ? result.data : [];

                if (!fichas.length) {
                    renderEmpty();
                    return;
                }

                statusEl.innerHTML = `
                    <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <div>
                            <h3 class="card-header" style="margin-bottom:0;">Fichas registradas</h3>
                            <p style="margin:0;color:var(--text-muted);">Total: ${fichas.length} ficha(s)</p>
                        </div>
                    </div>
                `;

                listEl.innerHTML = `
                    <div class="card" style="overflow-x:auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Mascota</th>
                                    <th>Servicio</th>
                                    <th>Cliente</th>
                                    <th>Fecha</th>
                                    <th>Estado Cita</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${renderRows(fichas)}
                            </tbody>
                        </table>
                    </div>
                `;

                // Bind buttons
                listEl.querySelectorAll('.btn-open-checklist').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        window.location.hash = `/checklist?ficha=${btn.dataset.fichaId}`;
                    });
                });

                // El botón de editar fue eliminado: la edición se hace desde 'Abrir ficha'
            } catch (error) {
                statusEl.innerHTML = `
                    <div class="alert alert-danger">
                        <span>✕</span>
                        <span>Error al cargar fichas: ${error.message || 'Error de conexión'}</span>
                    </div>
                `;
                listEl.innerHTML = '';
            }
        };

        refreshBtn.addEventListener('click', loadFichas);
        loadFichas();
    }

    /**
     * Galería de fotos del groomer
     */
    showGaleriaFotosPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        if (!Auth.hasRole('groomer')) {
            UI.alert('Solo los groomers pueden acceder a esta vista', 'danger');
            window.location.hash = '/dashboard';
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900" style="color:#a78bfa;">Galería de Fotos</h1>
                            <p class="text-gray-600 mt-2" style="color:#94a3b8;">Registro visual de trabajos</p>
                        </div>
                        <button type="button" id="refreshFotosBtn" class="btn btn-secondary">Actualizar</button>
                    </div>
                    <div id="fotosMessage" class="mb-6"></div>
                    <div id="fotosContent"></div>
                </div>
            </div>
        `;

        const messageEl = document.getElementById('fotosMessage');
        const contentEl = document.getElementById('fotosContent');
        const refreshBtn = document.getElementById('refreshFotosBtn');

        const renderEmpty = () => {
            contentEl.innerHTML = `
                <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                    <p style="margin:0; padding:20px; text-align:center; color:#94a3b8;">No hay fotos registradas</p>
                </div>
            `;
        };

        const loadFotos = async () => {
            contentEl.innerHTML = '<div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);"><p style="padding:20px; color:#94a3b8;">Cargando fotos...</p></div>';
            messageEl.innerHTML = '';

            try {
                const result = await api.getGroomerFotos();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las fotos');
                }

                const fotos = Array.isArray(result.data) ? result.data : [];
                if (!fotos.length) {
                    renderEmpty();
                    return;
                }

                const grouped = {};
                fotos.forEach((foto) => {
                    const key = String(foto.cita_id || foto.ficha_id || `${foto.mascota_nombre || ''}-${foto.nombre_servicio || ''}-${(foto.fecha_subida || '').slice(0, 10)}`);
                    if (!grouped[key]) {
                        grouped[key] = {
                            mascota_nombre: foto.mascota_nombre || 'Mascota',
                            nombre_servicio: foto.nombre_servicio || 'Servicio',
                            fecha_subida: foto.fecha_subida || null,
                            antes: null,
                            despues: null
                        };
                    }

                    const tipo = String(foto.tipo_foto || '').toLowerCase();
                    if (tipo === 'antes' && !grouped[key].antes) {
                        grouped[key].antes = foto;
                    }
                    if (tipo === 'despues' && !grouped[key].despues) {
                        grouped[key].despues = foto;
                    }
                });

                const pairs = Object.values(grouped);

                contentEl.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${pairs.map((item) => `
                            <article class="card" style="overflow:hidden; background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                                <div style="padding:14px 16px; border-bottom:1px solid #5e5e5e;">
                                    <div style="font-weight:700; color:#e2e8f0; margin-bottom:4px;">${this.escapeAttr(item.mascota_nombre)}</div>
                                    <div style="font-size:13px; color:#94a3b8; margin-bottom:4px;">${this.escapeAttr(item.nombre_servicio)}</div>
                                    <small style="color:#94a3b8;">${item.fecha_subida ? UI.formatDate(item.fecha_subida) : ''}</small>
                                </div>
                                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding:12px;">
                                    <div>
                                        <div style="font-size:12px; font-weight:700; color:#c4b5fd; margin-bottom:6px;">Antes</div>
                                        ${item.antes
                                            ? `<img src="/pet-spa${this.escapeAttr(item.antes.url_foto || '')}" alt="Antes" style="width:100%; height:200px; object-fit:cover; border-radius:10px; border:1px solid #5e5e5e; background:#2d2b55;" />`
                                            : '<div style="height:200px; display:flex; align-items:center; justify-content:center; color:#94a3b8; border:1px dashed #5e5e5e; border-radius:10px; background:#2d2b55;">Sin foto</div>'
                                        }
                                    </div>
                                    <div>
                                        <div style="font-size:12px; font-weight:700; color:#c4b5fd; margin-bottom:6px;">Después</div>
                                        ${item.despues
                                            ? `<img src="/pet-spa${this.escapeAttr(item.despues.url_foto || '')}" alt="Después" style="width:100%; height:200px; object-fit:cover; border-radius:10px; border:1px solid #5e5e5e; background:#2d2b55;" />`
                                            : '<div style="height:200px; display:flex; align-items:center; justify-content:center; color:#94a3b8; border:1px dashed #5e5e5e; border-radius:10px; background:#2d2b55;">Sin foto</div>'
                                        }
                                    </div>
                                </div>
                            </article>
                        `).join('')}
                    </div>
                `;
            } catch (error) {
                contentEl.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        refreshBtn.addEventListener('click', loadFotos);
        loadFotos();
    }

    /**
     * Insumos asociados del groomer
     */
    showInsumosAsignadosPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        if (!Auth.hasRole('groomer')) {
            UI.alert('Solo los groomers pueden acceder a esta vista', 'danger');
            window.location.hash = '/dashboard';
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}
                <div class="max-w-7xl mx-auto px-4 py-8">
                    <div class="flex items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 class="text-4xl font-bold text-gray-900" style="color:#a78bfa;">Insumos Asignados</h1>
                            <p class="text-gray-600 mt-2" style="color:#94a3b8;">Materiales usados en servicios</p>
                        </div>
                        <button type="button" id="refreshInsumosBtn" class="btn btn-secondary">Actualizar</button>
                    </div>
                    <div id="insumosMessage" class="mb-6"></div>
                    <div id="insumosContent"></div>
                </div>
            </div>
        `;

        const messageEl = document.getElementById('insumosMessage');
        const contentEl = document.getElementById('insumosContent');
        const refreshBtn = document.getElementById('refreshInsumosBtn');

        const renderEmpty = () => {
            contentEl.innerHTML = `
                <div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                    <p style="margin:0; padding:20px; text-align:center; color:#94a3b8;">No hay insumos asociados</p>
                </div>
            `;
        };

        const loadInsumos = async () => {
            contentEl.innerHTML = '<div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);"><p style="padding:20px; color:#94a3b8;">Cargando insumos...</p></div>';
            messageEl.innerHTML = '';

            try {
                const result = await api.getGroomerInsumos();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }

                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar los insumos');
                }

                const insumos = Array.isArray(result.data) ? result.data : [];
                if (!insumos.length) {
                    contentEl.innerHTML = `<div class="card" style="background:#211D37; border:1px solid #5e5e5e; box-shadow:0 8px 20px rgba(0,0,0,0.2);"><p style="margin:0; padding:20px; text-align:center; color:#94a3b8;">No hay insumos registrados</p></div>`;
                    return;
                }

                // Agrupar por fecha (YYYY-MM-DD) y dentro de cada fecha agrupar por cita
                const groupedByDate = {};
                insumos.forEach((insumo) => {
                    const fechaRaw = insumo.fecha_registro || insumo.fecha_hora_inicio || '';
                    const fechaKey = fechaRaw.split(' ')[0] || 'Sin fecha';
                    if (!groupedByDate[fechaKey]) groupedByDate[fechaKey] = {};
                    const citaId = insumo.cita_id || 'no_cita_' + (insumo.id_insumo_cita || Math.random());
                    if (!groupedByDate[fechaKey][citaId]) {
                        groupedByDate[fechaKey][citaId] = {
                            cita_id: citaId,
                            fecha: insumo.fecha_hora_inicio || insumo.fecha_registro || null,
                            mascota: insumo.mascota_nombre || '—',
                            servicio: insumo.nombre_servicio || '—',
                            insumos: []
                        };
                    }
                    groupedByDate[fechaKey][citaId].insumos.push(insumo);
                });

                // Construir HTML: encabezados por fecha, tarjetas por cita
                let html = '';
                const fechas = Object.keys(groupedByDate).sort((a,b) => b.localeCompare(a));
                fechas.forEach((fechaKey) => {
                    html += `<h3 style="margin-top:18px; margin-bottom:8px; color:#a78bfa;">${UI.formatDate(fechaKey + ' 00:00:00')}</h3>`;
                    const citasMap = groupedByDate[fechaKey];
                    Object.values(citasMap).forEach((cita) => {
                        const fechaDisplay = cita.fecha ? UI.formatDate(cita.fecha) : '—';
                        html += `
                            <div class="card" style="margin-bottom:16px; background:##211D37; border:1px solid #515053; box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <div>
                                        <strong style="color:#e2e8f0;">${this.escapeAttr(cita.mascota)}</strong>
                                        <div style="color:#94a3b8; font-size:14px;">${this.escapeAttr(cita.servicio)} · ${fechaDisplay}</div>
                                    </div>
                                </div>
                                <div style="margin-top:8px;">
                                    <ul style="margin:0; padding-left:18px;">
                                        ${cita.insumos.map((it) => {
                                            const unidad = this.escapeAttr(it.unidad_medida || 'uso');
                                            const cantidad = this.escapeAttr(String(it.cantidad_usada || 0));
                                            const detalle = `${cantidad} ${unidad}`;
                                            const observacion = it.observacion ? ` · ${this.escapeAttr(it.observacion)}` : '';
                                            return `<li style="color:#e2e8f0;">${this.escapeAttr(it.producto_nombre || '—')} — ${detalle}${observacion}</li>`;
                                        }).join('')}
                                    </ul>
                                </div>
                            </div>
                        `;
                    });
                });

                contentEl.innerHTML = html;
            } catch (error) {
                contentEl.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        refreshBtn.addEventListener('click', loadInsumos);
        loadInsumos();
    }

    /**
     * Vista de trabajo para un servicio/cita específico
     * Ruta: /groomer/servicio/:citaId  (también admite ?cita=...)
     */
    showServicioPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }

        const user = api.getUser();
        const app = document.getElementById('app');

        if (!Auth.hasRole('groomer')) {
            UI.alert('Solo los groomers pueden acceder a esta vista', 'danger');
            window.location.hash = '/dashboard';
            return;
        }

        // Soportar /groomer/servicio/:id o /groomer/servicio?cita=ID
        const hash = window.location.hash.slice(1) || '';
        let citaId = null;
        if (hash.startsWith('/groomer/servicio/')) {
            citaId = hash.replace('/groomer/servicio/', '').split('?')[0] || null;
        }
        if (!citaId) {
            const params = new URLSearchParams(hash.split('?')[1] || '');
            citaId = params.get('cita') || params.get('id');
        }

        if (!citaId) {
            // No hay contexto, redirigir a agenda
            UI.alert('Selecciona una cita desde Mi agenda de hoy', 'info');
            window.location.hash = '/mi-agenda-hoy';
            return;
        }

        app.innerHTML = `
            <div class="min-h-screen bg-gray-50">
                ${this.renderNavbar(user)}

                <div class="max-w-6xl mx-auto px-4 py-8">
                    <div class="flex items-center justify-between mb-6">
                        <div>
                            <h1 class="text-2xl font-bold text-gray-900">Trabajo de Servicio</h1>
                            <p class="text-gray-600">Cita: ${this.escapeAttr(citaId)}</p>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <button id="backToAgendaBtn" class="btn btn-outline">Volver</button>
                        </div>
                    </div>

                    <div class="tabs" style="display:flex; gap:8px; margin-bottom:16px;">
                        <button class="tab-btn btn btn-ghost" data-tab="ficha">Ficha Técnica</button>
                        <button class="tab-btn btn btn-ghost" data-tab="checklist">Checklist</button>
                        <button class="tab-btn btn btn-ghost" data-tab="fotos">Fotos</button>
                        <button class="tab-btn btn btn-ghost" data-tab="insumos">Insumos</button>
                        <button id="closeServiceBtn" class="tab-btn btn btn-danger" data-tab="cerrar">Cerrar servicio</button>
                    </div>

                    <div id="servicioMessage" class="mb-4"></div>
                    <div id="servicioContent"></div>
                </div>
            </div>
        `;

        const contentEl = document.getElementById('servicioContent');
        const messageEl = document.getElementById('servicioMessage');
        const backBtn = document.getElementById('backToAgendaBtn');
        let fichaActual = null;
        let checklistItemsCache = [];

        backBtn.addEventListener('click', () => { window.location.hash = '/mi-agenda-hoy'; });

        const setMessage = (msg, type = 'info') => {
            messageEl.innerHTML = `<div class="alert alert-${type === 'info' ? 'info' : type === 'danger' ? 'danger' : 'success'}">${msg}</div>`;
        };

        const updateCloseButtonState = () => {
            const closeBtn = document.getElementById('closeServiceBtn');
            if (!closeBtn) {
                return;
            }

            const hasPendingRequired = checklistItemsCache.some((item) => {
                const obligatorio = Number(item.obligatorio || 0) === 1;
                const completado = Number(item.completado || 0) === 1;
                return obligatorio && !completado;
            });

            closeBtn.disabled = hasPendingRequired;
            closeBtn.title = hasPendingRequired ? 'Hay tareas obligatorias pendientes' : '';
            closeBtn.textContent = hasPendingRequired ? 'Cerrar servicio (bloqueado)' : 'Cerrar servicio';
        };

        // Cargar ficha asociada a la cita
        const loadFichaYChecklist = async () => {
            contentEl.innerHTML = '<div class="card"><p style="padding:20px; color:var(--text-muted);">Cargando datos del servicio...</p></div>';

            try {
                const fichaRes = await api.getGroomerFichaTecnica(citaId);
                if (!fichaRes.success) {
                    // Si no hay ficha, mostrar opción para crear desde aquí
                    contentEl.innerHTML = `
                        <div class="card">
                            <p style="padding:20px; color:var(--text-muted);">No hay ficha técnica para esta cita.</p>
                            <div style="display:flex; gap:8px; justify-content:flex-end; padding:0 20px 20px 20px;">
                                <button id="createFichaBtn" class="btn btn-primary">Crear ficha técnica</button>
                            </div>
                        </div>
                    `;

                    document.querySelectorAll('.tab-btn').forEach((btn) => {
                        if (btn.dataset.tab !== 'ficha') {
                            btn.disabled = true;
                        }
                    });

                    document.getElementById('createFichaBtn').addEventListener('click', () => {
                        // Abrir modal de ficha reusando renderFichaTecnicaForm
                        const modal = document.createElement('div');
                        modal.className = 'modal';
                        modal.style.display = 'flex';
                        modal.innerHTML = `
                            <div class="modal-content" style="max-width:900px;">
                                <div class="modal-header">
                                    <h3 class="modal-title">Crear Ficha Técnica</h3>
                                    <button type="button" id="closeNewFicha" class="modal-close">×</button>
                                </div>
                                <div id="newFichaContent" style="padding:20px;"></div>
                            </div>
                        `;
                        document.body.appendChild(modal);
                        document.getElementById('newFichaContent').innerHTML = this.renderFichaTecnicaForm(citaId, {}, '');
                        document.getElementById('closeNewFicha').addEventListener('click', () => { modal.remove(); });
                        const form = document.getElementById('fichaTecnicaForm');
                        form.addEventListener('submit', async (e) => {
                            e.preventDefault();
                            await this.saveFichaTecnica(citaId, form, loadChecklistTab);
                            modal.remove();
                        });
                    });

                    return { ficha: null };
                }

                const ficha = fichaRes.data;
                fichaActual = ficha;

                // Mostrar ficha en la pestaña por defecto
                contentEl.innerHTML = `
                    <div id="tab-ficha" class="tab-panel"></div>
                    <div id="tab-checklist" class="tab-panel" style="display:none;"></div>
                    <div id="tab-fotos" class="tab-panel" style="display:none;"></div>
                    <div id="tab-insumos" class="tab-panel" style="display:none;"></div>
                `;

                document.getElementById('tab-ficha').innerHTML = this.renderFichaTecnicaForm(
                    citaId,
                    ficha || {},
                    ficha?.mascota_nombre || 'Sin nombre',
                    ficha?.servicio_nombre || ''
                );

                // Bind ficha form inside the full page
                const fichaForm = document.getElementById('fichaTecnicaForm');
                if (fichaForm) {
                    fichaForm.addEventListener('submit', async (e) => {
                        e.preventDefault();
                        await this.saveFichaTecnica(citaId, fichaForm, loadChecklistTab);
                    });
                }

                // Preparar checklist inicial para que el estado de cierre quede correcto
                await loadChecklistTab(ficha);

                return { ficha };
            } catch (error) {
                contentEl.innerHTML = `<div class="alert alert-danger">Error: ${error.message || 'Error de conexión'}</div>`;
                return { ficha: null };
            }
        };

        const loadChecklistTab = async (ficha) => {
            const checklistEl = document.getElementById('tab-checklist');
            checklistEl.innerHTML = '<div class="card"><p style="padding:20px; color:var(--text-muted);">Cargando checklist...</p></div>';

            if (!ficha || !ficha.id_ficha) {
                checklistEl.innerHTML = `<div class="card"><p style="padding:20px; color:var(--text-muted);">La ficha técnica no existe. Crea la ficha para ver el checklist.</p></div>`;
                return;
            }

            try {
                const res = await api.getChecklistItems(ficha.id_ficha);
                if (!res.success) {
                    checklistEl.innerHTML = `<div class="alert alert-danger">${res.message || 'Error al cargar checklist'}</div>`;
                    checklistItemsCache = [];
                    return;
                }

                const items = Array.isArray(res.data) ? res.data : [];
                checklistItemsCache = items;

                if (!items.length) {
                    checklistEl.innerHTML = `<div class="card"><p style="padding:20px; color:var(--text-muted);">No hay tareas para este servicio</p></div>`;
                    return;
                }

                checklistEl.innerHTML = items.map(item => {
                    const tareaId = this.escapeAttr(item.id_tarea || '');
                    const observacion = this.escapeAttr(item.observacion || '');
                    const requiereObservacion = Number(item.requiere_observacion || 0) === 1;
                    return `
                    <div class="card" style="margin-bottom:8px; padding:12px; display:flex; gap:12px; align-items:flex-start;">
                        <input type="checkbox" class="svc-check" data-tarea-id="${tareaId}" ${item.completado ? 'checked' : ''} />
                        <div style="flex:1;">
                            <div style="font-weight:600;">${this.escapeAttr(item.tarea || '')}</div>
                            ${requiereObservacion ? `
                                <textarea data-obs-id="${tareaId}" rows="2" style="width:100%; margin-top:8px;" placeholder="Observación...">${observacion}</textarea>
                                <div style="display:flex; justify-content:flex-end; margin-top:8px;">
                                    <button type="button" class="btn btn-secondary btn-save-obs" data-save-obs-id="${tareaId}">Guardar observación</button>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `;}).join('');

                const updateChecklistItem = async (tareaId, completado, observacion) => {
                    const update = await api.updateChecklistItem(tareaId, { completado, observacion });
                    if (!update.success) {
                        throw new Error(this.formatApiErrors(update.errors) || update.message || 'No se pudo actualizar la tarea');
                    }
                    const itemIndex = checklistItemsCache.findIndex((item) => String(item.id_tarea) === String(tareaId));
                    if (itemIndex >= 0) {
                        checklistItemsCache[itemIndex].completado = completado;
                        checklistItemsCache[itemIndex].observacion = observacion;
                    }
                    updateCloseButtonState();
                };

                checklistEl.querySelectorAll('.svc-check').forEach(cb => {
                    cb.addEventListener('change', async (e) => {
                        const tareaId = cb.dataset.tareaId;
                        const completado = cb.checked ? 1 : 0;
                        const obsEl = checklistEl.querySelector(`[data-obs-id="${tareaId}"]`);
                        const observacion = obsEl ? obsEl.value : '';

                        try {
                            await updateChecklistItem(tareaId, completado, observacion);
                        } catch (error) {
                            UI.alert(error.message || 'No se pudo actualizar la tarea', 'danger');
                            cb.checked = !cb.checked;
                        }
                    });
                });

                checklistEl.querySelectorAll('.btn-save-obs').forEach((btn) => {
                    btn.addEventListener('click', async () => {
                        const tareaId = btn.dataset.saveObsId;
                        const cb = checklistEl.querySelector(`.svc-check[data-tarea-id="${tareaId}"]`);
                        const obsEl = checklistEl.querySelector(`[data-obs-id="${tareaId}"]`);
                        const completado = cb && cb.checked ? 1 : 0;
                        const observacion = obsEl ? obsEl.value.trim() : '';

                        try {
                            await updateChecklistItem(tareaId, completado, observacion);
                            UI.alert('Observación guardada', 'success');
                        } catch (error) {
                            UI.alert(error.message || 'No se pudo guardar la observación', 'danger');
                        }
                    });
                });

                updateCloseButtonState();

            } catch (error) {
                checklistItemsCache = [];
                checklistEl.innerHTML = `<div class="alert alert-danger">Error: ${error.message || 'Error de conexión'}</div>`;
                updateCloseButtonState();
            }
        };

        const openFotoUploadModal = () => {
            const modal = document.createElement('div');
            modal.className = 'modal';
            modal.style.display = 'flex';
            modal.innerHTML = `
                <div class="modal-content" style="max-width:720px;">
                    <div class="modal-header">
                        <h3 class="modal-title">Subir foto</h3>
                        <button type="button" class="modal-close" id="closeFotoModal">×</button>
                    </div>
                    <div style="padding:20px;">
                        <form id="fotoUploadForm">
                            <div class="form-group">
                                <label class="form-label">Tipo</label>
                                <select name="tipo_foto" class="form-input" required>
                                    <option value="">Selecciona</option>
                                    <option value="Antes">Antes</option>
                                    <option value="Despues">Después</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Foto</label>
                                <input type="file" name="foto" accept="image/*" class="form-input" required />
                            </div>
                            <div class="form-group">
                                <label class="form-label">Descripción</label>
                                <textarea name="descripcion" class="form-input" rows="3" placeholder="Descripción de la foto"></textarea>
                            </div>
                            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
                                <button type="button" class="btn btn-secondary" id="cancelFotoModal">Cancelar</button>
                                <button type="submit" class="btn btn-primary">Guardar foto</button>
                            </div>
                        </form>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            const closeModal = () => modal.remove();
            document.getElementById('closeFotoModal').addEventListener('click', closeModal);
            document.getElementById('cancelFotoModal').addEventListener('click', closeModal);

            const form = document.getElementById('fotoUploadForm');
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(form);
                formData.append('cita_id', citaId);

                try {
                    const result = await api.uploadGroomerFoto(formData);
                    if (!result.success) {
                        throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo guardar la foto');
                    }
                    UI.alert('Foto guardada correctamente', 'success');
                    closeModal();
                    await loadFotosTab();
                } catch (error) {
                    UI.alert(error.message || 'No se pudo guardar la foto', 'danger');
                }
            });
        };

        const renderFotosPanel = () => {
            return `
                <div class="card" style="padding:16px; display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:16px;">
                    <div>
                        <h3 class="card-header" style="margin-bottom:0;">Fotos del servicio</h3>
                        <p style="margin:0;color:var(--text-muted);">Antes / Después</p>
                    </div>
                    <button type="button" id="uploadFotoBtn" class="btn btn-primary">Subir foto</button>
                </div>
                <div id="serviceFotosContent"></div>
            `;
        };

        const loadFotosTab = async () => {
            const fotosEl = document.getElementById('tab-fotos');
            if (!fichaActual || !fichaActual.id_ficha) {
                fotosEl.innerHTML = `<div class="card"><p style="padding:20px; color:var(--text-muted);">No hay ficha técnica para este servicio.</p></div>`;
                return;
            }

            fotosEl.innerHTML = renderFotosPanel();
            document.getElementById('uploadFotoBtn').addEventListener('click', openFotoUploadModal);

            const content = document.getElementById('serviceFotosContent');
            content.innerHTML = '<div class="card"><p style="padding:20px; color:var(--text-muted);">Cargando fotos...</p></div>';

            try {
                const result = await api.getGroomerFotos();
                if (this.isUnauthorizedResult(result)) {
                    return;
                }
                if (!result.success) {
                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudieron cargar las fotos');
                }

                const fotos = (Array.isArray(result.data) ? result.data : []).filter((foto) => String(foto.ficha_id) === String(fichaActual.id_ficha));
                if (!fotos.length) {
                    content.innerHTML = `<div class="card"><p style="padding:20px; text-align:center; color:var(--text-muted);">No hay fotos registradas</p></div>`;
                    return;
                }

                const antes = fotos.filter((foto) => String(foto.tipo_foto).toLowerCase() === 'antes');
                const despues = fotos.filter((foto) => String(foto.tipo_foto).toLowerCase() === 'despues');

                const renderGroup = (titulo, items) => items.length ? `
                    <section style="margin-bottom:20px;">
                        <h4 style="margin:0 0 12px 0; font-size:18px; color:#111827;">${titulo}</h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            ${items.map((foto) => `
                                <article class="card" style="overflow:hidden;">
                                    <img src="/pet-spa${this.escapeAttr(foto.url_foto || '')}" alt="${titulo}" style="width:100%; height:220px; object-fit:cover; background:#f3f4f6;" />
                                    <div style="padding:14px;">
                                        ${foto.descripcion ? `<p style="margin:0 0 8px 0; color:#e2e8f0;">${this.escapeAttr(foto.descripcion)}</p>` : ''}
                                        <small style="color:var(--text-muted);">${foto.fecha_subida ? UI.formatDate(foto.fecha_subida) : ''}</small>
                                    </div>
                                </article>
                            `).join('')}
                        </div>
                    </section>
                ` : '';

                content.innerHTML = `${renderGroup('Antes', antes)}${renderGroup('Después', despues)}` || `<div class="card"><p style="padding:20px; text-align:center; color:var(--text-muted);">No hay fotos registradas</p></div>`;
            } catch (error) {
                content.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        const loadInsumosTab = async () => {
            const insumosEl = document.getElementById('tab-insumos');
            if (!citaId) {
                insumosEl.innerHTML = `<div class="card"><p style="padding:20px; text-align:center; color:var(--text-muted);">No hay insumos asociados</p></div>`;
                return;
            }

            insumosEl.innerHTML = '<div class="card"><p style="padding:20px; color:var(--text-muted);">Cargando insumos...</p></div>';

            try {
                const [productosResult, insumosResult] = await Promise.all([
                    api.getGroomerProductosInsumo(),
                    api.getGroomerInsumos()
                ]);

                if (this.isUnauthorizedResult(productosResult) || this.isUnauthorizedResult(insumosResult)) {
                    return;
                }

                if (!productosResult.success) {
                    throw new Error(this.formatApiErrors(productosResult.errors) || productosResult.message || 'No se pudieron cargar los productos');
                }

                const productos = Array.isArray(productosResult.data) ? productosResult.data : [];
                const insumos = (Array.isArray(insumosResult.data) ? insumosResult.data : []).filter((insumo) => String(insumo.cita_id) === String(citaId));

                if (!productos.length) {
                    insumosEl.innerHTML = `<div class="card"><p style="padding:20px; text-align:center; color:var(--text-muted);">No hay insumos disponibles</p></div>`;
                    return;
                }

                const totals = insumos.reduce((accumulator, insumo) => {
                    accumulator.usados += Number(insumo.cantidad_usada || 0);
                    accumulator.devueltos += Number(insumo.cantidad_devuelta || 0);
                    accumulator.desperdiciados += Number(insumo.cantidad_desperdiciada || 0);
                    return accumulator;
                }, { usados: 0, devueltos: 0, desperdiciados: 0 });

                const renderList = () => insumos.length ? `
                    <div class="card" style="overflow-x:auto; margin-top:16px;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th>Unidad</th>
                                    <th>Cantidad usada</th>
                                    <th>Cantidad devuelta</th>
                                    <th>Cantidad desperdiciada</th>
                                    <th>Fecha</th>
                                    <th>Observación</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${insumos.map((insumo) => `
                                    <tr>
                                        <td>${this.escapeAttr(insumo.producto_nombre || '—')}</td>
                                        <td>${this.escapeAttr(insumo.unidad_medida || '—')}</td>
                                        <td>${this.escapeAttr(String(insumo.cantidad_usada ?? '0'))}</td>
                                        <td>${this.escapeAttr(String(insumo.cantidad_devuelta ?? '0'))}</td>
                                        <td>${this.escapeAttr(String(insumo.cantidad_desperdiciada ?? '0'))}</td>
                                        <td>${insumo.fecha_registro ? UI.formatDate(insumo.fecha_registro) : '—'}</td>
                                        <td>${this.escapeAttr(insumo.observacion || '—')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : `<div class="card" style="margin-top:16px;"><p style="padding:20px; text-align:center; color:var(--text-muted);">No hay insumos registrados para este servicio</p></div>`;

                insumosEl.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4" style="margin-bottom:16px;">
                        <div class="card" style="padding:16px;">
                            <p style="margin:0;color:var(--text-muted);">Total insumos usados hoy</p>
                            <h3 style="margin:8px 0 0 0; font-size:24px;">${totals.usados.toFixed(2)}</h3>
                        </div>
                        <div class="card" style="padding:16px;">
                            <p style="margin:0;color:var(--text-muted);">Total devueltos</p>
                            <h3 style="margin:8px 0 0 0; font-size:24px;">${totals.devueltos.toFixed(2)}</h3>
                        </div>
                        <div class="card" style="padding:16px;">
                            <p style="margin:0;color:var(--text-muted);">Total desperdiciados</p>
                            <h3 style="margin:8px 0 0 0; font-size:24px;">${totals.desperdiciados.toFixed(2)}</h3>
                        </div>
                    </div>
                    <div class="card" style="padding:16px;">
                        <h3 class="card-header" style="margin-bottom:8px;">Registrar uso de insumos</h3>
                        <form id="insumoForm" class="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div class="form-group">
                                <label class="form-label">Producto</label>
                                <select name="producto_id" class="form-input" required>
                                    <option value="">Selecciona un producto</option>
                                    ${productos.map((producto) => `<option value="${this.escapeAttr(producto.id_producto)}">${this.escapeAttr(producto.nombre)}${producto.unidad_medida ? ` (${this.escapeAttr(producto.unidad_medida)})` : ''}</option>`).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Cantidad usada</label>
                                <input type="number" name="cantidad_usada" class="form-input" step="0.01" min="0.01" required />
                            </div>
                            <div class="form-group">
                                <label class="form-label">Cantidad devuelta</label>
                                <input type="number" name="cantidad_devuelta" class="form-input" step="0.01" min="0" value="0" />
                            </div>
                            <div class="form-group">
                                <label class="form-label">Cantidad desperdiciada</label>
                                <input type="number" name="cantidad_desperdiciada" class="form-input" step="0.01" min="0" value="0" />
                            </div>
                            <div class="form-group md:col-span-3">
                                <label class="form-label">Observación</label>
                                <textarea name="observacion" class="form-input" rows="2" placeholder="Observación opcional"></textarea>
                            </div>
                            <div class="form-group" style="display:flex; align-items:end;">
                                <button type="submit" class="btn btn-primary" style="width:100%;">Registrar uso</button>
                            </div>
                        </form>
                    </div>
                    ${renderList()}
                `;

                const form = document.getElementById('insumoForm');
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();

                    const formData = new FormData(form);
                    const payload = {
                        cita_id: citaId,
                        producto_id: formData.get('producto_id'),
                        cantidad_usada: Number(formData.get('cantidad_usada')),
                        cantidad_devuelta: Number(formData.get('cantidad_devuelta') || 0),
                        cantidad_desperdiciada: Number(formData.get('cantidad_desperdiciada') || 0),
                        observacion: String(formData.get('observacion') || '').trim()
                    };

                    try {
                        const saveResult = await api.createGroomerInsumo(payload);
                        if (!saveResult.success) {
                            throw new Error(this.formatApiErrors(saveResult.errors) || saveResult.message || 'No se pudo registrar el insumo');
                        }

                        UI.alert('Insumo registrado correctamente', 'success');
                        await loadInsumosTab();
                    } catch (error) {
                        UI.alert(error.message || 'No se pudo registrar el insumo', 'danger');
                    }
                });
            } catch (error) {
                insumosEl.innerHTML = `<div class="alert alert-danger">${error.message || 'Error de conexión'}</div>`;
            }
        };

        // Inicializar: cargar ficha y mostrar pestañas
        (async () => {
            const { ficha } = await loadFichaYChecklist();

            // Pestañas
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const tab = btn.dataset.tab;
                    document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
                    if (tab === 'ficha') document.getElementById('tab-ficha').style.display = 'block';
                    else if (tab === 'checklist') {
                        document.getElementById('tab-checklist').style.display = 'block';
                        await loadChecklistTab(ficha);
                    }
                    else if (tab === 'fotos') {
                        document.getElementById('tab-fotos').style.display = 'block';
                        await loadFotosTab();
                    }
                    else if (tab === 'insumos') {
                        document.getElementById('tab-insumos').style.display = 'block';
                        await loadInsumosTab();
                    }
                    else if (tab === 'cerrar') {
                        const hasPendingRequired = checklistItemsCache.some((item) => Number(item.obligatorio || 0) === 1 && Number(item.completado || 0) !== 1);
                        if (hasPendingRequired) {
                            UI.alert('Completa las tareas obligatorias antes de cerrar el servicio', 'danger');
                            return;
                        }

                        if (confirm('¿Cerrar servicio y marcar como completado?')) {
                            try {
                                const result = await api.closeGroomerService(citaId);
                                if (this.isUnauthorizedResult(result)) {
                                    return;
                                }

                                if (!result.success) {
                                    throw new Error(this.formatApiErrors(result.errors) || result.message || 'No se pudo cerrar el servicio');
                                }

                                UI.alert(result.message || 'Servicio cerrado correctamente', 'success');
                                window.location.hash = '/mi-agenda-hoy';
                            } catch (error) {
                                UI.alert(error.message || 'No se pudo cerrar el servicio', 'danger');
                            }
                        }
                    }
                });
            });

            // Mostrar ficha por defecto
            const firstTab = document.querySelector('.tab-btn[data-tab="ficha"]');
            if (firstTab) firstTab.click();
        })();
    }

    /**
     * Muestra Checklist de una Ficha
     */
    showChecklistPage() {
        if (!this.isAuthenticated) {
            window.location.hash = '/login';
            return;
        }
        UI.alert('Selecciona una cita desde Mi agenda de hoy', 'info');
        window.location.hash = '/mi-agenda-hoy';
        return;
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
                                <small style="color: #94a3b8; margin-top: 4px; display: block;">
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
