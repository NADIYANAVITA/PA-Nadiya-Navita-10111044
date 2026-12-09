<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Evaluation extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'evaluator_id',
        'evaluator_name',
        'periode',
        'tanggal',
        'kedisiplinan',
        'kesesuaian',
        'penyelesaian',
        'inisiatif',
        'laporan',
        'catatan',
        'peningkatan',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
