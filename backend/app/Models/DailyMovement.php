<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyMovement extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'tanggal',
        'jenis',
        'jam_mulai',
        'jam_selesai',
        'jam_kembali',
        'tujuan_alasan',
        'alasan_terlambat',
        'status',
        'approval_status',
        'approval_note',
        'approved_by',
        'approved_at',
        'foto_bukti',
        'foto_kembali',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
