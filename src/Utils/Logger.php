<?php
/**
 * Logger para auditoría y debugging
 */

class Logger {
    private static $logFile;
    
    public static function init() {
        $logDir = dirname(dirname(dirname(__FILE__))) . '/logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }
        self::$logFile = $logDir . '/app_' . date('Y-m-d') . '.log';
    }
    
    /**
     * Log de información
     */
    public static function info($message, $context = []) {
        self::log('INFO', $message, $context);
    }
    
    /**
     * Log de error
     */
    public static function error($message, $context = []) {
        self::log('ERROR', $message, $context);
    }
    
    /**
     * Log de advertencia
     */
    public static function warning($message, $context = []) {
        self::log('WARNING', $message, $context);
    }
    
    /**
     * Log de debug
     */
    public static function debug($message, $context = []) {
        if (getenv('APP_DEBUG')) {
            self::log('DEBUG', $message, $context);
        }
    }
    
    /**
     * Escribir log
     */
    private static function log($level, $message, $context = []) {
        if (!self::$logFile) {
            self::init();
        }
        
        $timestamp = date('Y-m-d H:i:s');
        $logMessage = "[$timestamp] [$level] $message";
        
        if (!empty($context)) {
            $logMessage .= ' | Context: ' . json_encode($context);
        }
        
        $logMessage .= PHP_EOL;
        
        error_log($logMessage, 3, self::$logFile);
    }
}

Logger::init();
