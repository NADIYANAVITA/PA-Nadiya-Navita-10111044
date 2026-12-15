<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\DailyMovement;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DailyMovementController extends Controller
{
    private function resolveUser(Request $request): ?User
    {
        $token = $request->bearerToken();
        if ($token) {
            $byToken = User::where('api_token', $token)->first();
            if ($byToken) {
                return $byToken;
            }
        }

        $userId = $request->input('user_id') ?? $request->query('user_id');
        $email = $request->input('email') ?? $request->query('email');

        if ($userId) {
            $u = User::find((int) $userId);
            if ($u) {
                return $u;
            }
        }

        if ($email) {
            return User::where('email', $email)->first();
        }

        return null;
    }

    public static function serializeMovement(DailyMovement $m): array
    {
        $melebihiEstimasi = !empty($m->jam_kembali) && !empty($m->jam_selesai)
            && $m->jam_kembali !== '—' && $m->jam_selesai !== '—'
            && $m->jam_kembali > $m->jam_selesai;

        $approvalStatus = $m->approval_status;
        if (!$approvalStatus && ($m->jenis === 'izin_keluar' || $melebihiEstimasi)) {
            $approvalStatus = 'Menunggu';
        }

        return [
            'id' => $m->id,
            'user_id' => $m->user_id,
            'tanggal' => $m->tanggal,
            'jenis' => $m->jenis,
            'jam_mulai' => $m->jam_mulai ?? '—',
            'jam_selesai' => $m->jam_selesai ?? '—',
            'jam_kembali' => $m->jam_kembali ?? '—',
            'tujuan_alasan' => $m->tujuan_alasan,
            'alasan_terlambat' => $m->alasan_terlambat,
            'status' => $m->status,
            'melebihi_estimasi' => $melebihiEstimasi,
            'approval_status' => $approvalStatus,
            'approval_note' => $m->approval_note,
            'approved_by' => $m->approved_by,
            'foto_bukti' => $m->foto_bukti,
            'foto_kembali' => $m->foto_kembali,
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $items = DailyMovement::where('user_id', $user->id)
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get()
            ->map(fn (DailyMovement $m) => self::serializeMovement($m));

        return response()->json(['movements' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $data = $request->validate([
            'tanggal' => ['required', 'date'],
            'jenis' => ['required', 'in:izin_keluar,kunjungan_kerja'],
            'jam_mulai' => ['required', 'string', 'max:20'],
            'jam_selesai' => ['required', 'string', 'max:20'],
            'tujuan_alasan' => ['required', 'string', 'max:500'],
            'foto_bukti' => ['nullable', 'string'],
        ]);

        $isIzinKeluar = $data['jenis'] === 'izin_keluar';

        $movement = DailyMovement::create([
            'user_id' => $user->id,
            'tanggal' => $data['tanggal'],
            'jenis' => $data['jenis'],
            'jam_mulai' => $data['jam_mulai'],
            'jam_selesai' => $data['jam_selesai'],
            'jam_kembali' => null,
            'tujuan_alasan' => trim($data['tujuan_alasan']),
            'status' => $isIzinKeluar ? 'Di Luar Kantor' : 'Berlangsung',
            'approval_status' => $isIzinKeluar ? 'Menunggu' : null,
            'foto_bukti' => $data['foto_bukti'] ?? null,
        ]);

        if ($isIzinKeluar) {
            AppNotification::create([
                'target_role' => 'Pimpinan',
                'user_id' => $user->id,
                'tipe' => 'aktivitas',
                'judul' => 'Pengajuan Izin Keluar Baru',
                'pesan' => "{$user->name} mengajukan izin keluar ({$data['jam_mulai']}–{$data['jam_selesai']} WIB).",
                'detail' => "Alasan: {$movement->tujuan_alasan}",
                'target_link' => 'Pergerakan Harian',
                'is_read' => false,
            ]);

            if (!empty($user->pic_id)) {
                AppNotification::create([
                    'target_role' => 'Tim',
                    'user_id' => $user->pic_id,
                    'tipe' => 'aktivitas',
                    'judul' => 'Pengajuan Izin Keluar Tim Bimbingan',
                    'pesan' => "{$user->name} mengajukan izin keluar ({$data['jam_mulai']}–{$data['jam_selesai']} WIB).",
                    'detail' => "Alasan: {$movement->tujuan_alasan}",
                    'target_link' => 'Approval PIC',
                    'is_read' => false,
                ]);
            }
        }

        return response()->json([
            'message' => $isIzinKeluar
                ? 'Pengajuan izin keluar berhasil dicatat dan menunggu ACC Pimpinan/PIC.'
                : 'Pergerakan harian berhasil dicatat.',
            'movement' => self::serializeMovement($movement),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $movement = DailyMovement::where('id', $id)->where('user_id', $user->id)->first();
        if (!$movement) {
            return response()->json(['message' => 'Data pergerakan tidak ditemukan.'], 404);
        }

        if ($movement->status === 'Selesai') {
            return response()->json(['message' => 'Aktivitas yang sudah selesai tidak dapat diubah.'], 422);
        }

        $data = $request->validate([
            'tanggal' => ['required', 'date'],
            'jam_mulai' => ['required', 'string', 'max:20'],
            'jam_selesai' => ['required', 'string', 'max:20'],
            'tujuan_alasan' => ['required', 'string', 'max:500'],
            'foto_bukti' => ['nullable', 'string'],
        ]);

        $movement->tanggal = $data['tanggal'];
        $movement->jam_mulai = $data['jam_mulai'];
        $movement->jam_selesai = $data['jam_selesai'];
        $movement->tujuan_alasan = trim($data['tujuan_alasan']);
        if (array_key_exists('foto_bukti', $data) && $data['foto_bukti']) {
            $movement->foto_bukti = $data['foto_bukti'];
        }
        $movement->save();

        return response()->json([
            'message' => 'Data pergerakan berhasil diperbarui.',
            'movement' => self::serializeMovement($movement),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $movement = DailyMovement::where('id', $id)->where('user_id', $user->id)->first();
        if (!$movement) {
            return response()->json(['message' => 'Data pergerakan tidak ditemukan.'], 404);
        }

        if ($movement->status === 'Selesai') {
            return response()->json(['message' => 'Aktivitas yang sudah selesai tidak dapat dihapus.'], 422);
        }

        $movement->delete();

        return response()->json(['message' => 'Data pergerakan berhasil dihapus.']);
    }

    public function markReturned(Request $request, int $id): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $movement = DailyMovement::where('id', $id)->where('user_id', $user->id)->first();
        if (!$movement) {
            return response()->json(['message' => 'Data pergerakan tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'jam_kembali' => ['nullable', 'string', 'max:20'],
            'foto_kembali' => ['nullable', 'string'],
            'alasan_terlambat' => ['nullable', 'string', 'max:1000'],
        ]);

        $jamKembali = trim((string) ($data['jam_kembali'] ?? '')) ?: now()->format('H:i');
        $estimasi = trim((string) ($movement->jam_selesai ?? ''));
        $melebihiEstimasi = $estimasi !== '' && $estimasi !== '—' && $jamKembali > $estimasi;
        $alasanTerlambat = trim((string) ($data['alasan_terlambat'] ?? ''));

        if ($melebihiEstimasi && $alasanTerlambat === '') {
            return response()->json([
                'message' => "Waktu kembali ({$jamKembali}) melebihi estimasi ({$estimasi}). Alasan wajib diisi.",
            ], 422);
        }

        $movement->jam_kembali = $jamKembali;
        $movement->foto_kembali = $data['foto_kembali'] ?? $movement->foto_kembali;
        $movement->status = 'Selesai';
        $movement->alasan_terlambat = $melebihiEstimasi ? $alasanTerlambat : null;
        if ($melebihiEstimasi) {
            $movement->approval_status = 'Menunggu';
        }
        $movement->save();

        if ($melebihiEstimasi) {
            AppNotification::create([
                'target_role' => 'Pimpinan',
                'user_id' => $user->id,
                'tipe' => 'aktivitas',
                'judul' => 'Pergerakan Harian Melebihi Estimasi',
                'pesan' => "{$user->name} kembali pukul {$jamKembali} WIB (estimasi {$estimasi} WIB). Butuh ACC Pimpinan/PIC.",
                'detail' => "Alasan keterlambatan: {$alasanTerlambat}",
                'target_link' => 'Pergerakan Harian',
                'is_read' => false,
            ]);

            if (!empty($user->pic_id)) {
                AppNotification::create([
                    'target_role' => 'Tim',
                    'user_id' => $user->pic_id,
                    'tipe' => 'aktivitas',
                    'judul' => 'Pergerakan Tim Melebihi Estimasi',
                    'pesan' => "{$user->name} kembali pukul {$jamKembali} WIB (estimasi {$estimasi} WIB). Butuh ACC PIC/Pimpinan.",
                    'detail' => "Alasan keterlambatan: {$alasanTerlambat}",
                    'target_link' => 'Approval PIC',
                    'is_read' => false,
                ]);
            }
        }

        return response()->json([
            'message' => $melebihiEstimasi
                ? 'Jam kembali tercatat. Karena melebihi estimasi, butuh ACC PIC/Pimpinan.'
                : 'Kembali ke kantor berhasil dicatat.',
            'movement' => self::serializeMovement($movement),
        ]);
    }
}
