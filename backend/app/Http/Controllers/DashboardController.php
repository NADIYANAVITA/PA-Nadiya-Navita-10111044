<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\DailyMovement;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Services\WorkScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $userId = $request->integer('user_id') ?: null;
        $email = $request->string('email')->toString() ?: null;

        $user = $userId
            ? User::find($userId)
            : ($email ? User::where('email', $email)->first() : User::first());

        $todayDate = now()->toDateString();
        $setting = WorkScheduleService::getSettings();
        $schedule = WorkScheduleService::resolveFor($user, $todayDate, $setting);

        $rows = $user
            ? Attendance::where('user_id', $user->id)->orderByDesc('tanggal')->orderByDesc('id')->get()
            : collect();

        $todayRow = $rows->firstWhere('tanggal', $todayDate);

        $hadirCount = $rows->whereIn('tipe', ['WFO', 'WFA'])->count();
        $izinCount = $rows->where('tipe', 'Izin')->count();
        $tepatWaktu = $rows->where('status', 'Tepat Waktu')->count();

        $pendingLeaves = $user
            ? LeaveRequest::where('user_id', $user->id)->where('status', 'Menunggu')->count()
            : 0;
        $approvedCutiDays = $user
            ? LeaveRequest::where('user_id', $user->id)->where('jenis', 'Cuti')->where('status', 'Disetujui')->count()
            : 0;
        $movementsCount = $user
            ? DailyMovement::where('user_id', $user->id)->count()
            : 0;

        $activities = [];
        if ($todayRow && $todayRow->keluar) {
            $activities[] = [
                'tone' => 'mint',
                'text' => "Anda absen pulang pukul {$todayRow->keluar} WIB" . ($todayRow->status_pulang ? " ({$todayRow->status_pulang})" : ''),
                'time' => "Hari ini, {$todayRow->keluar}",
            ];
        } elseif ($todayRow && $todayRow->wfa_status === 'Menunggu Persetujuan') {
            $activities[] = [
                'tone' => 'peach',
                'text' => "Pengajuan pulang WFA pukul {$todayRow->wfa_jam_request} WIB menunggu persetujuan",
                'time' => "Hari ini, {$todayRow->wfa_jam_request}",
            ];
        }
        if ($todayRow && $todayRow->masuk) {
            $activities[] = [
                'tone' => $todayRow->status === 'Terlambat' ? 'peach' : 'mint',
                'text' => "Anda absen masuk ({$todayRow->tipe}) pukul {$todayRow->masuk} WIB",
                'time' => "Hari ini, {$todayRow->masuk}",
            ];
        }

        foreach ($rows->where('tanggal', '<', $todayDate)->take(3) as $rec) {
            $activities[] = [
                'tone' => $rec->tipe === 'WFA' ? 'lavender' : ($rec->tipe === 'Izin' ? 'pink' : 'sky'),
                'text' => $rec->tipe === 'Izin'
                    ? "Catatan izin pada {$rec->tanggal}"
                    : "Presensi {$rec->tipe} ({$rec->status}) pukul {$rec->masuk} WIB",
                'time' => $rec->tanggal,
            ];
        }

        if (empty($activities)) {
            $activities = [
                ['tone' => 'sky', 'text' => 'Belum ada aktivitas presensi tercatat', 'time' => 'Hari ini'],
            ];
        }

        return response()->json([
            'schedule' => $schedule,
            'today' => $todayRow ? [
                'tanggal' => $todayRow->tanggal,
                'masuk' => $todayRow->masuk,
                'keluar' => $todayRow->keluar,
                'tipe' => $todayRow->tipe,
                'lokasi' => $todayRow->lokasi,
                'status' => $todayRow->status,
                'status_pulang' => $todayRow->status_pulang,
                'wfa_status' => $todayRow->wfa_status,
            ] : null,
            'stats' => [
                'hadir_bulan_ini' => $hadirCount,
                'sisa_cuti' => max(0, (int) $setting->kuota_cuti_tahunan - $approvedCutiDays),
                'pengajuan_aktif' => $pendingLeaves,
                'pergerakan_bulan_ini' => $movementsCount,
                'tepat_waktu' => $tepatWaktu,
                'izin' => $izinCount,
                'sakit' => 1,
                'alpha' => 0,
            ],
            'weekly_stats' => [
                ['day' => 'Sen', 'hadir' => 85],
                ['day' => 'Sel', 'hadir' => 90],
                ['day' => 'Rab', 'hadir' => 78],
                ['day' => 'Kam', 'hadir' => 88],
                ['day' => 'Jum', 'hadir' => 94],
            ],
            'activities' => array_slice($activities, 0, 4),
        ]);
    }
}
