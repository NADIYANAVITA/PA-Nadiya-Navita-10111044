<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\LeaveRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PengajuanController extends Controller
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

    private function serializeLeave(LeaveRequest $l): array
    {
        return [
            'id' => $l->id,
            'user_id' => $l->user_id,
            'pic_id' => $l->pic_id,
            'pic_note' => $l->pic_note,
            'jenis' => $l->jenis,
            'tanggal_mulai' => $l->tanggal_mulai,
            'tanggal_selesai' => $l->tanggal_selesai,
            'jam_mulai' => $l->jam_mulai,
            'jam_selesai' => $l->jam_selesai,
            'alasan' => $l->alasan,
            'dokumen' => $l->dokumen_nama ? [
                'name' => $l->dokumen_nama,
                'size' => $l->dokumen_size,
                'type' => $l->dokumen_type,
                'dataUrl' => $l->dokumen_data,
            ] : null,
            'status' => $l->status,
            'alasan_penolakan' => $l->alasan_penolakan,
            'created_at' => $l->created_at?->toDateString(),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $items = LeaveRequest::where('user_id', $user->id)
            ->orderByDesc('id')
            ->get()
            ->map(fn (LeaveRequest $l) => $this->serializeLeave($l));

        return response()->json(['requests' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $data = $request->validate([
            'jenis' => ['required', 'in:Cuti,Izin,Sakit'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after_or_equal:tanggal_mulai'],
            'jam_mulai' => ['nullable', 'string', 'max:10'],
            'jam_selesai' => ['nullable', 'string', 'max:10'],
            'alasan' => ['required', 'string', 'max:2000'],
            'dokumen' => ['nullable', 'array'],
            'dokumen.name' => ['nullable', 'string', 'max:255'],
            'dokumen.size' => ['nullable', 'string', 'max:50'],
            'dokumen.type' => ['nullable', 'string', 'max:120'],
            'dokumen.dataUrl' => ['nullable', 'string'],
        ]);

        $dok = $data['dokumen'] ?? null;

        $leave = LeaveRequest::create([
            'user_id' => $user->id,
            'pic_id' => $user->pic_id ?? null,
            'jenis' => $data['jenis'],
            'tanggal_mulai' => $data['tanggal_mulai'],
            'tanggal_selesai' => $data['tanggal_selesai'],
            'jam_mulai' => $data['jam_mulai'] ?? null,
            'jam_selesai' => $data['jam_selesai'] ?? null,
            'alasan' => trim($data['alasan']),
            'dokumen_nama' => $dok['name'] ?? null,
            'dokumen_size' => $dok['size'] ?? null,
            'dokumen_type' => $dok['type'] ?? null,
            'dokumen_data' => $dok['dataUrl'] ?? null,
            'status' => 'Menunggu',
            'alasan_penolakan' => null,
        ]);

        // Kirim notifikasi ke Pimpinan
        AppNotification::create([
            'target_role' => 'Pimpinan',
            'user_id' => $user->id,
            'tipe' => 'pengajuan',
            'judul' => "Pengajuan {$leave->jenis} Baru",
            'pesan' => "{$user->name} mengajukan {$leave->jenis} ({$leave->tanggal_mulai} s.d. {$leave->tanggal_selesai}).",
            'detail' => "Alasan: {$leave->alasan}",
            'target_link' => 'Pengajuan',
            'is_read' => false,
        ]);

        // Jika memiliki PIC Tim, kirim notifikasi juga ke PIC terkait agar bisa di-ACC oleh PIC atau Pimpinan
        if (!empty($user->pic_id)) {
            AppNotification::create([
                'target_role' => 'Tim',
                'user_id' => $user->pic_id,
                'tipe' => 'pengajuan',
                'judul' => "Pengajuan {$leave->jenis} Baru (Tim Bimbingan)",
                'pesan' => "{$user->name} mengajukan {$leave->jenis} ({$leave->tanggal_mulai} s.d. {$leave->tanggal_selesai}).",
                'detail' => "Alasan: {$leave->alasan}",
                'target_link' => 'Approval PIC',
                'is_read' => false,
            ]);
        }

        return response()->json([
            'message' => 'Pengajuan berhasil dikirim dan menunggu persetujuan PIC/Pimpinan.',
            'request' => $this->serializeLeave($leave),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $leave = LeaveRequest::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$leave) {
            return response()->json(['message' => 'Pengajuan tidak ditemukan.'], 404);
        }

        if (!in_array($leave->status, ['Menunggu', 'Menunggu PIC'], true)) {
            return response()->json([
                'message' => 'Pengajuan yang sudah diproses tidak dapat diubah.'
            ], 422);
        }

        $data = $request->validate([
            'jenis' => ['required', 'in:Cuti,Izin,Sakit'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after_or_equal:tanggal_mulai'],
            'jam_mulai' => ['nullable', 'string', 'max:10'],
            'jam_selesai' => ['nullable', 'string', 'max:10'],
            'alasan' => ['required', 'string', 'max:2000'],
            'dokumen' => ['nullable', 'array'],
            'dokumen.name' => ['nullable', 'string', 'max:255'],
            'dokumen.size' => ['nullable', 'string', 'max:50'],
            'dokumen.type' => ['nullable', 'string', 'max:120'],
            'dokumen.dataUrl' => ['nullable', 'string'],
            'remove_dokumen' => ['nullable', 'boolean'],
        ]);

        $leave->jenis = $data['jenis'];
        $leave->tanggal_mulai = $data['tanggal_mulai'];
        $leave->tanggal_selesai = $data['tanggal_selesai'];
        $leave->jam_mulai = $data['jam_mulai'] ?? null;
        $leave->jam_selesai = $data['jam_selesai'] ?? null;
        $leave->alasan = trim($data['alasan']);

        if (!empty($data['remove_dokumen'])) {
            $leave->dokumen_nama = null;
            $leave->dokumen_size = null;
            $leave->dokumen_type = null;
            $leave->dokumen_data = null;
        } elseif (!empty($data['dokumen'])) {
            $dok = $data['dokumen'];
            $leave->dokumen_nama = $dok['name'] ?? $leave->dokumen_nama;
            $leave->dokumen_size = $dok['size'] ?? $leave->dokumen_size;
            $leave->dokumen_type = $dok['type'] ?? $leave->dokumen_type;
            $leave->dokumen_data = $dok['dataUrl'] ?? $leave->dokumen_data;
        }

        $leave->save();

        return response()->json([
            'message' => 'Pengajuan berhasil diperbarui.',
            'request' => $this->serializeLeave($leave),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (!$user) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $leave = LeaveRequest::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$leave) {
            return response()->json(['message' => 'Pengajuan tidak ditemukan.'], 404);
        }

        if (!in_array($leave->status, ['Menunggu', 'Menunggu PIC'], true)) {
            return response()->json([
                'message' => 'Pengajuan yang sudah diproses tidak dapat dibatalkan/dihapus.'
            ], 422);
        }

        $leave->delete();

        return response()->json([
            'message' => 'Pengajuan berhasil dibatalkan dan dihapus.',
        ]);
    }
}
