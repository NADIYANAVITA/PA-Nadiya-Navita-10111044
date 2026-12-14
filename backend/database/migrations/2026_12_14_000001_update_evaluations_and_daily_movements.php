<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Jadikan kolom rating pada evaluations nullable (evaluasi berupa catatan teks saja)
        if (Schema::hasTable('evaluations')) {
            DB::statement('ALTER TABLE evaluations MODIFY kedisiplinan TINYINT UNSIGNED NULL');
            DB::statement('ALTER TABLE evaluations MODIFY kesesuaian TINYINT UNSIGNED NULL');
            DB::statement('ALTER TABLE evaluations MODIFY penyelesaian TINYINT UNSIGNED NULL');
            DB::statement('ALTER TABLE evaluations MODIFY inisiatif TINYINT UNSIGNED NULL');
            DB::statement('ALTER TABLE evaluations MODIFY laporan TINYINT UNSIGNED NULL');
        }

        // 2. Tambahkan kolom alasan terlambat & approval pada daily_movements
        if (Schema::hasTable('daily_movements')) {
            Schema::table('daily_movements', function (Blueprint $table) {
                if (!Schema::hasColumn('daily_movements', 'alasan_terlambat')) {
                    $table->text('alasan_terlambat')->nullable()->after('tujuan_alasan');
                }
                if (!Schema::hasColumn('daily_movements', 'approval_status')) {
                    $table->string('approval_status', 30)->nullable()->after('status');
                }
                if (!Schema::hasColumn('daily_movements', 'approval_note')) {
                    $table->text('approval_note')->nullable()->after('approval_status');
                }
                if (!Schema::hasColumn('daily_movements', 'approved_by')) {
                    $table->string('approved_by', 120)->nullable()->after('approval_note');
                }
                if (!Schema::hasColumn('daily_movements', 'approved_at')) {
                    $table->timestamp('approved_at')->nullable()->after('approved_by');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('daily_movements')) {
            Schema::table('daily_movements', function (Blueprint $table) {
                foreach (['approved_at', 'approved_by', 'approval_note', 'approval_status', 'alasan_terlambat'] as $col) {
                    if (Schema::hasColumn('daily_movements', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
