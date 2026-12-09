<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('attendances') && !Schema::hasColumn('attendances', 'keterlambatan_alasan')) {
            Schema::table('attendances', function (Blueprint $table) {
                $table->string('keterlambatan_alasan')->nullable()->after('status');
            });
        }

        if (!Schema::hasTable('daily_movements')) {
            Schema::create('daily_movements', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->date('tanggal');
                $table->string('jenis', 30); // izin_keluar | kunjungan_kerja
                $table->string('jam_mulai', 20)->nullable();
                $table->string('jam_selesai', 20)->nullable();
                $table->string('jam_kembali', 20)->nullable();
                $table->string('tujuan_alasan');
                $table->string('status', 30)->default('Berlangsung');
                $table->longText('foto_bukti')->nullable();
                $table->longText('foto_kembali')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('leave_requests')) {
            Schema::create('leave_requests', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('jenis', 20); // Cuti | Izin | Sakit
                $table->date('tanggal_mulai');
                $table->date('tanggal_selesai');
                $table->text('alasan');
                $table->string('dokumen_nama')->nullable();
                $table->string('dokumen_size', 40)->nullable();
                $table->string('dokumen_type', 100)->nullable();
                $table->longText('dokumen_data')->nullable();
                $table->string('status', 20)->default('Menunggu'); // Menunggu | Disetujui | Ditolak
                $table->text('alasan_penolakan')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('daily_reports')) {
            Schema::create('daily_reports', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->date('tanggal');
                $table->string('title');
                $table->text('description')->nullable();
                $table->string('source', 20)->default('rencana'); // rencana | tambahan | lanjutan
                $table->string('status', 30)->default('Belum Selesai'); // Belum Selesai | Dalam Proses | Selesai
                $table->text('progress_note')->nullable();
                $table->date('carried_from_date')->nullable();
                $table->longText('history_json')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'tanggal']);
            });
        }

        if (!Schema::hasTable('evaluations')) {
            Schema::create('evaluations', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->foreignId('evaluator_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('evaluator_name')->default('Hendra Wijaya (Pimpinan Divisi)');
                $table->string('periode', 60);
                $table->date('tanggal');
                $table->unsignedTinyInteger('kedisiplinan');
                $table->unsignedTinyInteger('kesesuaian');
                $table->unsignedTinyInteger('penyelesaian');
                $table->unsignedTinyInteger('inisiatif');
                $table->unsignedTinyInteger('laporan');
                $table->text('catatan');
                $table->text('peningkatan')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('app_settings')) {
            Schema::create('app_settings', function (Blueprint $table) {
                $table->id();
                $table->string('jam_masuk', 10)->default('08:00');
                $table->string('jam_pulang', 10)->default('17:00');
                $table->unsignedSmallInteger('batas_telat_menit')->default(15);
                $table->unsignedSmallInteger('kuota_cuti_tahunan')->default(12);
                $table->string('nama_kantor')->default('Kantor Pusat PT Init Solusi Digital');
                $table->decimal('latitude', 10, 7)->default(-6.2088000);
                $table->decimal('longitude', 10, 7)->default(106.8456000);
                $table->unsignedSmallInteger('radius_meter')->default(50);
                $table->string('periode_evaluasi', 60)->default('Desember 2026');
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('notifications')) {
            Schema::create('notifications', function (Blueprint $table) {
                $table->id();
                $table->string('target_role', 20)->default('Pimpinan');
                $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
                $table->string('tipe', 30)->default('aktivitas'); // pengajuan | aktivitas | evaluasi
                $table->string('judul');
                $table->text('pesan');
                $table->boolean('is_read')->default(false);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('app_settings');
        Schema::dropIfExists('evaluations');
        Schema::dropIfExists('daily_reports');
        Schema::dropIfExists('leave_requests');
        Schema::dropIfExists('daily_movements');
        if (Schema::hasTable('attendances') && Schema::hasColumn('attendances', 'keterlambatan_alasan')) {
            Schema::table('attendances', function (Blueprint $table) {
                $table->dropColumn('keterlambatan_alasan');
            });
        }
    }
};
