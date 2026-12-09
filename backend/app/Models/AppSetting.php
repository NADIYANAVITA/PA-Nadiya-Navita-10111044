<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AppSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'jam_masuk',
        'jam_pulang',
        'tim_weekday_masuk',
        'tim_weekday_pulang',
        'tim_saturday_masuk',
        'tim_saturday_pulang',
        'pkl_weekday_masuk',
        'pkl_weekday_pulang',
        'pkl_saturday_masuk',
        'pkl_saturday_pulang',
        'batas_telat_menit',
        'batas_lembur_menit',
        'kuota_cuti_tahunan',
        'nama_kantor',
        'latitude',
        'longitude',
        'radius_meter',
        'periode_evaluasi',
    ];
}
