
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('attendances')) {
            return;
        }

        Schema::table('attendances', function (Blueprint $table) {
            if (!Schema::hasColumn('attendances', 'early_leave_reason')) {
                $table->text('early_leave_reason')->nullable();
            }

            if (!Schema::hasColumn('attendances', 'early_leave_request_time')) {
                $table->string('early_leave_request_time', 10)->nullable();
            }

            if (!Schema::hasColumn('attendances', 'early_leave_status')) {
                $table->string('early_leave_status', 40)->nullable();
            }

            if (!Schema::hasColumn('attendances', 'early_leave_rejection_note')) {
                $table->text('early_leave_rejection_note')->nullable();
            }

            if (!Schema::hasColumn('attendances', 'early_leave_approved_by')) {
                $table->string('early_leave_approved_by', 120)->nullable();
            }
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('attendances')) {
            return;
        }

        Schema::table('attendances', function (Blueprint $table) {
            $columns = [
                'early_leave_reason',
                'early_leave_request_time',
                'early_leave_status',
                'early_leave_rejection_note',
                'early_leave_approved_by',
            ];

            foreach ($columns as $column) {
                if (Schema::hasColumn('attendances', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
