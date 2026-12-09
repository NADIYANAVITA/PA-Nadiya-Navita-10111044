
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('attendances')) {
            Schema::create('attendances', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->date('tanggal');
                $table->string('masuk', 10)->nullable();
                $table->string('keluar', 10)->nullable();
                $table->string('tipe', 20)->default('WFO');
                $table->string('metode', 20)->nullable();
                $table->string('metode_keluar', 20)->nullable();
                $table->string('qr_code')->nullable();
                $table->string('lokasi')->nullable();
                $table->string('status', 30)->default('Tepat Waktu');
                $table->longText('foto')->nullable();
                $table->longText('foto_keluar')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'tanggal']);
            });
        }
    }

    public function down(): void
    {
        //
    }
};
