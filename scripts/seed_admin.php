<?php
/**
 * Script para crear un administrador inicial si no existe.
 * Uso: php scripts/seed_admin.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../src/Utils/Helper.php';
require_once __DIR__ . '/../src/Models/Usuario.php';

echo "Verificando existencia de administrador...\n";

try {
    $db = $GLOBALS['db']->getConnection();

    $rolAdmin = 1;
    $stmt = $db->prepare("SELECT id_usuario, email FROM usuarios WHERE rol_id = ? LIMIT 1");
    $stmt->bind_param('i', $rolAdmin);
    $stmt->execute();
    $res = $stmt->get_result()->fetch_assoc();

    if ($res) {
        echo "YA EXISTE UN ADMINISTRADOR\n";
        echo "ID: {$res['id_usuario']}\n";
        echo "Email: {$res['email']}\n";
        echo "Puedes iniciar sesión en la interfaz con ese email.\n";
        exit(0);
    }

    // No existe admin -> creamos uno
    $email = 'admin@petspa.test';
    $password = 'Admin123!'; // contraseña temporal, cámbiala luego
    $nombre = 'Administrador Inicial';

    // Validaciones mínimas
    if (!Helper::isValidEmail($email)) {
        throw new Exception('Email de administrador inválido.');
    }

    if (!Helper::isPasswordStrong($password)) {
        echo "AVISO: la contraseña definida no cumple la política de fortaleza. Aun así se intentará crear.\n";
    }

    $usuarioModel = new Usuario();

    // Preparar datos
    $data = [
        'rol_id' => 1,
        'nombre_completo' => $nombre,
        'email' => $email,
        'telefono' => '',
        'ci' => '',
        'password_hash' => Helper::hashPassword($password),
        'esta_verificado' => 1
    ];

    $id = $usuarioModel->create($data);

    echo "Administrador creado con éxito.\n";
    echo "ID: $id\n";
    echo "Email: $email\n";
    echo "Contraseña temporal: $password\n";
    echo "Inicia sesión en la app (/#/login) con esas credenciales y cambia la contraseña.\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}

