<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('app_settings')) {
            Schema::table('app_settings', function (Blueprint $table) {
                if (!Schema::hasColumn('app_settings', 'tim_weekday_masuk')) {
                    $table->string('tim_weekday_masuk', 10)->default('09:00')->after('jam_pulang');
                }
                if (!Schema::hasColumn('app_settings', 'tim_weekday_pulang')) {
                    $table->string('tim_weekday_pulang', 10)->default('17:00')->after('tim_weekday_masuk');
                }
                if (!Schema::hasColumn('app_settings', 'tim_saturday_masuk')) {
                    $table->string('tim_saturday_masuk', 10)->default('09:00')->after('tim_weekday_pulang');
                }
                if (!Schema::hasColumn('app_settings', 'tim_saturday_pulang')) {
                    $table->string('tim_saturday_pulang', 10)->default('14:00')->after('tim_saturday_masuk');
                }
                if (!Schema::hasColumn('app_settings', 'pkl_weekday_masuk')) {
                    $table->string('pkl_weekday_masuk', 10)->default('09:00')->after('tim_saturday_pulang');
                }
                if (!Schema::hasColumn('app_settings', 'pkl_weekday_pulang')) {
                    $table->string('pkl_weekday_pulang', 10)->default('15:00')->after('pkl_weekday_masuk');
                }
                if (!Schema::hasColumn('app_settings', 'pkl_saturday_masuk')) {
                    $table->string('pkl_saturday_masuk', 10)->default('09:00')->after('pkl_weekday_pulang');
                }
                if (!Schema::hasColumn('app_settings', 'pkl_saturday_pulang')) {
                    $table->string('pkl_saturday_pulang', 10)->default('12:00')->after('pkl_saturday_masuk');
                }
                if (!Schema::hasColumn('app_settings', 'batas_lembur_menit')) {
                    $table->unsignedSmallInteger('batas_lembur_menit')->default(15)->after('batas_telat_menit');
                }
            });
        }

        if (!Schema::hasTable('divisions')) {
            Schema::create('divisions', function (Blueprint $table) {
                $table->id();
                $table->string('name', 100)->unique();
                $table->json('positions');
                $table->boolean('is_leadership')->default(false);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('attendances')) {
            Schema::table('attendances', function (Blueprint $table) {
                if (!Schema::hasColumn('attendances', 'status_pulang')) {
                    $table->string('status_pulang', 40)->nullable()->after('status');
                }
                if (!Schema::hasColumn('attendances', 'pulang_tipe')) {
                    $table->string('pulang_tipe', 20)->nullable()->after('metode_keluar');
                }
                if (!Schema::hasColumn('attendances', 'wfa_alasan')) {
                    $table->text('wfa_alasan')->nullable()->after('pulang_tipe');
                }
                if (!Schema::hasColumn('attendances', 'wfa_jam_request')) {
                    $table->string('wfa_jam_request', 10)->nullable()->after('wfa_alasan');
                }
                if (!Schema::hasColumn('attendances', 'wfa_status')) {
                    $table->string('wfa_status', 40)->nullable()->after('wfa_jam_request');
                }
                if (!Schema::hasColumn('attendances', 'wfa_catatan_penolakan')) {
                    $table->text('wfa_catatan_penolakan')->nullable()->after('wfa_status');
                }
                if (!Schema::hasColumn('attendances', 'wfa_approved_by')) {
                    $table->string('wfa_approved_by', 120)->nullable()->after('wfa_catatan_penolakan');
                }
            });
        }

        if (Schema::hasTable('notifications')) {
            Schema::table('notifications', function (Blueprint $table) {
                if (!Schema::hasColumn('notifications', 'detail')) {
                    $table->text('detail')->nullable()->after('pesan');
                }
                if (!Schema::hasColumn('notifications', 'target_link')) {
                    $table->string('target_link', 40)->nullable()->after('detail');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('notifications')) {
            Schema::table('notifications', function (Blueprint $table) {
                foreach (['detail', 'target_link'] as $col) {
                    if (Schema::hasColumn('notifications', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('attendances')) {
            Schema::table('attendances', function (Blueprint $table) {
                foreach ([
                    'status_pulang',
                    'pulang_tipe',
                    'wfa_alasan',
                    'wfa_jam_request',
                    'wfa_status',
                    'wfa_catatan_penolakan',
                    'wfa_approved_by',
                ] as $col) {
                    if (Schema::hasColumn('attendances', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        Schema::dropIfExists('divisions');

        if (Schema::hasTable('app_settings')) {
            Schema::table('app_settings', function (Blueprint $table) {
                foreach ([
                    'tim_weekday_masuk',
                    'tim_weekday_pulang',
                    'tim_saturday_masuk',
                    'tim_saturday_pulang',
                    'pkl_weekday_masuk',
                    'pkl_weekday_pulang',
                    'pkl_saturday_masuk',
                    'pkl_saturday_pulang',
                    'batas_lembur_menit',
                ] as $col) {
                    if (Schema::hasColumn('app_settings', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
