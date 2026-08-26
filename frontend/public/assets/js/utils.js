/**
 * Utilidades Frontend
 */

class UI {
    /**
     * Muestra un alert
     */
    static alert(message, type = 'success') {
        const alertTypes = {
            success: 'alert-success',
            danger: 'alert-danger',
            warning: 'alert-warning',
            info: 'alert-info'
        };

        const alertClass = alertTypes[type] || 'alert-info';
        const icon = {
            success: '✓',
            danger: '✕',
            warning: '⚠',
            info: 'ℹ'
        }[type] || '•';

        const alert = document.createElement('div');
        alert.className = `alert ${alertClass}`;
        alert.innerHTML = `<span>${icon}</span><span>${message}</span>`;
        alert.style.position = 'fixed';
        alert.style.top = '20px';
        alert.style.right = '20px';
        alert.style.zIndex = '9999';
        alert.style.maxWidth = '400px';

        document.body.appendChild(alert);

        setTimeout(() => {
            alert.style.opacity = '0';
            alert.style.transition = 'opacity 0.3s';
            setTimeout(() => alert.remove(), 300);
        }, 3000);
    }

    /**
     * Muestra loading
     */
    static showLoading(element) {
        element.innerHTML = '<div class="spinner"></div>';
        element.style.textAlign = 'center';
        element.style.padding = '20px';
    }

    /**
     * Muestra error de validación
     */
    static showValidationErrors(errors) {
        Object.keys(errors).forEach(field => {
            const input = document.querySelector(`[name="${field}"]`);
            if (input) {
                input.style.borderColor = '#DC3545';
                const errorMsg = document.createElement('div');
                errorMsg.className = 'form-error';
                errorMsg.textContent = errors[field];
                input.parentNode.appendChild(errorMsg);
            }
        });
    }

    /**
     * Limpia errores de validación
     */
    static clearValidationErrors() {
        document.querySelectorAll('.form-error').forEach(el => el.remove());
        document.querySelectorAll('.form-input, .form-select, .form-textarea').forEach(el => {
            el.style.borderColor = '';
        });
    }

    /**
     * Valida fortaleza de contraseña
     */
    static getPasswordStrength(password) {
        let strength = 0;

        if (password.length >= 8) strength += 25;
        if (password.length >= 12) strength += 25;
        if (/[a-z]/.test(password)) strength += 15;
        if (/[A-Z]/.test(password)) strength += 15;
        if (/[0-9]/.test(password)) strength += 10;
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 10;

        return strength;
    }

    /**
     * Obtiene nivel de fortaleza
     */
    static getPasswordStrengthLevel(strength) {
        if (strength < 25) return { level: 'weak', label: 'Débil' };
        if (strength < 50) return { level: 'fair', label: 'Aceptable' };
        if (strength < 75) return { level: 'good', label: 'Bueno' };
        return { level: 'strong', label: 'Fuerte' };
    }

    /**
     * Actualiza indicador de fortaleza
     */
    static updatePasswordStrength(inputSelector, meterSelector) {
        const input = document.querySelector(inputSelector);
        const meter = document.querySelector(meterSelector);

        if (!input || !meter) return;

        input.addEventListener('input', () => {
            const strength = this.getPasswordStrength(input.value);
            const { level } = this.getPasswordStrengthLevel(strength);

            const fill = meter.querySelector('.password-strength-meter-fill');
            if (!fill) {
                const newFill = document.createElement('div');
                newFill.className = `password-strength-meter-fill ${level}`;
                newFill.style.width = strength + '%';
                meter.appendChild(newFill);
            } else {
                fill.style.width = strength + '%';
                fill.className = `password-strength-meter-fill ${level}`;
            }
        });
    }

    /**
     * Redirige con delay
     */
    static redirectAfter(url, ms = 2000) {
        setTimeout(() => {
            window.location.href = url;
        }, ms);
    }

    /**
     * Formato de fecha
     */
    static formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Formato de hora
     */
    static formatTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }
}

/**
 * Router simple
 */
class Router {
    constructor() {
        this.routes = {};
        this.currentPage = null;
    }

    /**
     * Registra una ruta
     */
    register(path, handler) {
        this.routes[path] = handler;
    }

    /**
     * Navega a una ruta
     */
    async navigate(path) {
        const handler = this.routes[path];

        if (!handler) {
            console.warn(`Ruta no encontrada: ${path}`);
            return;
        }

        this.currentPage = path;
        window.history.pushState(null, null, path);
        await handler();
        window.scrollTo(0, 0);
    }

    /**
     * Inicializa historial del navegador
     */
    init() {
        window.addEventListener('popstate', () => {
            const path = window.location.pathname;
            const handler = this.routes[path];
            if (handler) {
                handler();
            }
        });
    }
}

const router = new Router();
