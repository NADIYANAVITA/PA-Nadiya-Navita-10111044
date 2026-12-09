<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'tanggal',
        'title',
        'description',
        'source',
        'status',
        'progress_note',
        'carried_from_date',
        'history_json',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
