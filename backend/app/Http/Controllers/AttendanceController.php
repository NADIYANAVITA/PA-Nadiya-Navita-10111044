<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\Attendance;
use App\Models\User;
use App\Services\WorkScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    private function resolveUser(?int $userId, ?string $email): ?User
    {
        if ($userId) {
            $user = User::find($userId);
            if ($user) return $user;
        }
        if ($email) {
            $user = User::where('email', $email)->first();
            if ($user) return $user;
        }
        return User::first();
    }

    private function serializeRecord(Attendance $row): array
    {
        return [
            'id' => $row->id,
            'tanggal' => $row->tanggal,
            'masuk' => $row->masuk ?? '—',
            'keluar' => $row->keluar ?? '—',
            'tipe' => $row->tipe,
            'metode' => $row->metode ?? '—',
            'metode_keluar' => $row->metode_keluar,
            'metodeKeluar' => $row->metode_keluar,
            'pulang_tipe' => $row->pulang_tipe,
            'pulangTipe' => $row->pulang_tipe,
            'wfa_alasan' => $row->wfa_alasan,
            'wfaAlasan' => $row->wfa_alasan,
            'wfa_jam_request' => $row->wfa_jam_request,
            'wfaJamRequest' => $row->wfa_jam_request,
            'wfa_status' => $row->wfa_status,
            'wfaStatus' => $row->wfa_status,
            'wfa_catatan_penolakan' => $row->wfa_catatan_penolakan,
            'wfaCatatanPenolakan' => $row->wfa_catatan_penolakan,
            'wfa_approved_by' => $row->wfa_approved_by,
            'qr_code' => $row->qr_code,
            'lokasi' => $row->lokasi ?? '—',
            'status' => $row->status,
            'status_pulang' => $row->status_pulang,
            'statusPulang' => $row->status_pulang,
            'keterlambatan_alasan' => $row->keterlambatan_alasan,
            'foto' => $row->foto,
            'fotoKeluar' => $row->foto_keluar,
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $this->resolveUser(
            $request->integer('user_id') ?: null,
            $request->string('email')->toString() ?: null
        );

        $todayDate = now()->toDateString();
        $schedule = WorkScheduleService::resolveFor($user, $todayDate);

        if (!$user) {
            return response()->json([
                'today' => null,
                'records' => [],
                'schedule' => $schedule,
                'summary' => [
                    'total_hadir' => 0,
                    'total_tepat_waktu' => 0,
                    'total_terlambat' => 0,
                    'total_catatan' => 0,
                ],
            ]);
        }

        $rows = Attendance::where('user_id', $user->id)
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get();

        $todayRow = $rows->firstWhere('tanggal', $todayDate);

        $today = $todayRow ? $this->serializeRecord($todayRow) : null;
        if ($today && $today['keluar'] === '—') {
            $today['keluar'] = null;
        }

        return response()->json([
            'today' => $today,
            'schedule' => $schedule,
            'records' => $rows->map(fn (Attendance $r) => $this->serializeRecord($r))->values(),
            'summary' => [
                'total_hadir' => $rows->whereIn('tipe', ['WFO', 'WFA'])->count(),
                'total_tepat_waktu' => $rows->where('status', 'Tepat Waktu')->count(),
                'total_terlambat' => $rows->where('status', 'Terlambat')->count(),
                'total_catatan' => $rows->count(),
            ],
        ]);
    }

    public function clockIn(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['nullable', 'integer'],
            'email' => ['nullable', 'email'],
            'tipe' => ['required', 'in:WFO,WFA'],
            'metode' => ['required', 'in:Selfie,QR'],
            'lokasi' => ['nullable', 'string', 'max:255'],
            'qr_code' => ['nullable', 'string', 'max:255'],
            'foto' => ['nullable', 'string'],
            'keterlambatan_alasan' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $this->resolveUser($data['user_id'] ?? null, $data['email'] ?? null);
        if (!$user) {
            return response()->json(['message' => 'Pengguna tidak ditemukan.'], 404);
        }

        if (($data['metode'] ?? '') === 'QR' && !empty($data['qr_code']) && str_starts_with($data['qr_code'], 'SIHADIR-QR|')) {
            $parts = explode('|', $data['qr_code']);
            $qrUserId = $parts[1] ?? '';
            if ($qrUserId !== '' && (int) $qrUserId !== (int) $user->id) {
                return response()->json(['message' => 'QR Code ini milik akun lain. Gunakan QR Code akun Anda sendiri.'], 422);
            }
        }

        $todayDate = now()->toDateString();
        $existing = Attendance::where('user_id', $user->id)
            ->where('tanggal', $todayDate)
            ->first();

        if ($existing && $existing->masuk) {
            return response()->json(['message' => 'Anda sudah melakukan absen masuk hari ini.'], 422);
        }

        $schedule = WorkScheduleService::resolveFor($user, $todayDate);
        $jamMasuk = now()->format('H:i');
        $status = WorkScheduleService::evaluateClockIn($jamMasuk, $schedule);

        $record = Attendance::create([
            'user_id' => $user->id,
            'tanggal' => $todayDate,
            'masuk' => $jamMasuk,
            'keluar' => null,
            'tipe' => $data['tipe'],
            'metode' => $data['metode'],
            'qr_code' => $data['qr_code'] ?? null,
            'lokasi' => $data['lokasi'] ?? 'Lokasi tidak tersedia',
            'status' => $status,
            'keterlambatan_alasan' => $data['keterlambatan_alasan'] ?? null,
            'foto' => $data['foto'] ?? null,
        ]);

        $todaySerialized = $this->serializeRecord($record);
        $todaySerialized['keluar'] = null;

        return response()->json([
            'message' => 'Absen masuk berhasil disimpan.',
            'schedule' => $schedule,
            'today' => $todaySerialized,
            'record' => $this->serializeRecord($record),
        ], 201);
    }

    public function clockOut(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['nullable', 'integer'],
            'email' => ['nullable', 'email'],
            'metode' => ['required', 'in:Selfie,QR'],
            'pulang_tipe' => ['nullable', 'in:WFO,WFA'],
            'wfa_alasan' => ['nullable', 'string', 'max:1000'],
            'qr_code' => ['nullable', 'string', 'max:255'],
            'foto' => ['nullable', 'string'],
        ]);

        $user = $this->resolveUser($data['user_id'] ?? null, $data['email'] ?? null);
        if (!$user) {
            return response()->json(['message' => 'Pengguna tidak ditemukan.'], 404);
        }

        if (($data['metode'] ?? '') === 'QR' && !empty($data['qr_code']) && str_starts_with($data['qr_code'], 'SIHADIR-QR|')) {
            $parts = explode('|', $data['qr_code']);
            $qrUserId = $parts[1] ?? '';
            if ($qrUserId !== '' && (int) $qrUserId !== (int) $user->id) {
                return response()->json(['message' => 'QR Code ini milik akun lain. Gunakan QR Code akun Anda sendiri.'], 422);
            }
        }

        $todayDate = now()->toDateString();
        $record = Attendance::where('user_id', $user->id)
            ->where('tanggal', $todayDate)
            ->first();

        if (!$record || !$record->masuk) {
            return response()->json(['message' => 'Belum ada absen masuk hari ini.'], 422);
        }

        if ($record->keluar) {
            return response()->json(['message' => 'Anda sudah melakukan absen pulang hari ini.'], 422);
        }

        $pulangTipe = $data['pulang_tipe'] ?? ($record->tipe === 'WFA' ? 'WFA' : 'WFO');
        $schedule = WorkScheduleService::resolveFor($user, $todayDate);
        $jamSekarang = now()->format('H:i');

        // Jika pagi WFO dan pulang memilih WFA -> wajib alasan dan status Menunggu Persetujuan
        if ($record->tipe === 'WFO' && $pulangTipe === 'WFA') {
            if ($record->wfa_status === 'Menunggu Persetujuan') {
                return response()->json([
                    'message' => 'Permintaan absen pulang WFA Anda masih menunggu persetujuan pimpinan.',
                ], 422);
            }
            if ($record->wfa_status === 'WFA Ditolak') {
                return response()->json([
                    'message' => 'Pengajuan pulang WFA sebelumnya ditolak. Silakan lakukan absen pulang WFO.',
                ], 422);
            }

            $alasan = trim((string) ($data['wfa_alasan'] ?? ''));
            if ($alasan === '') {
                return response()->json([
                    'message' => 'Alasan pulang WFA wajib diisi dan tidak boleh kosong.',
                ], 422);
            }

            $record->pulang_tipe = 'WFA';
            $record->metode_keluar = $data['metode'];
            $record->wfa_alasan = $alasan;
            $record->wfa_jam_request = $jamSekarang;
            $record->wfa_status = 'Menunggu Persetujuan';
            $record->wfa_catatan_penolakan = null;
            if (!empty($data['foto'])) {
                $record->foto_keluar = $data['foto'];
            }
            $record->save();

            // Notifikasi ke Pimpinan & Direktur Pemasaran
            foreach (['Pimpinan', 'Direktur Pemasaran'] as $targetRole) {
                if ($targetRole === 'Direktur Pemasaran' && !str_contains(strtolower((string) $user->divisi), 'marketing') && !str_contains(strtolower((string) $user->divisi), 'pemasaran')) {
                    continue;
                }
                AppNotification::create([
                    'target_role' => $targetRole,
                    'user_id' => $user->id,
                    'tipe' => 'wfa',
                    'judul' => 'Pengajuan Absen Pulang WFA',
                    'pesan' => "{$user->name} mengajukan absen pulang WFA pukul {$jamSekarang} WIB.",
                    'detail' => "Alasan WFA: {$alasan} (Masuk WFO: {$record->masuk} WIB)",
                    'target_link' => 'Persetujuan WFA',
                    'is_read' => false,
                ]);
            }

            $todaySerialized = $this->serializeRecord($record);
            $todaySerialized['keluar'] = null;

            return response()->json([
                'message' => 'Permintaan absen pulang WFA terkirim dan menunggu persetujuan pimpinan.',
                'schedule' => $schedule,
                'today' => $todaySerialized,
                'record' => $this->serializeRecord($record),
            ]);
        }

        // Absen pulang standar (WFO atau pagi memang WFA)
        $record->keluar = $jamSekarang;
        $record->metode_keluar = $data['metode'];
        $record->pulang_tipe = $pulangTipe;
        $record->status_pulang = WorkScheduleService::evaluateClockOut($jamSekarang, $schedule);
        if (!empty($data['foto'])) {
            $record->foto_keluar = $data['foto'];
        }
        $record->save();

        $todaySerialized = $this->serializeRecord($record);

        return response()->json([
            'message' => 'Absen pulang berhasil disimpan.',
            'schedule' => $schedule,
            'today' => $todaySerialized,
            'record' => $this->serializeRecord($record),
        ]);
    }
}
