<?php
/**
 * Karmaverde — Canje presencial de premios desde Karmi-Bot 3D (con transacción FOR UPDATE)
 * POST { alumno_id, email, premio_id, premio_nombre }
 */
require __DIR__ . '/../config/cors.php';
require __DIR__ . '/../config/session.php';
require __DIR__ . '/../config/auth.php';
require __DIR__ . '/../config/rate-limit.php';
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/../config/db.php';

checkRateLimit('robot/canjear_alumno', 30, 60);
requireRole(['asociado', 'creador', 'superior']);

$operatorId = $_SESSION['user_id'] ?? null;
if (!$operatorId) {
    jsonError(401, 'No autorizado');
}

$data = requireJsonRequest();
$email = strtolower(trim((string)($data['email'] ?? $data['gmail'] ?? '')));
$alumnoId = is_numeric($data['alumno_id'] ?? null) ? (int)$data['alumno_id'] : 0;
$premioId = is_numeric($data['premio_id'] ?? null) ? (int)$data['premio_id'] : 0;
$premioNombre = trim((string)($data['premio_nombre'] ?? ''));

if ($alumnoId <= 0 && $email === '') {
    echo json_encode([
        'ok' => false,
        'mensaje' => 'Alumno no encontrado en Karma Verde.',
    ]);
    exit;
}

if ($premioId <= 0 && $premioNombre === '') {
    jsonError(400, 'Premio inválido.');
}

try {
    $pdo->beginTransaction();

    if ($alumnoId > 0) {
        $stmtAlumno = $pdo->prepare(
            "SELECT id, nombre, email, escuela, puntos, canjes
             FROM usuarios
             WHERE id = ? AND rol = 'alumno'
             LIMIT 1
             FOR UPDATE"
        );
        $stmtAlumno->execute([$alumnoId]);
    } else {
        $stmtAlumno = $pdo->prepare(
            "SELECT id, nombre, email, escuela, puntos, canjes
             FROM usuarios
             WHERE LOWER(email) = ? AND rol = 'alumno'
             LIMIT 1
             FOR UPDATE"
        );
        $stmtAlumno->execute([$email]);
    }
    $alumno = $stmtAlumno->fetch();

    if (!$alumno) {
        $pdo->rollBack();
        echo json_encode([
            'ok' => false,
            'mensaje' => 'Alumno no encontrado en Karma Verde.',
        ]);
        exit;
    }

    if ($premioId > 0) {
        $stmtPremio = $pdo->prepare(
            "SELECT id, nombre, puntos, stock
             FROM premios
             WHERE id = ?
             LIMIT 1
             FOR UPDATE"
        );
        $stmtPremio->execute([$premioId]);
    } else {
        $stmtPremio = $pdo->prepare(
            "SELECT id, nombre, puntos, stock
             FROM premios
             WHERE LOWER(nombre) = LOWER(?)
             LIMIT 1
             FOR UPDATE"
        );
        $stmtPremio->execute([$premioNombre]);
    }
    $premio = $stmtPremio->fetch();

    if (!$premio) {
        $pdo->rollBack();
        echo json_encode([
            'ok' => false,
            'mensaje' => 'Premio no encontrado.',
        ]);
        exit;
    }

    if ((int)$premio['stock'] <= 0) {
        $pdo->rollBack();
        echo json_encode([
            'ok' => false,
            'mensaje' => 'No hay stock disponible para este premio.',
        ]);
        exit;
    }

    $costoPuntos = (int)$premio['puntos'];
    $puntosActuales = (int)$alumno['puntos'];

    if ($puntosActuales < $costoPuntos) {
        $pdo->rollBack();
        echo json_encode([
            'ok' => false,
            'mensaje' => 'Puntos insuficientes para canjear este premio.',
        ]);
        exit;
    }

    $restantes = $puntosActuales - $costoPuntos;
    $nuevosCanjes = (int)$alumno['canjes'] + 1;

    $pdo->prepare("UPDATE usuarios SET puntos = ?, canjes = ? WHERE id = ?")
        ->execute([$restantes, $nuevosCanjes, $alumno['id']]);

    $pdo->prepare("UPDATE premios SET stock = stock - 1 WHERE id = ?")
        ->execute([$premio['id']]);

    $pdo->prepare("INSERT INTO canjes (usuario_id, premio_id) VALUES (?, ?)")
        ->execute([$alumno['id'], $premio['id']]);

    $pdo->commit();

    echo json_encode([
        'ok' => true,
        'premio' => $premio['nombre'],
        'costo_puntos' => $costoPuntos,
        'puntos_restantes' => $restantes,
        'alumno' => [
            'id' => (string)$alumno['id'],
            'nombre' => $alumno['nombre'],
            'email' => $alumno['email'],
            'rol' => 'alumno',
            'escuela' => $alumno['escuela'],
            'puntos' => $restantes,
            'canjes' => $nuevosCanjes,
        ],
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'mensaje' => 'Error al procesar el canje.',
    ]);
}
