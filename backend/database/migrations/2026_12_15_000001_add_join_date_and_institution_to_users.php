<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'nip')) {
                    $table->string('nip', 50)->nullable()->after('phone');
                }
                if (!Schema::hasColumn('users', 'bergabung_sejak')) {
                    $table->string('bergabung_sejak', 50)->nullable();
                }
                if (!Schema::hasColumn('users', 'asal_instansi')) {
                    $table->string('asal_instansi', 255)->nullable();
                }
            });

            // Backfill ID / Kode Tim (nip) untuk user yang belum memilikinya
            $users = DB::table('users')->whereNull('nip')->orWhere('nip', '')->get();
            foreach ($users as $index => $u) {
                $prefix = 'TIM';
                $div = strtolower((string) ($u->divisi ?? ''));
                if (str_contains($div, 'dev')) $prefix = 'DEV';
                elseif (str_contains($div, 'cre')) $prefix = 'CRE';
                elseif (str_contains($div, 'mar')) $prefix = 'MKT';
                elseif (str_contains($div, 'pim')) $prefix = 'PIM';
                elseif (str_contains($div, 'lai')) $prefix = 'LAI';

                $code = sprintf('%s-%s-%03d', $prefix, date('Y'), $u->id ?? ($index + 1));
                DB::table('users')->where('id', $u->id)->update(['nip' => $code]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                foreach (['asal_instansi', 'bergabung_sejak', 'nip'] as $col) {
                    if (Schema::hasColumn('users', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
