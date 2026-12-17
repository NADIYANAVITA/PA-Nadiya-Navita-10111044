<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\AppSetting;
use App\Models\Attendance;
use App\Models\DailyMovement;
use App\Models\DailyReport;
use App\Models\Division;
use App\Models\Evaluation;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Services\WorkScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class PimpinanController extends Controller
{
    private function isMarketingDirector(?string $viewerRole): bool
    {
        return strtolower(trim((string) $viewerRole)) === 'direktur pemasaran';
    }

    private function scopedTeamUserIds(?string $viewerRole): array
    {
        $query = User::whereNotIn('role', ['Pimpinan', 'Direktur Utama', 'Direktur Pemasaran']);

        if ($this->isMarketingDirector($viewerRole)) {
            $query->where(function ($sub) {
                $sub->whereRaw('LOWER(divisi) LIKE ?', ['%marketing%'])
                    ->orWhereRaw('LOWER(divisi) LIKE ?', ['%pemasaran%']);
            });
        }

        return $query->pluck('id')->all();
    }

    private function ensureDefaultDivisions(): void
    {
        if (Division::count() > 0) {
            return;
        }
        $defaults = [
            ['name' => 'Developer', 'positions' => ['Leader', 'Anggota'], 'is_leadership' => false],
            ['name' => 'Marketing', 'positions' => ['Leader', 'Anggota'], 'is_leadership' => false],
            ['name' => 'Creative Design', 'positions' => ['Leader', 'Anggota'], 'is_leadership' => false],
            ['name' => 'Lainnya', 'positions' => ['PKL / Magang'], 'is_leadership' => false],
            ['name' => 'Pimpinan', 'positions' => ['Direktur Utama', 'Direktur Pemasaran'], 'is_leadership' => true],
        ];
        foreach ($defaults as $row) {
            Division::firstOrCreate(['name' => $row['name']], $row);
        }
    }

    public function dashboard(Request $request): JsonResponse
    {
        $viewerRole = $request->string('viewer_role')->toString();
        $userIds = $this->scopedTeamUserIds($viewerRole);
        $today = now()->toDateString();

        $teamCount = count($userIds);
        $todayAttendances = Attendance::with('user')
            ->whereIn('user_id', $userIds)
            ->where('tanggal', $today)
            ->get();
        $hadirToday = $todayAttendances->whereIn('tipe', ['WFO', 'WFA'])->count();
        $terlambatToday = $todayAttendances->where('status', 'Terlambat')->count();
        $pendingLeaves = LeaveRequest::whereIn('user_id', $userIds)->where('status', 'Menunggu')->count();
        $pendingWfa = Attendance::whereIn('user_id', $userIds)
        ->where(function ($q) {
            $q->where('wfa_status', 'Menunggu Persetujuan')
            ->orWhere('early_leave_status', 'Menunggu Persetujuan');
        })
        ->count();

        $recentLate = Attendance::with('user')
            ->whereIn('user_id', $userIds)
            ->where('status', 'Terlambat')
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->take(5)
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'name' => $a->user?->name ?? 'Karyawan',
                'divisi' => $a->user?->divisi ?? '—',
                'tanggal' => $a->tanggal,
                'masuk' => $a->masuk,
                'tipe' => $a->tipe,
                'alasan' => $a->keterlambatan_alasan ?? 'Tidak ada keterangan',
            ]);

        $recentActivities = [];
        foreach ($todayAttendances->take(4) as $att) {
            $recentActivities[] = [
                'tone' => $att->status === 'Terlambat' ? 'peach' : 'mint',
                'text' => ($att->user?->name ?? 'Anggota') . " absen masuk ({$att->tipe}) pukul {$att->masuk} WIB",
                'time' => "{$att->tanggal} · {$att->status}",
            ];
        }
        foreach (DailyMovement::with('user')->whereIn('user_id', $userIds)->orderByDesc('id')->take(3)->get() as $mv) {
            $recentActivities[] = [
                'tone' => 'lavender',
                'text' => ($mv->user?->name ?? 'Anggota') . ' — ' . ($mv->jenis === 'kunjungan_kerja' ? 'Kunjungan Kerja' : 'Izin Keluar') . ": {$mv->tujuan_alasan}",
                'time' => "{$mv->tanggal} · {$mv->status}",
            ];
        }

        return response()->json([
            'stats' => [
                'total_tim' => $teamCount,
                'hadir_hari_ini' => $hadirToday,
                'terlambat_hari_ini' => $terlambatToday,
                'pengajuan_menunggu' => $pendingLeaves,
                'wfa_menunggu' => $pendingWfa,
                'pergerakan_aktif' => $activeMovements,
            ],
            'recent_late' => $recentLate,
            'activities' => array_slice($recentActivities, 0, 5),
        ]);
    }

    
    public function teamIndex(Request $request): JsonResponse
    {
        $viewerRole = $request->string('viewer_role')->toString();
        $q = trim($request->string('q')->toString());

        $query = User::with('pic:id,name')
            ->whereNotIn('role', ['Pimpinan', 'Direktur Utama', 'Direktur Pemasaran'])
            ->orderBy('name');

        if ($this->isMarketingDirector($viewerRole)) {
            $query->where(function ($sub) {
                $sub->whereRaw('LOWER(divisi) LIKE ?', ['%marketing%'])
                    ->orWhereRaw('LOWER(divisi) LIKE ?', ['%pemasaran%']);
            });
        }

        if ($q !== '') {
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%")
                    ->orWhere('divisi', 'like', "%{$q}%")
                    ->orWhere('jabatan', 'like', "%{$q}%")
                    ->orWhere('nip', 'like', "%{$q}%");
            });
        }

        $members = $query->get()->map(function ($u) {
            return array_merge(
                AuthController::serializeUser($u),
                [
                    'pic_id' => $u->pic_id,
                    'pic_name' => $u->pic?->name,
                ]
            );
        });

        $picOptions = User::whereRaw('LOWER(role) = ?', ['tim'])
            ->whereRaw("LOWER(COALESCE(jabatan, '')) NOT LIKE ?", ['%pkl%'])
            ->whereRaw("LOWER(COALESCE(jabatan, '')) NOT LIKE ?", ['%magang%'])
            ->orderBy('name')
            ->get(['id', 'name', 'jabatan', 'divisi']);

        return response()->json([
            'members' => $members,
            'pic_options' => $picOptions,
        ]);
    }

    public function teamStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:100', 'unique:users,username'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'divisi' => ['required', 'string', 'max:100'],
            'jabatan' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:50'],
            'alamat' => ['nullable', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:50'],
            'bergabung_sejak' => ['nullable', 'string', 'max:50'],
            'asal_instansi' => ['nullable', 'string', 'max:255'],
            'role' => ['nullable', 'string', 'max:80'],
            'is_active' => ['nullable', 'boolean'],
            'pic_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $role = !empty($data['role']) ? trim($data['role']) : 'Tim';
        if (empty($data['role']) && strtolower($data['divisi']) === 'pimpinan') {
            $role = strtolower($data['jabatan']) === 'direktur pemasaran' ? 'Direktur Pemasaran' : 'Pimpinan';
        }

        $nipValue = !empty(trim((string) ($data['nip'] ?? '')))
            ? trim((string) $data['nip'])
            : ('TIM-' . now()->format('Y') . '-' . rand(100, 999));

        $member = User::create([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => $role,
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
            'pic_id' => !empty($data['pic_id']) ? (int) $data['pic_id'] : null,
            'divisi' => $data['divisi'],
            'jabatan' => $data['jabatan'],
            'phone' => $data['phone'] ?? null,
            'alamat' => $data['alamat'] ?? null,
            'nip' => $nipValue,
            'bergabung_sejak' => !empty(trim((string) ($data['bergabung_sejak'] ?? ''))) ? trim((string) $data['bergabung_sejak']) : now()->toDateString(),
            'asal_instansi' => !empty(trim((string) ($data['asal_instansi'] ?? ''))) ? trim((string) $data['asal_instansi']) : null,
        ]);

        return response()->json([
            'message' => 'Anggota tim berhasil ditambahkan.',
            'member' => AuthController::serializeUser($member),
        ], 201);
    }

    public function teamUpdate(Request $request, int $id): JsonResponse
    {
        $member = User::findOrFail($id);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:100', Rule::unique('users', 'username')->ignore($member->id)],
            'email' => ['required', 'email', Rule::unique('users', 'email')->ignore($member->id)],
            'password' => ['nullable', 'string', 'min:6'],
            'divisi' => ['required', 'string', 'max:100'],
            'jabatan' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:50'],
            'alamat' => ['nullable', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:50'],
            'bergabung_sejak' => ['nullable', 'string', 'max:50'],
            'asal_instansi' => ['nullable', 'string', 'max:255'],
            'role' => ['nullable', 'string', 'max:80'],
            'is_active' => ['nullable', 'boolean'],
            'pic_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $nipValue = !empty(trim((string) ($data['nip'] ?? '')))
            ? trim((string) $data['nip'])
            : ($member->nip ?: ('TIM-' . now()->format('Y') . '-' . rand(100, 999)));

        $member->fill([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'],
            'divisi' => $data['divisi'],
            'jabatan' => $data['jabatan'],
            'phone' => $data['phone'] ?? $member->phone,
            'alamat' => $data['alamat'] ?? $member->alamat,
            'nip' => $nipValue,
            'bergabung_sejak' => array_key_exists('bergabung_sejak', $data) ? ($data['bergabung_sejak'] ?: null) : $member->bergabung_sejak,
            'asal_instansi' => array_key_exists('asal_instansi', $data) ? ($data['asal_instansi'] ?: null) : $member->asal_instansi,
            'role' => !empty($data['role']) ? trim($data['role']) : $member->role,
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $member->is_active,
            'pic_id' => array_key_exists('pic_id', $data) ? ($data['pic_id'] ? (int) $data['pic_id'] : null) : $member->pic_id,
        ]);

        if (!empty($data['password'])) {
            $member->password = Hash::make($data['password']);
        }
        $member->save();

        return response()->json([
            'message' => 'Data anggota tim berhasil diperbarui.',
            'member' => AuthController::serializeUser($member),
        ]);
    }

    public function teamDestroy(int $id): JsonResponse
    {
        $member = User::findOrFail($id);
        $member->delete();

        return response()->json([
            'message' => 'Anggota tim berhasil dihapus.',
        ]);
    }

    public function teamUpdatePassword(Request $request, int $id): JsonResponse
    {
        $member = User::findOrFail($id);

        $data = $request->validate([
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $member->password = Hash::make($data['password']);
        $member->save();

        return response()->json([
            'message' => 'Password untuk ' . $member->name . ' berhasil diperbarui.',
        ]);
    }

    public function presensiIndex(Request $request): JsonResponse
    {
        $userIds = $this->scopedTeamUserIds($request->string('viewer_role')->toString());

        $records = Attendance::with('user')
            ->whereIn('user_id', $userIds)
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'user_id' => $r->user_id,
                'name' => $r->user?->name ?? 'Karyawan',
                'divisi' => $r->user?->divisi ?? '—',
                'jabatan' => $r->user?->jabatan ?? '—',
                'tanggal' => $r->tanggal,
                'masuk' => $r->masuk ?? '—',
                'keluar' => $r->keluar ?? '—',
                'tipe' => $r->tipe,
                'metode' => $r->metode ?? '—',
                'pulang_tipe' => $r->pulang_tipe,
                'wfa_alasan' => $r->wfa_alasan,
                'wfa_jam_request' => $r->wfa_jam_request,
                'wfa_status' => $r->wfa_status,
                'wfa_catatan_penolakan' => $r->wfa_catatan_penolakan,
                'lokasi' => $r->lokasi ?? '—',
                'status' => $r->status,
                'status_pulang' => $r->status_pulang,
                'keterlambatan_alasan' => $r->keterlambatan_alasan,
                'foto' => $r->foto,
                'foto_keluar' => $r->foto_keluar,
            ]);

        return response()->json(['records' => $records]);
    }

    
    public function wfaIndex(Request $request): JsonResponse
    {
        $userIds = $this->scopedTeamUserIds($request->string('viewer_role')->toString());

        $items = Attendance::with('user')
            ->whereIn('user_id', $userIds)
            ->where(function ($q) {
                $q->whereNotNull('wfa_status')
                    ->orWhere(function ($sub) {
                        $sub->where('tipe', 'WFO')
                            ->where('pulang_tipe', 'WFA');
                    })
                    ->orWhereNotNull('early_leave_status');
            })
            ->orderByRaw("
                CASE
                    WHEN wfa_status = 'Menunggu Persetujuan'
                        OR early_leave_status = 'Menunggu Persetujuan'
                    THEN 0
                    ELSE 1
                END
            ")
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get()
            ->map(function ($r) {
                $isEarlyLeave = !empty($r->early_leave_status);

                return [
                    'id' => $r->id,
                    'user_id' => $r->user_id,
                    'name' => $r->user?->name ?? 'Karyawan',
                    'divisi' => $r->user?->divisi ?? '—',
                    'jabatan' => $r->user?->jabatan ?? '—',
                    'tanggal' => $r->tanggal,
                    'masuk' => $r->masuk ?? '—',
                    'keluar' => $r->keluar ?? '—',
                    'tipe' => $r->tipe,

                    // Jenis pengajuan
                    'request_type' => $isEarlyLeave ? 'WFO_LEBIH_AWAL' : 'WFA',

                    // Data WFA
                    'pulang_tipe' => $r->pulang_tipe ?? 'WFA',
                    'wfa_jam_request' => $r->wfa_jam_request ?? $r->keluar ?? '—',
                    'wfa_alasan' => $r->wfa_alasan ?? '—',
                    'wfa_status' => $r->wfa_status,
                    'wfa_catatan_penolakan' => $r->wfa_catatan_penolakan,
                    'wfa_approved_by' => $r->wfa_approved_by,

                    // Data WFO pulang lebih awal
                    'early_leave_reason' => $r->early_leave_reason,
                    'early_leave_request_time' => $r->early_leave_request_time,
                    'early_leave_status' => $r->early_leave_status,
                    'early_leave_rejection_note' => $r->early_leave_rejection_note,
                    'early_leave_approved_by' => $r->early_leave_approved_by,

                    // Data umum agar frontend bisa membaca keduanya
                    'request_status' => $isEarlyLeave
                        ? $r->early_leave_status
                        : ($r->wfa_status ?? 'Menunggu Persetujuan'),

                    'request_reason' => $isEarlyLeave
                        ? $r->early_leave_reason
                        : $r->wfa_alasan,

                    'request_time' => $isEarlyLeave
                        ? $r->early_leave_request_time
                        : ($r->wfa_jam_request ?? $r->keluar),

                    'rejection_note' => $isEarlyLeave
                        ? $r->early_leave_rejection_note
                        : $r->wfa_catatan_penolakan,

                    'status_pulang' => $r->status_pulang,
                    'foto_keluar' => $r->foto_keluar,
                ];
            });

        return response()->json(['requests' => $items]);
    }

    
    public function wfaDecision(Request $request, int $id): JsonResponse
    {
        $att = Attendance::with('user')->findOrFail($id);

        $data = $request->validate([
            'status' => ['required', 'in:WFA Disetujui,WFA Ditolak'],
            'request_type' => ['nullable', 'in:WFA,WFO_LEBIH_AWAL'],
            'catatan_penolakan' => ['nullable', 'string', 'max:1000'],
            'approved_by' => ['nullable', 'string', 'max:120'],
        ]);

        $requestType = $data['request_type']
            ?? (!empty($att->early_leave_status) ? 'WFO_LEBIH_AWAL' : 'WFA');

        $isApproved = $data['status'] === 'WFA Disetujui';
        $rejectionNote = trim((string) ($data['catatan_penolakan'] ?? ''));
        $approvedBy = $data['approved_by'] ?? 'Pimpinan';

        if (!$isApproved && $rejectionNote === '') {
            return response()->json([
                'message' => 'Catatan penolakan wajib diisi.',
            ], 422);
        }

        // ==========================================
        // WFO PULANG LEBIH AWAL
        // ==========================================
        if ($requestType === 'WFO_LEBIH_AWAL') {
            if (!$att->early_leave_status) {
                return response()->json([
                    'message' => 'Pengajuan pulang WFO lebih awal tidak ditemukan.',
                ], 422);
            }

            if ($att->early_leave_status !== 'Menunggu Persetujuan') {
                return response()->json([
                    'message' => 'Pengajuan pulang WFO lebih awal sudah diproses.',
                ], 422);
            }

            $att->early_leave_status = $isApproved ? 'Disetujui' : 'Ditolak';
            $att->early_leave_approved_by = $approvedBy;

            if ($isApproved) {
                $att->early_leave_rejection_note = null;

                $jamPulang = $att->early_leave_request_time ?: now()->format('H:i');

                $att->keluar = $jamPulang;
                $att->pulang_tipe = 'WFO';

                $schedule = WorkScheduleService::resolveFor(
                    $att->user,
                    $att->tanggal
                );

                $att->status_pulang = WorkScheduleService::evaluateClockOut(
                    $jamPulang,
                    $schedule
                );
            } else {
                $att->early_leave_rejection_note = $rejectionNote;
                $att->keluar = null;
                $att->status_pulang = null;
            }

            $att->save();

            $judul = $isApproved
                ? 'Absen Pulang WFO Lebih Awal Disetujui'
                : 'Absen Pulang WFO Lebih Awal Ditolak';

            $pesan = $isApproved
                ? "Pengajuan pulang lebih awal tanggal {$att->tanggal} pukul {$att->keluar} WIB telah disetujui."
                : "Pengajuan pulang lebih awal tanggal {$att->tanggal} ditolak. Silakan lakukan absen pulang sesuai ketentuan.";

            $detail = $isApproved
                ? "Disetujui oleh {$approvedBy}. Alasan: {$att->early_leave_reason}"
                : "Ditolak oleh {$approvedBy}. Catatan: {$att->early_leave_rejection_note}";

            AppNotification::create([
                'target_role' => 'Tim',
                'user_id' => $att->user_id,
                'tipe' => 'wfa',
                'judul' => $judul,
                'pesan' => $pesan,
                'detail' => $detail,
                'target_link' => 'Absensi',
                'is_read' => false,
            ]);

            return response()->json([
                'message' => "Pengajuan pulang WFO lebih awal berhasil diproses ({$att->early_leave_status}).",
                'request_type' => 'WFO_LEBIH_AWAL',
                'request_status' => $att->early_leave_status,
                'early_leave_status' => $att->early_leave_status,
                'early_leave_rejection_note' => $att->early_leave_rejection_note,
                'keluar' => $att->keluar,
                'status_pulang' => $att->status_pulang,
            ]);
        }

    // ==========================================
    // WFA (ALUR LAMA TETAP DIPERTAHANKAN)
    // ==========================================
    $isLegacyWfaRequest =
        !$att->wfa_status &&
        $att->tipe === 'WFO' &&
        $att->pulang_tipe === 'WFA';

    if (!$att->wfa_status && !$isLegacyWfaRequest) {
        return response()->json([
            'message' => 'Pengajuan pulang WFA tidak ditemukan.',
        ], 422);
    }

    if (
        $att->wfa_status &&
        $att->wfa_status !== 'Menunggu Persetujuan'
    ) {
        return response()->json([
            'message' => 'Pengajuan pulang WFA sudah diproses.',
        ], 422);
    }

    $att->wfa_status = $data['status'];
    $att->wfa_approved_by = $approvedBy;

    if ($isApproved) {
        $att->wfa_catatan_penolakan = null;

        $jamPulang = $att->wfa_jam_request ?: now()->format('H:i');

        $att->keluar = $jamPulang;
        $att->pulang_tipe = 'WFA';

        $schedule = WorkScheduleService::resolveFor(
            $att->user,
            $att->tanggal
        );

        $att->status_pulang = WorkScheduleService::evaluateClockOut(
            $jamPulang,
            $schedule
        );
    } else {
        $att->wfa_catatan_penolakan = $rejectionNote;
        $att->keluar = null;
        $att->status_pulang = null;
    }

    $att->save();

    $judul = $isApproved
        ? 'Absen Pulang WFA Disetujui'
        : 'Absen Pulang WFA Ditolak';

    $pesan = $isApproved
        ? "Pengajuan pulang WFA tanggal {$att->tanggal} pukul {$att->keluar} WIB telah disetujui ({$att->status_pulang})."
        : "Pengajuan pulang WFA tanggal {$att->tanggal} ditolak. Anda wajib melakukan absen pulang WFO.";

    $detail = $isApproved
        ? "Disetujui oleh {$att->wfa_approved_by}. Alasan Anda: {$att->wfa_alasan}"
        : "Catatan penolakan ({$att->wfa_approved_by}): {$att->wfa_catatan_penolakan}";

    AppNotification::create([
        'target_role' => 'Tim',
        'user_id' => $att->user_id,
        'tipe' => 'wfa',
        'judul' => $judul,
        'pesan' => $pesan,
        'detail' => $detail,
        'target_link' => 'Absensi',
        'is_read' => false,
    ]);

    return response()->json([
        'message' => "Pengajuan pulang WFA berhasil diproses ({$att->wfa_status}).",
        'request_type' => 'WFA',
        'request_status' => $att->wfa_status,
        'wfa_status' => $att->wfa_status,
        'wfa_catatan_penolakan' => $att->wfa_catatan_penolakan,
        'keluar' => $att->keluar,
        'status_pulang' => $att->status_pulang,
    ]);
}

    public function pergerakanIndex(Request $request): JsonResponse
    {
        $userIds = $this->scopedTeamUserIds($request->string('viewer_role')->toString());

        $items = DailyMovement::with(['user.pic:id,name'])
            ->whereIn('user_id', $userIds)
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get()
            ->map(function ($m) {
                $melebihiEstimasi = !empty($m->jam_kembali) && !empty($m->jam_selesai)
                    && $m->jam_kembali !== '—' && $m->jam_selesai !== '—'
                    && $m->jam_kembali > $m->jam_selesai;

                return [
                    'id' => $m->id,
                    'user_id' => $m->user_id,
                    'name' => $m->user?->name ?? 'Karyawan',
                    'divisi' => $m->user?->divisi ?? '—',
                    'jabatan' => $m->user?->jabatan ?? '—',
                    'pic_id' => $m->user?->pic_id,
                    'pic_name' => $m->user?->pic?->name,
                    'tanggal' => $m->tanggal,
                    'jenis' => $m->jenis,
                    'jam_mulai' => $m->jam_mulai ?? '—',
                    'jam_selesai' => $m->jam_selesai ?? '—',
                    'jam_kembali' => $m->jam_kembali ?? '—',
                    'tujuan_alasan' => $m->tujuan_alasan,
                    'alasan_terlambat' => $m->alasan_terlambat,
                    'status' => $m->status,
                    'melebihi_estimasi' => $melebihiEstimasi,
                    'approval_status' => $m->approval_status ?? (($m->jenis === 'izin_keluar' || $melebihiEstimasi) ? 'Menunggu' : null),
                    'approval_note' => $m->approval_note,
                    'approved_by' => $m->approved_by,
                    'approved_at' => $m->approved_at,
                    'foto_bukti' => $m->foto_bukti,
                    'foto_kembali' => $m->foto_kembali,
                ];
            });

        return response()->json(['movements' => $items]);
    }

    public function pergerakanDecision(Request $request, int $id): JsonResponse
    {
        $movement = DailyMovement::with('user')->findOrFail($id);

        $data = $request->validate([
            'approval_status' => ['required', 'in:Disetujui,Ditolak'],
            'approval_note' => ['nullable', 'string', 'max:1000'],
            'approved_by' => ['nullable', 'string', 'max:120'],
        ]);

        if ($data['approval_status'] === 'Ditolak' && trim((string) ($data['approval_note'] ?? '')) === '') {
            return response()->json([
                'message' => 'Alasan penolakan wajib diisi saat menolak keterlambatan pergerakan.',
            ], 422);
        }

        $movement->approval_status = $data['approval_status'];
        $movement->approval_note = $data['approval_status'] === 'Ditolak'
            ? trim((string) $data['approval_note'])
            : (trim((string) ($data['approval_note'] ?? '')) ?: null);
        $movement->approved_by = $data['approved_by'] ?? 'Pimpinan';
        $movement->approved_at = now();
        $movement->save();

        $label = $movement->jenis === 'izin_keluar' ? 'Izin Keluar' : 'Pergerakan Harian';
        AppNotification::create([
            'target_role' => 'Tim',
            'user_id' => $movement->user_id,
            'tipe' => 'aktivitas',
            'judul' => "{$label} {$movement->approval_status}",
            'pesan' => "{$label} tanggal {$movement->tanggal} ({$movement->jam_mulai}–{$movement->jam_selesai} WIB) telah {$movement->approval_status} oleh {$movement->approved_by}.",
            'detail' => $movement->approval_note ?: ($movement->alasan_terlambat ?? $movement->tujuan_alasan ?? ''),
            'target_link' => 'Pergerakan Harian',
            'is_read' => false,
        ]);

        return response()->json([
            'message' => "Status pergerakan berhasil diubah menjadi {$movement->approval_status}.",
            'approval_status' => $movement->approval_status,
            'approval_note' => $movement->approval_note,
            'approved_by' => $movement->approved_by,
        ]);
    }


    public function pengajuanIndex(Request $request): JsonResponse
    {
        $userIds = $this->scopedTeamUserIds($request->string('viewer_role')->toString());

        $items = LeaveRequest::with(['user', 'pic'])
            ->whereIn('user_id', $userIds)
            ->orderByDesc('id')
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'user_id' => $l->user_id,
                'name' => $l->user?->name ?? 'Karyawan',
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
                'pic_id' => $l->pic_id,
                'pic_name' => $l->pic?->name,
                'pic_note' => $l->pic_note,
                'pic_decided_at' => $l->pic_decided_at,
                'created_at' => $l->created_at?->toDateString(),
            ]);

        return response()->json(['requests' => $items]);
    }

    
    public function pengajuanDecision(Request $request, int $id): JsonResponse
    {
        $leave = LeaveRequest::with('user')->findOrFail($id);

        $data = $request->validate([
            'status' => ['required', 'in:Disetujui,Ditolak'],
            'alasan_penolakan' => ['nullable', 'string'],
        ]);

        if (!in_array($leave->status, ['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'], true)) {
            return response()->json([
                'message' => 'Pengajuan ini sudah diproses atau tidak dalam status menunggu.',
            ], 422);
        }

        if (
            $data['status'] === 'Ditolak' &&
            trim((string) ($data['alasan_penolakan'] ?? '')) === ''
        ) {
            return response()->json([
                'message' => 'Alasan penolakan wajib diisi saat menolak pengajuan.',
            ], 422);
        }

        $leave->status = $data['status'];
        $leave->alasan_penolakan = $data['status'] === 'Ditolak'
            ? trim($data['alasan_penolakan'])
            : null;
        $leave->save();

        AppNotification::create([
            'target_role' => 'Tim',
            'user_id' => $leave->user_id,
            'tipe' => 'pengajuan',
            'judul' => "Pengajuan {$leave->jenis} {$leave->status}",
            'pesan' => $data['status'] === 'Disetujui'
                ? "Pengajuan {$leave->jenis} ({$leave->tanggal_mulai} s.d. {$leave->tanggal_selesai}) telah disetujui oleh Pimpinan."
                : "Pengajuan {$leave->jenis} ({$leave->tanggal_mulai} s.d. {$leave->tanggal_selesai}) ditolak oleh Pimpinan.",
            'detail' => $data['status'] === 'Disetujui'
                ? "Alasan pengajuan: {$leave->alasan}"
                : "Alasan penolakan: {$leave->alasan_penolakan}",
            'target_link' => 'Pengajuan',
            'is_read' => false,
        ]);

        return response()->json([
            'message' => "Pengajuan berhasil diproses.",
            'status' => $leave->status,
            'alasan_penolakan' => $leave->alasan_penolakan,
        ]);
    }

    public function laporanIndex(Request $request): JsonResponse
    {
        $userIds = $this->scopedTeamUserIds($request->string('viewer_role')->toString());
        $date = $request->string('tanggal')->toString();
        $query = DailyReport::with('user')
            ->whereIn('user_id', $userIds)
            ->orderByDesc('tanggal')
            ->orderByDesc('id');
        if ($date !== '') {
            $query->where('tanggal', $date);
        }

        $reports = $query->get()->map(fn ($r) => [
            'id' => $r->id,
            'user_id' => $r->user_id,
            'name' => $r->user?->name ?? 'Karyawan',
            'divisi' => $r->user?->divisi ?? '—',
            'tanggal' => $r->tanggal,
            'title' => $r->title,
            'description' => $r->description,
            'source' => $r->source,
            'status' => $r->status,
            'progress_note' => $r->progress_note,
            'carried_from_date' => $r->carried_from_date,
            'history' => $r->history_json ? json_decode($r->history_json, true) : [],
        ]);

        return response()->json(['reports' => $reports]);
    }

    public function evaluasiIndex(Request $request): JsonResponse
    {
        $viewerRole = $request->string('viewer_role')->toString();
        $query = Evaluation::with('user')->orderByDesc('tanggal')->orderByDesc('id');

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->integer('user_id'));
        } elseif ($request->filled('email')) {
            $u = User::where('email', $request->string('email')->toString())->first();
            if ($u) {
                $query->where('user_id', $u->id);
            }
        } elseif ($viewerRole !== '') {
            $userIds = $this->scopedTeamUserIds($viewerRole);
            $query->whereIn('user_id', $userIds);
        }

        $items = $query->get()->map(fn ($e) => [
            'id' => $e->id,
            'user_id' => $e->user_id,
            'name' => $e->user?->name ?? 'Karyawan',
            'divisi' => $e->user?->divisi ?? '—',
            'periode' => $e->periode,
            'tanggal' => $e->tanggal,
            'evaluator' => $e->evaluator_name,
            'catatan' => $e->catatan,
            'peningkatan' => $e->peningkatan,
        ]);

        return response()->json(['evaluations' => $items]);
    }

    public function evaluasiStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'periode' => ['required', 'string', 'max:60'],
            'catatan' => ['required', 'string'],
            'peningkatan' => ['nullable', 'string'],
            'evaluator_name' => ['nullable', 'string', 'max:120'],
            'kedisiplinan' => ['nullable', 'integer', 'min:1', 'max:5'],
            'kesesuaian' => ['nullable', 'integer', 'min:1', 'max:5'],
            'penyelesaian' => ['nullable', 'integer', 'min:1', 'max:5'],
            'inisiatif' => ['nullable', 'integer', 'min:1', 'max:5'],
            'laporan' => ['nullable', 'integer', 'min:1', 'max:5'],
        ]);

        $eval = Evaluation::create([
            'user_id' => $data['user_id'],
            'evaluator_name' => $data['evaluator_name'] ?? 'Hendra Wijaya (Pimpinan)',
            'periode' => $data['periode'],
            'tanggal' => now()->toDateString(),
            'kedisiplinan' => $data['kedisiplinan'] ?? null,
            'kesesuaian' => $data['kesesuaian'] ?? null,
            'penyelesaian' => $data['penyelesaian'] ?? null,
            'inisiatif' => $data['inisiatif'] ?? null,
            'laporan' => $data['laporan'] ?? null,
            'catatan' => $data['catatan'],
            'peningkatan' => $data['peningkatan'] ?? '',
        ]);

        $member = User::find($data['user_id']);
        AppNotification::create([
            'target_role' => 'Tim',
            'user_id' => $data['user_id'],
            'tipe' => 'evaluasi',
            'judul' => "Evaluasi Kinerja {$data['periode']}",
            'pesan' => "{$eval->evaluator_name} memberikan catatan evaluasi baru untuk periode {$data['periode']}.",
            'detail' => $eval->catatan . ($eval->peningkatan ? " · Fokus peningkatan: {$eval->peningkatan}" : ''),
            'target_link' => 'Evaluasi',
            'is_read' => false,
        ]);

        return response()->json([
            'message' => 'Catatan evaluasi berhasil disimpan untuk ' . ($member?->name ?? 'anggota tim') . '.',
            'evaluation' => [
                'id' => $eval->id,
                'user_id' => $eval->user_id,
                'name' => $member?->name ?? 'Karyawan',
                'divisi' => $member?->divisi ?? '—',
                'periode' => $eval->periode,
                'tanggal' => $eval->tanggal,
                'evaluator' => $eval->evaluator_name,
                'catatan' => $eval->catatan,
                'peningkatan' => $eval->peningkatan,
            ],
        ], 201);
    }

    public function evaluasiUpdate(Request $request, int $id): JsonResponse
    {
        $eval = Evaluation::findOrFail($id);

        $data = $request->validate([
            'periode' => ['required', 'string', 'max:60'],
            'catatan' => ['required', 'string'],
            'peningkatan' => ['nullable', 'string'],
        ]);

        $eval->periode = trim($data['periode']);
        $eval->catatan = trim($data['catatan']);
        $eval->peningkatan = trim((string) ($data['peningkatan'] ?? ''));
        $eval->save();

        $member = User::find($eval->user_id);

        return response()->json([
            'message' => 'Catatan evaluasi berhasil diperbarui.',
            'evaluation' => [
                'id' => $eval->id,
                'user_id' => $eval->user_id,
                'name' => $member?->name ?? 'Karyawan',
                'divisi' => $member?->divisi ?? '—',
                'periode' => $eval->periode,
                'tanggal' => $eval->tanggal,
                'evaluator' => $eval->evaluator_name,
                'catatan' => $eval->catatan,
                'peningkatan' => $eval->peningkatan,
            ],
        ]);
    }

    public function evaluasiDestroy(int $id): JsonResponse
    {
        $eval = Evaluation::findOrFail($id);
        $eval->delete();

        return response()->json([
            'message' => 'Catatan evaluasi berhasil dihapus.',
        ]);
    }

    public function divisionsIndex(): JsonResponse
    {
        $this->ensureDefaultDivisions();
        return response()->json([
            'divisions' => Division::orderBy('id')->get(),
        ]);
    }

    public function divisionsStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:divisions,name'],
            'positions' => ['required', 'array', 'min:1'],
            'positions.*' => ['required', 'string', 'max:100'],
            'is_leadership' => ['nullable', 'boolean'],
        ]);

        $positions = array_values(array_unique(array_filter(array_map('trim', $data['positions']))));
        $division = Division::create([
            'name' => trim($data['name']),
            'positions' => $positions,
            'is_leadership' => (bool) ($data['is_leadership'] ?? false),
        ]);

        return response()->json([
            'message' => 'Divisi dan jabatan baru berhasil ditambahkan.',
            'division' => $division,
        ], 201);
    }

    public function divisionsUpdate(Request $request, int $id): JsonResponse
    {
        $division = Division::findOrFail($id);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('divisions', 'name')->ignore($division->id)],
            'positions' => ['required', 'array', 'min:1'],
            'positions.*' => ['required', 'string', 'max:100'],
            'is_leadership' => ['nullable', 'boolean'],
        ]);

        $positions = array_values(array_unique(array_filter(array_map('trim', $data['positions']))));
        $division->update([
            'name' => trim($data['name']),
            'positions' => $positions,
            'is_leadership' => (bool) ($data['is_leadership'] ?? $division->is_leadership),
        ]);

        return response()->json([
            'message' => 'Divisi dan jabatan berhasil diperbarui.',
            'division' => $division,
        ]);
    }

    public function divisionsDestroy(int $id): JsonResponse
    {
        $division = Division::findOrFail($id);
        $division->delete();

        return response()->json([
            'message' => 'Divisi berhasil dihapus.',
        ]);
    }

    public function settingsShow(): JsonResponse
    {
        $setting = WorkScheduleService::getSettings();
        return response()->json(['settings' => $setting]);
    }

    public function settingsUpdate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'jam_masuk' => ['nullable', 'string', 'max:10'],
            'jam_pulang' => ['nullable', 'string', 'max:10'],
            'tim_weekday_masuk' => ['required', 'string', 'max:10'],
            'tim_weekday_pulang' => ['required', 'string', 'max:10'],
            'tim_saturday_masuk' => ['required', 'string', 'max:10'],
            'tim_saturday_pulang' => ['required', 'string', 'max:10'],
            'pkl_weekday_masuk' => ['required', 'string', 'max:10'],
            'pkl_weekday_pulang' => ['required', 'string', 'max:10'],
            'pkl_saturday_masuk' => ['required', 'string', 'max:10'],
            'pkl_saturday_pulang' => ['required', 'string', 'max:10'],
            'batas_telat_menit' => ['required', 'integer', 'min:0', 'max:120'],
            'batas_lembur_menit' => ['required', 'integer', 'min:0', 'max:180'],
            'kuota_cuti_tahunan' => ['required', 'integer', 'min:1', 'max:60'],
            'nama_kantor' => ['required', 'string', 'max:255'],
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'radius_meter' => ['required', 'integer', 'min:10', 'max:2000'],
            'periode_evaluasi' => ['required', 'string', 'max:60'],
        ]);

        $setting = WorkScheduleService::getSettings();
        $data['jam_masuk'] = $data['tim_weekday_masuk'];
        $data['jam_pulang'] = $data['tim_weekday_pulang'];
        $setting->fill($data);
        $setting->save();

        return response()->json([
            'message' => 'Pengaturan jam kerja dan sistem berhasil disimpan.',
            'settings' => $setting,
        ]);
    }

    public function notificationsIndex(Request $request): JsonResponse
    {
        $role = $request->string('role')->toString() ?: 'Pimpinan';
        $query = AppNotification::orderByDesc('id');

        if (strtolower($role) === 'tim') {
            $query->where('target_role', 'Tim');
            $userId = $request->integer('user_id');
            $email = $request->string('email')->toString();
            if (!$userId && $email !== '') {
                $userId = User::where('email', $email)->value('id') ?: 0;
            }
            if ($userId) {
                $query->where(function ($sub) use ($userId) {
                    $sub->where('user_id', $userId)->orWhereNull('user_id');
                });
            }
        } elseif ($this->isMarketingDirector($role)) {
            $userIds = $this->scopedTeamUserIds($role);
            $query->where(function ($sub) use ($userIds) {
                $sub->where('target_role', 'Direktur Pemasaran')
                    ->orWhere(function ($s2) use ($userIds) {
                        $s2->where('target_role', 'Pimpinan')
                            ->where(function ($s3) use ($userIds) {
                                $s3->whereIn('user_id', $userIds)->orWhereNull('user_id');
                            });
                    });
            });
        } else {
            $query->where('target_role', 'Pimpinan');
        }

        $items = $query->take(25)->get()->map(fn ($n) => [
            'id' => $n->id,
            'target_role' => $n->target_role,
            'user_id' => $n->user_id,
            'tipe' => $n->tipe,
            'judul' => $n->judul,
            'pesan' => $n->pesan,
            'detail' => $n->detail,
            'target_link' => $n->target_link,
            'is_read' => (bool) $n->is_read,
            'created_at' => $n->created_at ? $n->created_at->format('d M Y · H:i') : 'Baru saja',
        ]);

        return response()->json([
            'notifications' => $items,
            'unread_count' => $items->where('is_read', false)->count(),
        ]);
    }

    public function notificationsReadOne(int $id): JsonResponse
    {
        $notif = AppNotification::findOrFail($id);
        $notif->is_read = true;
        $notif->save();
        return response()->json(['message' => 'Notifikasi ditandai dibaca.']);
    }

    public function notificationsReadAll(Request $request): JsonResponse
    {
        $role = $request->string('role')->toString() ?: 'Pimpinan';
        $query = AppNotification::query();

        if (strtolower($role) === 'tim') {
            $query->where('target_role', 'Tim');
            if ($request->filled('user_id')) {
                $uid = $request->integer('user_id');
                $query->where(function ($sub) use ($uid) {
                    $sub->where('user_id', $uid)->orWhereNull('user_id');
                });
            }
        } elseif ($this->isMarketingDirector($role)) {
            $query->whereIn('target_role', ['Direktur Pemasaran', 'Pimpinan']);
        } else {
            $query->where('target_role', 'Pimpinan');
        }

        $query->update(['is_read' => true]);
        return response()->json(['message' => 'Semua notifikasi ditandai sudah dibaca.']);
    }

    public function rolesIndex(): JsonResponse
    {
        $roles = \Illuminate\Support\Facades\DB::table('roles')
            ->orderBy('id')
            ->get();

        return response()->json(['roles' => $roles]);
    }

    public function rolesStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:roles,name'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $id = \Illuminate\Support\Facades\DB::table('roles')->insertGetId([
            'name' => trim($data['name']),
            'description' => $data['description'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'message' => 'Role berhasil ditambahkan.',
            'role' => \Illuminate\Support\Facades\DB::table('roles')->find($id),
        ], 201);
    }

    public function rolesDestroy(int $id): JsonResponse
    {
        $role = \Illuminate\Support\Facades\DB::table('roles')->find($id);
        if (!$role) {
            return response()->json(['message' => 'Role tidak ditemukan.'], 404);
        }
        if (in_array(strtolower($role->name), ['tim', 'pimpinan', 'direktur'], true)) {
            return response()->json(['message' => 'Role bawaan tidak dapat dihapus.'], 422);
        }
        \Illuminate\Support\Facades\DB::table('roles')->where('id', $id)->delete();

        return response()->json(['message' => 'Role berhasil dihapus.']);
    }

    public function assignPic(Request $request, int $id): JsonResponse
    {
        $member = User::findOrFail($id);

        $data = $request->validate([
            'pic_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $pic = User::where('id', $data['pic_id'])
            ->whereRaw('LOWER(role) = ?', ['tim'])
            ->whereRaw("LOWER(COALESCE(jabatan, '')) NOT LIKE ?", ['%pkl%'])
            ->whereRaw("LOWER(COALESCE(jabatan, '')) NOT LIKE ?", ['%magang%'])
            ->first();

        if (!$pic) {
            return response()->json([
                'message' => 'PIC harus merupakan anggota Tim tetap (bukan PKL/Magang).',
            ], 422);
        }

        if ((int) $pic->id === (int) $member->id) {
            return response()->json([
                'message' => 'Anggota tim tidak bisa menjadi PIC untuk dirinya sendiri.',
            ], 422);
        }

        $member->pic_id = $pic->id;
        $member->save();

        return response()->json([
            'message' => 'PIC berhasil ditentukan.',
            'member' => AuthController::serializeUser($member),
            'pic' => [
                'id' => $pic->id,
                'name' => $pic->name,
            ],
        ]);
    }
}
