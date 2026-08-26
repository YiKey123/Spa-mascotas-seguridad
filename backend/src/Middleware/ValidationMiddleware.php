<?php
/**
 * Middleware de Validación
 */

class ValidationMiddleware {
    /**
     * Valida los datos contra un esquema
     */
    public static function validate($data, $rules) {
        $validator = new Validator($data);
        
        foreach ($rules as $field => $fieldRules) {
            foreach ($fieldRules as $rule => $value) {
                switch ($rule) {
                    case 'required':
                        $validator->required($field, $value);
                        break;
                    case 'email':
                        $validator->email($field, $value);
                        break;
                    case 'min_length':
                        $validator->minLength($field, $value['length'], $value['message'] ?? null);
                        break;
                    case 'max_length':
                        $validator->maxLength($field, $value['length'], $value['message'] ?? null);
                        break;
                    case 'match':
                        $validator->match($field, $value['field'], $value['message'] ?? null);
                        break;
                    case 'regex':
                        $validator->regex($field, $value['pattern'], $value['message'] ?? null);
                        break;
                    case 'numeric':
                        $validator->numeric($field, $value);
                        break;
                }
            }
        }
        
        return $validator;
    }
}
