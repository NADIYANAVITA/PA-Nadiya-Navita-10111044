<?php

namespace Database\Seeders;

<<<<<<< HEAD
use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);
=======
use App\Models\AppNotification;
use App\Models\AppSetting;
use App\Models\Attendance;
use App\Models\DailyMovement;
use App\Models\DailyReport;
use App\Models\Division;
use App\Models\Evaluation;
use App\Models\LeaveRequest;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $upsertUser = function (string $username, string $email, array $attrs): User {
            $user = User::where('username', $username)->orWhere('email', $email)->first();
            if ($user) {
                $user->fill(array_merge($attrs, ['username' => $username, 'email' => $email]));
                $user->save();
                return $user;
            }
            return User::create(array_merge($attrs, ['username' => $username, 'email' => $email]));
        };

        $defaultDivisions = [
            ['name' => 'Developer', 'positions' => ['Leader', 'Anggota'], 'is_leadership' => false],
            ['name' => 'Marketing', 'positions' => ['Leader', 'Anggota'], 'is_leadership' => false],
            ['name' => 'Creative Design', 'positions' => ['Leader', 'Anggota'], 'is_leadership' => false],
            ['name' => 'Lainnya', 'positions' => ['PKL / Magang'], 'is_leadership' => false],
            ['name' => 'Pimpinan', 'positions' => ['Direktur Utama', 'Direktur Pemasaran'], 'is_leadership' => true],
        ];
        foreach ($defaultDivisions as $divRow) {
            Division::updateOrCreate(['name' => $divRow['name']], $divRow);
        }

        $sabrina = $upsertUser('sabrina', 'sabrina@perusahaan.com', [
            'name' => 'Sabrina Kalesya',
            'password' => Hash::make('password123'),
            'role' => 'Tim',
            'jabatan' => 'Leader',
            'divisi' => 'Developer',
            'phone' => '088809474295',
            'alamat' => 'Blok Cilaja, Cigadung, Subang',
            'nip' => 'DEV-2024-001',
        ]);

        $rizky = $upsertUser('rizky', 'rizky@perusahaan.com', [
            'name' => 'Rizky Pratama',
            'password' => Hash::make('password123'),
            'role' => 'Tim',
            'jabatan' => 'Anggota',
            'divisi' => 'Creative Design',
            'phone' => '081344556677',
            'alamat' => 'Jl. Melati No. 14, Bandung',
            'nip' => 'CRE-2024-002',
        ]);

        $aulia = $upsertUser('aulia', 'aulia@perusahaan.com', [
            'name' => 'Aulia Rahma',
            'password' => Hash::make('password123'),
            'role' => 'Tim',
            'jabatan' => 'Anggota',
            'divisi' => 'Marketing',
            'phone' => '085299887766',
            'alamat' => 'Jl. Cempaka Putih, Jakarta',
            'nip' => 'MKT-2024-003',
        ]);

        $nadia = $upsertUser('nadia', 'nadia@perusahaan.com', [
            'name' => 'Nadia Kusuma',
            'password' => Hash::make('password123'),
            'role' => 'Tim',
            'jabatan' => 'Leader',
            'divisi' => 'Marketing',
            'phone' => '081277889900',
            'alamat' => 'Jl. Kemang Selatan, Jakarta',
            'nip' => 'MKT-2025-004',
        ]);

        $naufal = $upsertUser('naufal', 'naufal@perusahaan.com', [
            'name' => 'Naufal Ramadhan',
            'password' => Hash::make('password123'),
            'role' => 'Tim',
            'jabatan' => 'PKL / Magang',
            'divisi' => 'Lainnya',
            'phone' => '085711223344',
            'alamat' => 'Jl. Margonda Raya, Depok',
            'nip' => 'LAI-2026-005',
        ]);

        $pimpinan = $upsertUser('pimpinan', 'pimpinan@perusahaan.com', [
            'name' => 'Hendra Wijaya',
            'password' => Hash::make('pimpinan123'),
            'role' => 'Pimpinan',
            'jabatan' => 'Direktur Utama',
            'divisi' => 'Pimpinan',
            'phone' => '081234567890',
            'alamat' => 'Kantor Pusat, Jakarta',
            'nip' => 'PIM-2020-001',
        ]);

        $pemasaran = $upsertUser('pemasaran', 'pemasaran@perusahaan.com', [
            'name' => 'Sinta Maharani',
            'password' => Hash::make('pemasaran123'),
            'role' => 'Direktur Pemasaran',
            'jabatan' => 'Direktur Pemasaran',
            'divisi' => 'Pimpinan',
            'phone' => '081299001122',
            'alamat' => 'Kantor Pusat, Jakarta',
            'nip' => 'PIM-2021-002',
        ]);

        $today = now()->toDateString();
        $yesterday = now()->subDay()->toDateString();

        $seedAttendances = [
            [
                'user_id' => $sabrina->id,
                'tanggal' => '2026-11-25',
                'masuk' => '08:05',
                'keluar' => '17:10',
                'tipe' => 'WFO',
                'metode' => 'Selfie',
                'lokasi' => 'Kantor Pusat, Jakarta',
                'status' => 'Tepat Waktu',
                'keterlambatan_alasan' => null,
            ],
            [
                'user_id' => $sabrina->id,
                'tanggal' => '2026-11-24',
                'masuk' => '08:22',
                'keluar' => '17:00',
                'tipe' => 'WFO',
                'metode' => 'QR',
                'lokasi' => 'Kantor Pusat, Jakarta',
                'status' => 'Terlambat',
                'keterlambatan_alasan' => 'Macet di perjalanan akibat perbaikan jalan.',
            ],
            [
                'user_id' => $rizky->id,
                'tanggal' => $today,
                'masuk' => '08:56',
                'keluar' => null,
                'tipe' => 'WFO',
                'metode' => 'Selfie',
                'pulang_tipe' => 'WFA',
                'wfa_alasan' => 'Melanjutkan finalisasi desain banner klien dari rumah.',
                'wfa_jam_request' => '16:45',
                'wfa_status' => 'Menunggu Persetujuan',
                'lokasi' => 'Kantor Pusat (-6.2088, 106.8456)',
                'status' => 'Tepat Waktu',
                'keterlambatan_alasan' => null,
            ],
            [
                'user_id' => $aulia->id,
                'tanggal' => $today,
                'masuk' => '09:14',
                'keluar' => null,
                'tipe' => 'WFO',
                'metode' => 'Selfie',
                'pulang_tipe' => 'WFA',
                'wfa_alasan' => 'Meeting online lanjutan bersama prospek klien sore.',
                'wfa_jam_request' => '16:50',
                'wfa_status' => 'Menunggu Persetujuan',
                'lokasi' => 'Kantor Pusat (-6.2088, 106.8456)',
                'status' => 'Terlambat',
                'keterlambatan_alasan' => 'Kepadatan lalu lintas pagi.',
            ],
            [
                'user_id' => $nadia->id,
                'tanggal' => $today,
                'masuk' => '08:50',
                'keluar' => '17:05',
                'tipe' => 'WFO',
                'metode' => 'Selfie',
                'lokasi' => 'Kantor Pusat (-6.2088, 106.8456)',
                'status' => 'Tepat Waktu',
                'status_pulang' => 'Tepat Waktu',
                'keterlambatan_alasan' => null,
            ],
            [
                'user_id' => $naufal->id,
                'tanggal' => $today,
                'masuk' => '08:55',
                'keluar' => '15:02',
                'tipe' => 'WFO',
                'metode' => 'Selfie',
                'lokasi' => 'Kantor Pusat (-6.2088, 106.8456)',
                'status' => 'Tepat Waktu',
                'status_pulang' => 'Tepat Waktu',
                'keterlambatan_alasan' => null,
            ],
        ];

        foreach ($seedAttendances as $row) {
            Attendance::updateOrCreate(
                ['user_id' => $row['user_id'], 'tanggal' => $row['tanggal']],
                $row
            );
        }

        if (DailyMovement::count() === 0) {
            DailyMovement::insert([
                [
                    'user_id' => $sabrina->id,
                    'tanggal' => $yesterday,
                    'jenis' => 'izin_keluar',
                    'jam_mulai' => '11:00',
                    'jam_selesai' => '14:00',
                    'jam_kembali' => '13:55',
                    'tujuan_alasan' => 'Urusan administrasi bank',
                    'status' => 'Selesai',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $rizky->id,
                    'tanggal' => $today,
                    'jenis' => 'kunjungan_kerja',
                    'jam_mulai' => '09:30',
                    'jam_selesai' => null,
                    'jam_kembali' => null,
                    'tujuan_alasan' => 'Presentasi desain ke Klien A — Sudirman',
                    'status' => 'Berlangsung',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $aulia->id,
                    'tanggal' => $today,
                    'jenis' => 'izin_keluar',
                    'jam_mulai' => '13:00',
                    'jam_selesai' => '15:00',
                    'jam_kembali' => null,
                    'tujuan_alasan' => 'Keperluan medis kontrol rutin',
                    'status' => 'Di Luar Kantor',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }

        if (LeaveRequest::count() === 0) {
            LeaveRequest::insert([
                [
                    'user_id' => $sabrina->id,
                    'jenis' => 'Cuti',
                    'tanggal_mulai' => '2026-12-10',
                    'tanggal_selesai' => '2026-12-12',
                    'alasan' => 'Menghadiri acara pernikahan keluarga di luar kota.',
                    'dokumen_nama' => null,
                    'dokumen_size' => null,
                    'status' => 'Menunggu',
                    'alasan_penolakan' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $rizky->id,
                    'jenis' => 'Izin',
                    'tanggal_mulai' => $today,
                    'tanggal_selesai' => $today,
                    'alasan' => 'Mengurus perpanjangan SIM di Satpas.',
                    'dokumen_nama' => 'surat-antrean-satpas.pdf',
                    'dokumen_size' => '180 KB',
                    'status' => 'Menunggu',
                    'alasan_penolakan' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $aulia->id,
                    'jenis' => 'Sakit',
                    'tanggal_mulai' => '2026-11-18',
                    'tanggal_selesai' => '2026-11-18',
                    'alasan' => 'Demam tinggi dan istirahat atas anjuran dokter.',
                    'dokumen_nama' => 'surat-dokter-aulia.pdf',
                    'dokumen_size' => '245 KB',
                    'status' => 'Disetujui',
                    'alasan_penolakan' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }

        if (DailyReport::count() === 0) {
            DailyReport::insert([
                [
                    'user_id' => $sabrina->id,
                    'tanggal' => $today,
                    'title' => 'Integrasi API database sistemabsensi',
                    'description' => 'Menyelaraskan seluruh tabel backend dengan halaman frontend.',
                    'source' => 'rencana',
                    'status' => 'Dalam Proses',
                    'progress_note' => 'Endpoint presensi dan profil sudah tersambung, lanjut sinkronisasi modul Pimpinan.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $rizky->id,
                    'tanggal' => $today,
                    'title' => 'Finalisasi mockup UI pastel halaman Evaluasi',
                    'description' => 'Merapikan kartu indikator bintang dan riwayat evaluasi.',
                    'source' => 'rencana',
                    'status' => 'Selesai',
                    'progress_note' => 'Seluruh komponen warna pastel dan tata letak sudah disetujui tim.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $aulia->id,
                    'tanggal' => $today,
                    'title' => 'Pengujian fitur scan QR Code absensi & validasi WFO',
                    'description' => 'Uji skenario WFO 50m dan WFA kamera non-mirror.',
                    'source' => 'rencana',
                    'status' => 'Belum Selesai',
                    'progress_note' => 'Selesai uji kamera non-mirror, lanjut uji skenario penolakan radius WFO.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }

        if (Evaluation::count() === 0) {
            Evaluation::insert([
                [
                    'user_id' => $sabrina->id,
                    'evaluator_id' => $pimpinan->id,
                    'evaluator_name' => 'Hendra Wijaya (Pimpinan Divisi)',
                    'periode' => 'November 2026',
                    'tanggal' => '2026-11-26',
                    'kedisiplinan' => 5,
                    'kesesuaian' => 4,
                    'penyelesaian' => 5,
                    'inisiatif' => 5,
                    'laporan' => 4,
                    'catatan' => 'Sangat disiplin dalam kehadiran WFO maupun WFA serta proaktif menyelesaikan hambatan teknis tim.',
                    'peningkatan' => 'Pastikan seluruh catatan realisasi diperbarui sebelum presensi pulang.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $sabrina->id,
                    'evaluator_id' => $pimpinan->id,
                    'evaluator_name' => 'Hendra Wijaya (Pimpinan Divisi)',
                    'periode' => 'Oktober 2026',
                    'tanggal' => '2026-10-29',
                    'kedisiplinan' => 5,
                    'kesesuaian' => 4,
                    'penyelesaian' => 4,
                    'inisiatif' => 4,
                    'laporan' => 4,
                    'catatan' => 'Performa kerja baik dan komunikatif saat melaporkan izin maupun agenda kunjungan.',
                    'peningkatan' => 'Lebih awal menandai pekerjaan prioritas pada Rencana Kegiatan pagi hari.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'user_id' => $rizky->id,
                    'evaluator_id' => $pimpinan->id,
                    'evaluator_name' => 'Hendra Wijaya (Pimpinan Divisi)',
                    'periode' => 'November 2026',
                    'tanggal' => '2026-11-26',
                    'kedisiplinan' => 5,
                    'kesesuaian' => 5,
                    'penyelesaian' => 4,
                    'inisiatif' => 4,
                    'laporan' => 5,
                    'catatan' => 'Desain antarmuka konsisten, rapi, dan sesuai arahan kebutuhan pengguna.',
                    'peningkatan' => 'Pertahankan ketepatan waktu serah terima aset ke tim developer.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }

        $setting = AppSetting::first();
        if (!$setting) {
            AppSetting::create([
                'jam_masuk' => '09:00',
                'jam_pulang' => '17:00',
                'tim_weekday_masuk' => '09:00',
                'tim_weekday_pulang' => '17:00',
                'tim_saturday_masuk' => '09:00',
                'tim_saturday_pulang' => '14:00',
                'pkl_weekday_masuk' => '09:00',
                'pkl_weekday_pulang' => '15:00',
                'pkl_saturday_masuk' => '09:00',
                'pkl_saturday_pulang' => '12:00',
                'batas_telat_menit' => 0,
                'batas_lembur_menit' => 15,
                'kuota_cuti_tahunan' => 12,
                'nama_kantor' => 'Kantor Pusat PT Init Solusi Digital',
                'latitude' => -6.2088000,
                'longitude' => 106.8456000,
                'radius_meter' => 50,
                'periode_evaluasi' => 'Desember 2026',
            ]);
        } else {
            $setting->fill([
                'jam_masuk' => '09:00',
                'jam_pulang' => '17:00',
                'tim_weekday_masuk' => $setting->tim_weekday_masuk ?: '09:00',
                'tim_weekday_pulang' => $setting->tim_weekday_pulang ?: '17:00',
                'tim_saturday_masuk' => $setting->tim_saturday_masuk ?: '09:00',
                'tim_saturday_pulang' => $setting->tim_saturday_pulang ?: '14:00',
                'pkl_weekday_masuk' => $setting->pkl_weekday_masuk ?: '09:00',
                'pkl_weekday_pulang' => $setting->pkl_weekday_pulang ?: '15:00',
                'pkl_saturday_masuk' => $setting->pkl_saturday_masuk ?: '09:00',
                'pkl_saturday_pulang' => $setting->pkl_saturday_pulang ?: '12:00',
                'batas_lembur_menit' => $setting->batas_lembur_menit ?? 15,
            ]);
            $setting->save();
        }

        if (AppNotification::where('target_role', 'Tim')->count() === 0) {
            AppNotification::create([
                'target_role' => 'Tim',
                'user_id' => $sabrina->id,
                'tipe' => 'evaluasi',
                'judul' => 'Evaluasi Kinerja November 2026',
                'pesan' => 'Hendra Wijaya (Direktur Utama) mengirimkan evaluasi periode November 2026.',
                'detail' => 'Sangat disiplin dalam kehadiran WFO maupun WFA serta proaktif menyelesaikan hambatan teknis tim.',
                'target_link' => 'Evaluasi',
                'is_read' => false,
            ]);
        }

        if (AppNotification::count() === 0) {
            AppNotification::insert([
                [
                    'target_role' => 'Pimpinan',
                    'user_id' => $sabrina->id,
                    'tipe' => 'pengajuan',
                    'judul' => 'Pengajuan Cuti Baru',
                    'pesan' => 'Sabrina Kalesya mengajukan Cuti (10–12 Des 2026) dan menunggu persetujuan Anda.',
                    'is_read' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'target_role' => 'Pimpinan',
                    'user_id' => $rizky->id,
                    'tipe' => 'aktivitas',
                    'judul' => 'Kunjungan Kerja Dimulai',
                    'pesan' => 'Rizky Pratama mencatat kunjungan kerja ke Klien A — Sudirman pukul 09:30 WIB.',
                    'is_read' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'target_role' => 'Pimpinan',
                    'user_id' => $aulia->id,
                    'tipe' => 'evaluasi',
                    'judul' => 'Periode Evaluasi Desember 2026 Dibuka',
                    'pesan' => 'Penilaian kinerja periode Desember 2026 siap diisi untuk 3 anggota tim.',
                    'is_read' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }
>>>>>>> 8c0feada (sistem absensi)
    }
}
