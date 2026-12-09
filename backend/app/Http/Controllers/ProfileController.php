<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    private function resolveUser(Request $request): ?User
    {
        $bearer = $request->bearerToken();
        if ($bearer) {
            $user = User::where('api_token', $bearer)->first();
            if ($user) return $user;
        }
        if ($request->filled('id')) {
            $user = User::find($request->integer('id'));
            if ($user) return $user;
        }
        if ($request->filled('user_id')) {
            $user = User::find($request->integer('user_id'));
            if ($user) return $user;
        }
        if ($request->filled('email')) {
            $user = User::where('email', $request->string('email')->toString())->first();
            if ($user) return $user;
        }
        return null;
    }

    public function show(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request) ?? User::first();
        if (!$user) {
            return response()->json(['message' => 'Pengguna tidak ditemukan.'], 404);
        }

        return response()->json([
            'user' => AuthController::serializeUser($user),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'Pengguna tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:50'],
            'alamat' => ['nullable', 'string', 'max:255'],
            'divisi' => ['nullable', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:100'],
            'photo' => ['nullable', 'string'],
        ]);

        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->phone = $data['phone'] ?? $user->phone;
        $user->alamat = $data['alamat'] ?? $user->alamat;
        $user->divisi = $data['divisi'] ?? $user->divisi;
        $user->jabatan = $data['jabatan'] ?? $user->jabatan;
        if (array_key_exists('photo', $data)) {
            $user->photo = $data['photo'];
        }
        $user->save();

        return response()->json([
            'message' => 'Perubahan profil berhasil disimpan.',
            'user' => AuthController::serializeUser($user),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'Pengguna tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:6'],
            'new_password_confirmation' => ['required', 'string', 'same:new_password'],
        ], [
            'new_password.min' => 'Password baru minimal 6 karakter.',
            'new_password_confirmation.same' => 'Konfirmasi password baru tidak cocok.',
        ]);

        if (!Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Password saat ini tidak sesuai.',
            ], 422);
        }

        $newToken = Str::random(60);
        $user->password = Hash::make($data['new_password']);
        $user->api_token = $newToken;
        $user->save();

        return response()->json([
            'message' => 'Password berhasil diperbarui.',
            'token' => $newToken,
        ]);
    }
}
