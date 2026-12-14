<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\Attendance;
use App\Models\DailyMovement;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Services\WorkScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PicController extends Controller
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

    public function approvals(Request $request): JsonResponse
    {
        $pic = $this->resolveUser($request);
        if (!$pic) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $bimbingan = User::where('pic_id', $pic->id)
            ->orderBy('name')
            ->get()
            ->map(fn ($u) => AuthController::serializeUser($u));

        $bimbinganIds = $bimbingan->pluck('id')->all();
        $isPic = count($bimbinganIds) > 0;

        $pengajuan = [];
        $wfaRequests = [];
        $pergerakan = [];

        if ($isPic) {
            $pengajuan = LeaveRequest::with('user')
                ->where(function ($q) use ($pic, $bimbinganIds) {
                    $q->whereIn('user_id', $bimbinganIds)
                        ->orWhere('pic_id', $pic->id);
                })
                ->orderByDesc('id')
                ->get()
                ->map(fn ($l) => [
                    'id' => $l->id,
                    'user_id' => $l->user_id,
                    'name' => $l->user?->name ?? 'Anggota Tim',
                    'divisi' => $l->user?->divisi ?? '—',
                    'jabatan' => $l->user?->jabatan ?? '—',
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
                    'pic_note' => $l->pic_note,
                    'created_at' => $l->created_at?->toDateString(),
                ]);

            $wfaRequests = Attendance::with('user')
                ->whereIn('user_id', $bimbinganIds)
                ->where(function ($q) {
                    $q->whereNotNull('wfa_status')
                        ->orWhere(function ($sub) {
                            $sub->where('tipe', 'WFO')->where('pulang_tipe', 'WFA');
                        });
                })
                ->orderByDesc('tanggal')
                ->orderByDesc('id')
                ->get()
                ->map(fn ($r) => [
                    'id' => $r->id,
                    'user_id' => $r->user_id,
                    'name' => $r->user?->name ?? 'Anggota Tim',
                    'divisi' => $r->user?->divisi ?? '—',
                    'jabatan' => $r->user?->jabatan ?? '—',
                    'tanggal' => $r->tanggal,
                    'masuk' => $r->masuk ?? '—',
                    'keluar' => $r->keluar ?? '—',
                    'wfa_jam_request' => $r->wfa_jam_request ?? $r->keluar ?? '—',
                    'wfa_alasan' => $r->wfa_alasan ?? '—',
                    'wfa_status' => $r->wfa_status ?? 'Menunggu Persetujuan',
                    'wfa_catatan_penolakan' => $r->wfa_catatan_penolakan,
                    'wfa_approved_by' => $r->wfa_approved_by,
                    'status_pulang' => $r->status_pulang,
                ]);

            $pergerakan = DailyMovement::with('user')
                ->whereIn('user_id', $bimbinganIds)
                ->orderByDesc('tanggal')
                ->orderByDesc('id')
                ->get()
                ->map(function ($m) {
                    $base = DailyMovementController::serializeMovement($m);
                    $base['name'] = $m->user?->name ?? 'Anggota Tim';
                    $base['divisi'] = $m->user?->divisi ?? '—';
                    $base['jabatan'] = $m->user?->jabatan ?? '—';
                    return $base;
                });
        }

        return response()->json([
            'is_pic' => $isPic,
            'anak_bimbingan' => $bimbingan,
            'pengajuan' => $pengajuan,
            'wfa_requests' => $wfaRequests,
            'pergerakan' => $pergerakan,
        ]);
    }

    public function decidePengajuan(Request $request, int $id): JsonResponse
    {
        $pic = $this->resolveUser($request);
        if (!$pic) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $leave = LeaveRequest::with('user')->findOrFail($id);
        $belongsToPic = (int) $leave->pic_id === (int) $pic->id
            || (int) ($leave->user?->pic_id ?? 0) === (int) $pic->id;

        if (!$belongsToPic) {
            return response()->json(['message' => 'Anda bukan PIC untuk anggota tim ini.'], 403);
        }

        if (!in_array($leave->status, ['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'], true)) {
            return response()->json(['message' => 'Pengajuan ini sudah diproses.'], 422);
        }

        $data = $request->validate([
            'status' => ['required', 'in:Disetujui,Ditolak'],
            'alasan_penolakan' => ['nullable', 'string'],
            'pic_note' => ['nullable', 'string', 'max:500'],
        ]);

        if ($data['status'] === 'Ditolak' && trim((string) ($data['alasan_penolakan'] ?? '')) === '') {
            return response()->json(['message' => 'Alasan penolakan wajib diisi.'], 422);
        }

        $leave->pic_id = $pic->id;
        $leave->pic_note = trim((string) ($data['pic_note'] ?? '')) ?: "Diproses oleh PIC ({$pic->name})";
        $leave->pic_decided_at = now();
        $leave->status = $data['status'];
        $leave->alasan_penolakan = $data['status'] === 'Ditolak' ? trim((string) $data['alasan_penolakan']) : null;
        $leave->save();

        AppNotification::create([
            'target_role' => 'Tim',
            'user_id' => $leave->user_id,
            'tipe' => 'pengajuan',
            'judul' => "Pengajuan {$leave->jenis} {$leave->status} oleh PIC",
            'pesan' => "Pengajuan {$leave->jenis} ({$leave->tanggal_mulai} s.d. {$leave->tanggal_selesai}) {$leave->status} oleh PIC ({$pic->name}).",
            'detail' => $leave->status === 'Disetujui'
                ? "Disetujui oleh PIC {$pic->name}."
                : "Alasan penolakan: {$leave->alasan_penolakan}",
            'target_link' => 'Pengajuan',
            'is_read' => false,
        ]);

        return response()->json([
            'message' => "Pengajuan berhasil {$leave->status} oleh PIC.",
            'status' => $leave->status,
            'alasan_penolakan' => $leave->alasan_penolakan,
        ]);
    }

    public function decideWfa(Request $request, int $id): JsonResponse
    {
        $pic = $this->resolveUser($request);
        if (!$pic) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $att = Attendance::with('user')->findOrFail($id);
        if ((int) ($att->user?->pic_id ?? 0) !== (int) $pic->id) {
            return response()->json(['message' => 'Anda bukan PIC untuk anggota tim ini.'], 403);
        }

        $data = $request->validate([
            'status' => ['required', 'in:WFA Disetujui,WFA Ditolak'],
            'catatan_penolakan' => ['nullable', 'string', 'max:1000'],
        ]);

        if ($data['status'] === 'WFA Ditolak' && trim((string) ($data['catatan_penolakan'] ?? '')) === '') {
            return response()->json(['message' => 'Catatan penolakan wajib diisi.'], 422);
        }

        $att->wfa_status = $data['status'];
        $att->wfa_approved_by = "{$pic->name} (PIC)";

        if ($data['status'] === 'WFA Disetujui') {
            $att->wfa_catatan_penolakan = null;
            $jamPulang = $att->wfa_jam_request ?: now()->format('H:i');
            $att->keluar = $jamPulang;
            $att->pulang_tipe = 'WFA';
            $schedule = WorkScheduleService::resolveFor($att->user, $att->tanggal);
            $att->status_pulang = WorkScheduleService::evaluateClockOut($jamPulang, $schedule);
        } else {
            $att->wfa_catatan_penolakan = trim((string) $data['catatan_penolakan']);
            $att->keluar = null;
            $att->status_pulang = null;
        }
        $att->save();

        AppNotification::create([
            'target_role' => 'Tim',
            'user_id' => $att->user_id,
            'tipe' => 'wfa',
            'judul' => $att->wfa_status === 'WFA Disetujui' ? 'Absen Pulang WFA Disetujui PIC' : 'Absen Pulang WFA Ditolak PIC',
            'pesan' => $att->wfa_status === 'WFA Disetujui'
                ? "Pengajuan pulang WFA tanggal {$att->tanggal} disetujui oleh PIC ({$pic->name})."
                : "Pengajuan pulang WFA tanggal {$att->tanggal} ditolak oleh PIC ({$pic->name}).",
            'detail' => $att->wfa_status === 'WFA Disetujui'
                ? "Disetujui oleh {$att->wfa_approved_by}."
                : "Catatan penolakan: {$att->wfa_catatan_penolakan}",
            'target_link' => 'Absensi',
            'is_read' => false,
        ]);

        return response()->json([
            'message' => "Keputusan pulang WFA ({$att->wfa_status}) disimpan oleh PIC.",
            'wfa_status' => $att->wfa_status,
            'keluar' => $att->keluar,
            'status_pulang' => $att->status_pulang,
        ]);
    }

    public function decidePergerakan(Request $request, int $id): JsonResponse
    {
        $pic = $this->resolveUser($request);
        if (!$pic) {
            return response()->json(['message' => 'User tidak ditemukan.'], 401);
        }

        $movement = DailyMovement::with('user')->findOrFail($id);
        if ((int) ($movement->user?->pic_id ?? 0) !== (int) $pic->id) {
            return response()->json(['message' => 'Anda bukan PIC untuk anggota tim ini.'], 403);
        }

        $data = $request->validate([
            'approval_status' => ['required', 'in:Disetujui,Ditolak'],
            'approval_note' => ['nullable', 'string', 'max:1000'],
        ]);

        if ($data['approval_status'] === 'Ditolak' && trim((string) ($data['approval_note'] ?? '')) === '') {
            return response()->json(['message' => 'Catatan penolakan wajib diisi.'], 422);
        }

        $movement->approval_status = $data['approval_status'];
        $movement->approval_note = trim((string) ($data['approval_note'] ?? '')) ?: null;
        $movement->approved_by = "{$pic->name} (PIC)";
        $movement->approved_at = now();
        $movement->save();

        AppNotification::create([
            'target_role' => 'Tim',
            'user_id' => $movement->user_id,
            'tipe' => 'aktivitas',
            'judul' => "Pergerakan Melebihi Estimasi {$movement->approval_status} PIC",
            'pesan' => "Aktivitas tanggal {$movement->tanggal} telah {$movement->approval_status} oleh PIC ({$pic->name}).",
            'detail' => $movement->approval_note ?: ($movement->alasan_terlambat ?? ''),
            'target_link' => 'Pergerakan Harian',
            'is_read' => false,
        ]);

        return response()->json([
            'message' => "Pergerakan berhasil {$movement->approval_status} oleh PIC.",
            'approval_status' => $movement->approval_status,
            'approval_note' => $movement->approval_note,
            'approved_by' => $movement->approved_by,
        ]);
    }
}
