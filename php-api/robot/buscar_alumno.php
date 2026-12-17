<?php
/**
 * Karmaverde — Búsqueda de alumno para Karmi-Bot 3D y panel de canjes
 * POST { query }
 */
require __DIR__ . '/../config/cors.php';
require __DIR__ . '/../config/session.php';
require __DIR__ . '/../config/auth.php';
require __DIR__ . '/../config/rate-limit.php';
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/../config/db.php';

checkRateLimit('robot/buscar_alumno', 60, 60);
requireRole(['asociado', 'creador', 'superior']);

$operatorId = $_SESSION['user_id'] ?? null;
if (!$operatorId) {
    jsonError(401, 'No autorizado');
}

$data = requireJsonRequest();
$query = strtolower(trim((string)($data['query'] ?? $data['email'] ?? '')));

if ($query === '') {
    echo json_encode([
        'ok' => false,
        'mensaje' => 'Ingresá el email o QR del alumno.',
    ]);
    exit;
}

$stmt = $pdo->prepare(
    "SELECT id, nombre, email, escuela, puntos, canjes
     FROM usuarios
     WHERE rol = 'alumno' AND (LOWER(email) = ? OR CAST(id AS CHAR) = ?)
     LIMIT 1"
);
$stmt->execute([$query, $query]);
$alumno = $stmt->fetch();

if (!$alumno) {
    echo json_encode([
        'ok' => false,
        'mensaje' => 'Alumno no encontrado en Karma Verde.',
    ]);
    exit;
}

echo json_encode([
    'ok' => true,
    'alumno' => [
        'id' => (string)$alumno['id'],
        'nombre' => $alumno['nombre'],
        'email' => $alumno['email'],
        'rol' => 'alumno',
        'escuela' => $alumno['escuela'],
        'puntos' => (int)$alumno['puntos'],
        'canjes' => (int)$alumno['canjes'],
    ],
]);
