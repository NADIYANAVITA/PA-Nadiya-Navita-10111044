<?php

use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DailyMovementController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\PengajuanController;
use App\Http\Controllers\PicController;
use App\Http\Controllers\PimpinanController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/tes-koneksi', function () {
    try {
        DB::connection()->getPdo();
        return response()->json([
            'status' => 'ok',
            'database' => DB::connection()->getDatabaseName(),
            'message' => 'Terhubung ke database.',
        ]);
    } catch (\Throwable $e) {
        return response()->json([
            'status' => 'error',
            'message' => 'Koneksi database gagal.',
        ], 500);
    }
});

/* ================= AUTH (LOGIN, LOGOUT, LUPA PASSWORD) ================= */
Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout']);
Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('/verify-otp', [AuthController::class, 'verifyOtp']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);

/* ================= PROFILE ================= */
Route::get('/profile', [ProfileController::class, 'show']);
Route::put('/profile', [ProfileController::class, 'update']);
Route::put('/profile/password', [ProfileController::class, 'updatePassword']);

/* ================= TIM (DASHBOARD, ABSENSI, EVALUASI, SETTINGS) ================= */
Route::get('/dashboard', [DashboardController::class, 'summary']);
Route::get('/absensi', [AttendanceController::class, 'index']);
Route::post('/absensi/masuk', [AttendanceController::class, 'clockIn']);
Route::post('/absensi/pulang', [AttendanceController::class, 'clockOut']);
Route::get('/evaluasi-saya', [PimpinanController::class, 'evaluasiIndex']);
Route::get('/settings', [PimpinanController::class, 'settingsShow']);
Route::get('/divisions', [PimpinanController::class, 'divisionsIndex']);

/* ================= PENGAJUAN TIM ================= */
Route::get('/pengajuan', [PengajuanController::class, 'index']);
Route::post('/pengajuan', [PengajuanController::class, 'store']);
Route::put('/pengajuan/{id}', [PengajuanController::class, 'update']);
Route::delete('/pengajuan/{id}', [PengajuanController::class, 'destroy']);

/* ================= PERGERAKAN HARIAN TIM ================= */
Route::get('/pergerakan', [DailyMovementController::class, 'index']);
Route::post('/pergerakan', [DailyMovementController::class, 'store']);
Route::put('/pergerakan/{id}', [DailyMovementController::class, 'update']);
Route::delete('/pergerakan/{id}', [DailyMovementController::class, 'destroy']);
Route::put('/pergerakan/{id}/kembali', [DailyMovementController::class, 'markReturned']);

/* ================= APPROVAL & PENDAMPINGAN PIC ================= */
Route::get('/pic/approvals', [PicController::class, 'approvals']);
Route::put('/pic/pengajuan/{id}/decision', [PicController::class, 'decidePengajuan']);
Route::put('/pic/wfa-requests/{id}/decision', [PicController::class, 'decideWfa']);
Route::put('/pic/pergerakan/{id}/decision', [PicController::class, 'decidePergerakan']);
Route::post('/pic/evaluasi', [PimpinanController::class, 'evaluasiStore']);

/* ================= NOTIFIKASI ================= */
Route::get('/notifications', [PimpinanController::class, 'notificationsIndex']);
Route::put('/notifications/{id}/read', [PimpinanController::class, 'notificationsReadOne']);
Route::put('/notifications/read-all', [PimpinanController::class, 'notificationsReadAll']);

/* ================= PIMPINAN & DIREKTUR ================= */
Route::prefix('pimpinan')->group(function () {
    Route::get('/dashboard', [PimpinanController::class, 'dashboard']);

    Route::get('/team', [PimpinanController::class, 'teamIndex']);
    Route::post('/team', [PimpinanController::class, 'teamStore']);
    Route::put('/team/{id}', [PimpinanController::class, 'teamUpdate']);
    Route::put('/team/{id}/password', [PimpinanController::class, 'teamUpdatePassword']);
    Route::delete('/team/{id}', [PimpinanController::class, 'teamDestroy']);
    Route::put('/team/{id}/pic', [PimpinanController::class, 'assignPic']);

    Route::get('/presensi', [PimpinanController::class, 'presensiIndex']);
    Route::get('/wfa-requests', [PimpinanController::class, 'wfaIndex']);
    Route::put('/wfa-requests/{id}/decision', [PimpinanController::class, 'wfaDecision']);

    Route::get('/pergerakan', [PimpinanController::class, 'pergerakanIndex']);
    Route::put('/pergerakan/{id}/decision', [PimpinanController::class, 'pergerakanDecision']);

    Route::get('/pengajuan', [PimpinanController::class, 'pengajuanIndex']);
    Route::put('/pengajuan/{id}/decision', [PimpinanController::class, 'pengajuanDecision']);

    Route::get('/laporan', [PimpinanController::class, 'laporanIndex']);

    Route::get('/evaluasi', [PimpinanController::class, 'evaluasiIndex']);
    Route::post('/evaluasi', [PimpinanController::class, 'evaluasiStore']);
    Route::put('/evaluasi/{id}', [PimpinanController::class, 'evaluasiUpdate']);
    Route::delete('/evaluasi/{id}', [PimpinanController::class, 'evaluasiDestroy']);

    Route::get('/divisions', [PimpinanController::class, 'divisionsIndex']);
    Route::post('/divisions', [PimpinanController::class, 'divisionsStore']);
    Route::put('/divisions/{id}', [PimpinanController::class, 'divisionsUpdate']);
    Route::delete('/divisions/{id}', [PimpinanController::class, 'divisionsDestroy']);

    Route::get('/roles', [PimpinanController::class, 'rolesIndex']);
    Route::post('/roles', [PimpinanController::class, 'rolesStore']);
    Route::delete('/roles/{id}', [PimpinanController::class, 'rolesDestroy']);

    Route::get('/pengaturan', [PimpinanController::class, 'settingsShow']);
    Route::put('/pengaturan', [PimpinanController::class, 'settingsUpdate']);
});
