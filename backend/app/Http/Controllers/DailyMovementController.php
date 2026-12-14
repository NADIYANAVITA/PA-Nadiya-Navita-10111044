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
            'approval_status' => $m->approval_status ?? ($melebihiEstimasi ? 'Menunggu' : null),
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

        $movement = DailyMovement::create([
            'user_id' => $user->id,
            'tanggal' => $data['tanggal'],
            'jenis' => $data['jenis'],
            'jam_mulai' => $data['jam_mulai'],
            'jam_selesai' => $data['jam_selesai'],
            'jam_kembali' => null,
            'tujuan_alasan' => trim($data['tujuan_alasan']),
            'status' => $data['jenis'] === 'izin_keluar' ? 'Di Luar Kantor' : 'Berlangsung',
            'foto_bukti' => $data['foto_bukti'] ?? null,
        ]);

        return response()->json([
            'message' => 'Pergerakan harian berhasil dicatat.',
            'movement' => self::serializeMovement($movement),
        ], 201);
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
        $movement->approval_status = $melebihiEstimasi ? 'Menunggu' : null;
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
                ? 'Jam kembali tercatat. Karena melebihi estimasi, pengajuan diteruskan ke PIC/Pimpinan untuk di-ACC.'
                : 'Kembali ke kantor berhasil dicatat.',
            'movement' => self::serializeMovement($movement),
        ]);
    }
}
