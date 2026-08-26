<?php
/**
 * Configuración de Base de Datos
 * Conexión a MySQL/MariaDB para Pet Spa
 */

class Database {
    private $host;
    private $port;
    private $username;
    private $password;
    private $database;
    private $connection;
    
    public function __construct() {
        $this->host = getenv('DB_HOST') ?: 'localhost';
        $this->port = getenv('DB_PORT') ?: 3306;
        $this->username = getenv('DB_USERNAME') ?: 'root';
        $this->password = getenv('DB_PASSWORD') ?: '';
        $this->database = getenv('DB_NAME') ?: 'spa_mascotas_db';
    }
    
    /**
     * Conecta a la base de datos
     */
    public function connect() {
        try {
            $this->connection = new mysqli(
                $this->host,
                $this->username,
                $this->password,
                $this->database,
                $this->port
            );
            
            if ($this->connection->connect_error) {
                throw new Exception("Error de conexión: " . $this->connection->connect_error);
            }
            
            $this->connection->set_charset("utf8mb4");
            
            return $this->connection;
        } catch (Exception $e) {
            die("Conexión a BD falló: " . $e->getMessage());
        }
    }
    
    /**
     * Retorna la conexión actual
     */
    public function getConnection() {
        if (!$this->connection) {
            $this->connect();
        }
        return $this->connection;
    }
    
    /**
     * Cierra la conexión
     */
    public function disconnect() {
        if ($this->connection) {
            $this->connection->close();
        }
    }
}

// Instancia global
$GLOBALS['db'] = new Database();
