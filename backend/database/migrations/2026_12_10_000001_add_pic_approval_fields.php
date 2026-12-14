
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Menentukan PIC untuk anggota PKL/Magang
        if (!Schema::hasColumn('users', 'pic_id')) {
            Schema::table('users', function (Blueprint $table) {
                $table->foreignId('pic_id')
                    ->nullable()
                    ->after('jabatan')
                    ->constrained('users')
                    ->nullOnDelete();
            });
        }

        // Menyimpan PIC yang bertanggung jawab atas pengajuan
        if (Schema::hasTable('leave_requests')) {
            if (!Schema::hasColumn('leave_requests', 'pic_id')) {
                Schema::table('leave_requests', function (Blueprint $table) {
                    $table->foreignId('pic_id')
                        ->nullable()
                        ->after('user_id')
                        ->constrained('users')
                        ->nullOnDelete();
                });
            }

            if (!Schema::hasColumn('leave_requests', 'pic_note')) {
                Schema::table('leave_requests', function (Blueprint $table) {
                    $table->text('pic_note')->nullable();
                });
            }

            if (!Schema::hasColumn('leave_requests', 'pic_decided_at')) {
                Schema::table('leave_requests', function (Blueprint $table) {
                    $table->timestamp('pic_decided_at')->nullable();
                });
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('leave_requests', 'pic_id')) {
            Schema::table('leave_requests', function (Blueprint $table) {
                $table->dropForeign(['pic_id']);
                $table->dropColumn('pic_id');
            });
        }

        if (Schema::hasColumn('leave_requests', 'pic_note')) {
            Schema::table('leave_requests', function (Blueprint $table) {
                $table->dropColumn('pic_note');
            });
        }

        if (Schema::hasColumn('leave_requests', 'pic_decided_at')) {
            Schema::table('leave_requests', function (Blueprint $table) {
                $table->dropColumn('pic_decided_at');
            });
        }

        if (Schema::hasColumn('users', 'pic_id')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropForeign(['pic_id']);
                $table->dropColumn('pic_id');
            });
        }
    }
};
