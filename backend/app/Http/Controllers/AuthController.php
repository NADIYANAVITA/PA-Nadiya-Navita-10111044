<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public static function serializeUser(User $user): array
    {
        $user->loadMissing('pic:id,name');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'role' => $user->role ?? 'Tim',
            'is_active' => (bool) ($user->is_active ?? true),
            'jabatan' => $user->jabatan,
            'divisi' => $user->divisi,
            'phone' => $user->phone,
            'nip' => $user->nip,
            'bergabung_sejak' => $user->bergabung_sejak,
            'asal_instansi' => $user->asal_instansi,
            'alamat' => $user->alamat,
            'photo' => $user->photo,
            'pic_id' => $user->pic_id,
            'pic_name' => $user->pic?->name,
        ];
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $identifier = trim($credentials['username']);

        $user = User::where('email', $identifier)
            ->orWhere('username', $identifier)
            ->first();

       if (!$user) {
    return response()->json([
        'message' => 'Username/email atau password salah.'
    ], 401);
    }

    try {
        $passwordValid = Hash::check(
            $credentials['password'],
            $user->password
        );
    } catch (\RuntimeException $e) {
        $passwordValid = false;
    }

    if (!$passwordValid) {
        return response()->json([
            'message' => 'Username/email atau password salah.'
        ], 401);
    }

    if (isset($user->is_active) && !$user->is_active) {
        return response()->json([
            'message' => 'Akun Anda berstatus Tidak Aktif. Hubungi Pimpinan untuk mengaktifkan kembali.'
        ], 403);
    }

        $token = Str::random(60);
        $user->api_token = $token;
        $user->save();

        return response()->json([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => self::serializeUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $bearer = $request->bearerToken();
        $user = null;

        if ($bearer) {
            $user = User::where('api_token', $bearer)->first();
        } elseif ($request->filled('user_id')) {
            $user = User::find($request->integer('user_id'));
        } elseif ($request->filled('email')) {
            $user = User::where('email', $request->string('email')->toString())->first();
        }

        if ($user) {
            $user->api_token = null;
            $user->save();
        }

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', trim($data['email']))->first();
        if (!$user) {
            return response()->json([
                'message' => 'Email tidak terdaftar dalam database.',
            ], 404);
        }

        return response()->json([
            'message' => 'Kode OTP telah dikirim ke email Anda (kode demo: 1234).',
        ]);
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:4'],
        ]);

        if ($data['otp'] !== '1234') {
            return response()->json([
                'message' => 'Kode OTP salah. Gunakan kode demo: 1234',
            ], 422);
        }

        return response()->json([
            'message' => 'Verifikasi OTP berhasil.',
        ]);
    }
}
