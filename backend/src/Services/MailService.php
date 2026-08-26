<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

/**
 * Servicio de Correo Electrónico - backend
 * Usa PHPMailer vía SMTP. Si `getenv` no tiene valores, intenta leer el `.env` raíz.
 */

class MailService {
    private $fromEmail;
    private $fromName;
    private $host;
    private $port;
    private $username;
    private $password;
    
    public function __construct() {
        $this->host = getenv('MAIL_HOST');
        $this->port = getenv('MAIL_PORT');
        $this->username = getenv('MAIL_USERNAME');
        $this->password = getenv('MAIL_PASSWORD');
        $this->fromEmail = getenv('MAIL_FROM');
        $this->fromName = getenv('MAIL_FROM_NAME');

        // Si las variables de entorno no están cargadas, intentar leer el .env raíz
        if (!$this->username || !$this->password) {
            $envPath = dirname(dirname(__DIR__)) . '/.env';
            if (file_exists($envPath)) {
                $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
                foreach ($lines as $line) {
                    $line = trim($line);
                    if ($line === '' || strpos($line, '#') === 0) continue;
                    if (strpos($line, '=') === false) continue;
                    list($k, $v) = explode('=', $line, 2);
                    $k = trim($k); $v = trim($v);
                    if ($k === 'MAIL_HOST' && !$this->host) $this->host = $v;
                    if ($k === 'MAIL_PORT' && !$this->port) $this->port = $v;
                    if ($k === 'MAIL_USERNAME' && !$this->username) $this->username = $v;
                    if ($k === 'MAIL_PASSWORD' && !$this->password) $this->password = $v;
                    if ($k === 'MAIL_FROM' && !$this->fromEmail) $this->fromEmail = $v;
                    if ($k === 'MAIL_FROM_NAME' && !$this->fromName) $this->fromName = $v;
                }
            }
        }

        // Defaults
        $this->host = $this->host ?: 'smtp.gmail.com';
        $this->port = $this->port ?: 587;
        $this->fromEmail = $this->fromEmail ?: 'noreply@petspa.com';
        $this->fromName = $this->fromName ?: 'Pet Spa';
    }

    /**
     * Envía correo de verificación
     */
    public function sendVerificationEmail($to, $name, $verificationUrl, $code = null) {
        $subject = 'Verifica tu cuenta en Pet Spa';
        $html = $this->getVerificationEmailTemplate($name, $verificationUrl, $code);
        return $this->send($to, $subject, $html);
    }

    /**
     * Envía correo de recuperación de contraseña
     */
    public function sendPasswordResetEmail($to, $name, $resetUrl) {
        $subject = 'Recupera tu contraseña en Pet Spa';
        $html = $this->getPasswordResetEmailTemplate($name, $resetUrl);
        return $this->send($to, $subject, $html);
    }

    /**
     * Envía un correo usando PHPMailer
     */
    public function send($to, $subject, $html) {
        try {
            if (!$this->username || !$this->password) {
                Logger::error("Credenciales SMTP no configuradas en .env (MAIL_USERNAME, MAIL_PASSWORD)");
                return false;
            }

            // Asegurarse de cargar autoload si existe
            $autoload = dirname(__DIR__, 3) . '/vendor/autoload.php';
            if (file_exists($autoload)) {
                require_once $autoload;
            }

            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = $this->host;
            $mail->SMTPAuth = true;
            $mail->Username = $this->username;
            $mail->Password = $this->password;
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = (int)$this->port;
            $mail->SMTPDebug = SMTP::DEBUG_OFF;

            $mail->setFrom($this->fromEmail, $this->fromName);
            $mail->addAddress($to);
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->CharSet = 'UTF-8';

            $mail->send();
            Logger::info("Correo enviado exitosamente a $to", ['subject' => $subject, 'via' => 'PHPMailer backend']);
            return true;
        } catch (\Throwable $e) {
            Logger::error("Error enviando correo: " . $e->getMessage());
            return false;
        }
    }
    
    /**
     * Template de correo de verificación
     */
    private function getVerificationEmailTemplate($name, $verificationUrl, $code = null) {
        // Si hay código, mostrar solo el código
        if ($code) {
            return <<<HTML
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; background: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; text-align: center; }
        .code { font-size: 32px; font-weight: 700; letter-spacing: 6px; margin: 20px 0; }
        .note { color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <h2>Verificación de correo — Pet Spa</h2>
        <p class="note">Hola <strong>$name</strong>, usa el siguiente código para verificar tu cuenta:</p>
        <div class="code">$code</div>
        <p class="note">Ingresa este código en la aplicación. Expira en 15 minutos.</p>
    </div>
</body>
</html>
HTML;
        }

        // Si no hay código, enviar un correo genérico con instrucciones
        return <<<HTML
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; background: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; }
        .note { color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <h2>Verificación de correo — Pet Spa</h2>
        <p class="note">Hola <strong>$name</strong>, por favor abre la aplicación Pet Spa y solicita el código de verificación.</p>
    </div>
</body>
</html>
HTML;
    }
    
    /**
     * Template de correo de recuperación de contraseña
     */
    private function getPasswordResetEmailTemplate($name, $resetUrl) {
        return <<<HTML
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; background: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; }
        .header { text-align: center; color: #333; margin-bottom: 20px; }
        .button { display: inline-block; padding: 12px 30px; background: #28a745; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Recupera tu Contraseña</h1>
        </div>
        <p>Hola <strong>$name</strong>,</p>
        <p>Recibimos una solicitud para recuperar tu contraseña en Pet Spa.</p>
        <p>Haz clic en el botón para establecer una nueva contraseña:</p>
        <p><a href="$resetUrl" class="button">Recuperar Contraseña</a></p>
        <p>O copia este enlace en tu navegador:</p>
        <p><small>$resetUrl</small></p>
        <p>Este enlace es válido por 30 minutos.</p>
        <p>Si no solicitaste esta recuperación, ignora este correo.</p>
        <div class="footer">
            <p>© 2024 Pet Spa. Todos los derechos reservados.</p>
        </div>
    </div>
</body>
</html>
HTML;
    }
}
