<?php
/**
 * Karmaverde — Acreditación de puntos desde Karmi-Bot 3D por email del alumno
 * POST { email, puntos, material }
 */
require __DIR__ . '/../config/cors.php';
require __DIR__ . '/../config/session.php';
require __DIR__ . '/../config/auth.php';
require __DIR__ . '/../config/rate-limit.php';
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/../config/db.php';

checkRateLimit('robot/acreditar', 40, 60);
requireRole(['asociado', 'creador', 'superior']);

$operatorId = $_SESSION['user_id'] ?? null;
if (!$operatorId) {
    jsonError(401, 'No autorizado');
}

$data = requireJsonRequest();
$email = strtolower(trim((string)($data['email'] ?? '')));
$puntos = (int)($data['puntos'] ?? 0);
$material = trim((string)($data['material'] ?? 'PET'));

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        'ok' => false,
        'mensaje' => 'Alumno no encontrado. Ingresá un correo electrónico válido.',
    ]);
    exit;
}

if ($puntos <= 0 || $puntos > 5000) {
    jsonError(400, 'Cantidad de puntos inválida.');
}

$materialesPermitidos = ['PET', 'PEAD', 'tapita_pp', 'botella_pet', 'plastico', 'carton', 'papel', 'aluminio'];
if (!in_array($material, $materialesPermitidos, true)) {
    $material = 'PET';
}

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        "SELECT id, nombre, email, escuela, puntos, canjes
         FROM usuarios
         WHERE LOWER(email) = ? AND rol = 'alumno'
         LIMIT 1
         FOR UPDATE"
    );
    $stmt->execute([$email]);
    $alumno = $stmt->fetch();

    if (!$alumno) {
        $pdo->rollBack();
        echo json_encode([
            'ok' => false,
            'mensaje' => 'Alumno no encontrado en Karma Verde.',
        ]);
        exit;
    }

    $nuevoSaldo = (int)$alumno['puntos'] + $puntos;
    $pdo->prepare("UPDATE usuarios SET puntos = ? WHERE id = ?")
        ->execute([$nuevoSaldo, $alumno['id']]);

    $pdo->prepare("INSERT INTO scans (usuario_id, material, puntos, fecha) VALUES (?, ?, ?, NOW())")
        ->execute([$alumno['id'], $material, $puntos]);

    $pdo->commit();

    echo json_encode([
        'ok' => true,
        'alumno' => [
            'id' => (string)$alumno['id'],
            'nombre' => $alumno['nombre'],
            'email' => $alumno['email'],
            'rol' => 'alumno',
            'escuela' => $alumno['escuela'],
            'puntos' => $nuevoSaldo,
            'canjes' => (int)$alumno['canjes'],
        ],
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'mensaje' => 'Error al acreditar los puntos del alumno.',
    ]);
}
