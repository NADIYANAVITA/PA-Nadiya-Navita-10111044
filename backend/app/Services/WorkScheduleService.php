<?php

namespace App\Services;

use App\Models\AppSetting;
use App\Models\User;
use Carbon\Carbon;

class WorkScheduleService
{
    public static function isPklUser(?User $user): bool
    {
        if (!$user) {
            return false;
        }
        $haystack = strtolower(trim(($user->divisi ?? '') . ' ' . ($user->jabatan ?? '') . ' ' . ($user->role ?? '')));
        return str_contains($haystack, 'pkl') || str_contains($haystack, 'magang');
    }

    public static function getSettings(): AppSetting
    {
        $setting = AppSetting::first();
        if (!$setting) {
            $setting = AppSetting::create([
                'jam_masuk' => '09:00',
                'jam_pulang' => '17:00',
                'tim_weekday_masuk' => '09:00',
                'tim_weekday_pulang' => '17:00',
                'tim_saturday_masuk' => '09:00',
                'tim_saturday_pulang' => '14:00',
                'pkl_weekday_masuk' => '09:00',
                'pkl_weekday_pulang' => '15:00',
                'pkl_saturday_masuk' => '09:00',
                'pkl_saturday_pulang' => '12:00',
                'batas_telat_menit' => 0,
                'batas_lembur_menit' => 15,
            ]);
        }
        return $setting;
    }

    public static function resolveFor(?User $user, ?string $dateStr = null, ?AppSetting $setting = null): array
    {
        $setting = $setting ?: self::getSettings();
        $date = $dateStr ? Carbon::parse($dateStr) : now();
        $isSaturday = $date->isSaturday();
        $isPkl = self::isPklUser($user);

        if ($isPkl) {
            $jamMasuk = $isSaturday
                ? ($setting->pkl_saturday_masuk ?: '09:00')
                : ($setting->pkl_weekday_masuk ?: '09:00');
            $jamPulang = $isSaturday
                ? ($setting->pkl_saturday_pulang ?: '12:00')
                : ($setting->pkl_weekday_pulang ?: '15:00');
        } else {
            $jamMasuk = $isSaturday
                ? ($setting->tim_saturday_masuk ?: '09:00')
                : ($setting->tim_weekday_masuk ?: '09:00');
            $jamPulang = $isSaturday
                ? ($setting->tim_saturday_pulang ?: '14:00')
                : ($setting->tim_weekday_pulang ?: '17:00');
        }

        return [
            'group' => $isPkl ? 'PKL/Magang' : 'Tim',
            'day_type' => $isSaturday ? 'Sabtu' : 'Senin–Jumat',
            'jam_masuk' => $jamMasuk,
            'jam_pulang' => $jamPulang,
            'batas_telat_menit' => (int) ($setting->batas_telat_menit ?? 0),
            'batas_lembur_menit' => (int) ($setting->batas_lembur_menit ?? 15),
        ];
    }

    public static function toMinutes(string $hhmm): int
    {
        $parts = explode(':', trim($hhmm));
        $h = (int) ($parts[0] ?? 0);
        $m = (int) ($parts[1] ?? 0);
        return ($h * 60) + $m;
    }

    public static function evaluateClockIn(string $actualHHMM, array $schedule): string
    {
        $actual = self::toMinutes($actualHHMM);
        $limit = self::toMinutes($schedule['jam_masuk']) + (int) ($schedule['batas_telat_menit'] ?? 0);
        return $actual <= $limit ? 'Tepat Waktu' : 'Terlambat';
    }

    public static function evaluateClockOut(string $actualHHMM, array $schedule): string
    {
        $actual = self::toMinutes($actualHHMM);
        $targetEnd = self::toMinutes($schedule['jam_pulang']);
        $overtimeThreshold = $targetEnd + (int) ($schedule['batas_lembur_menit'] ?? 15);

        if ($actual < $targetEnd) {
            return 'Pulang Lebih Awal';
        }
        if ($actual > $overtimeThreshold) {
            return 'Lembur';
        }
        return 'Tepat Waktu';
    }
}
