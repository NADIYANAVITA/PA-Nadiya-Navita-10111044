<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'tanggal',
        'masuk',
        'keluar',
        'tipe',
        'metode',
        'metode_keluar',
        'pulang_tipe',
        'wfa_alasan',
        'wfa_jam_request',
        'wfa_status',
        'wfa_catatan_penolakan',
        'wfa_approved_by',
        'qr_code',
        'lokasi',
        'status',
        'status_pulang',
        'keterlambatan_alasan',
        'foto',
        'foto_keluar',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
