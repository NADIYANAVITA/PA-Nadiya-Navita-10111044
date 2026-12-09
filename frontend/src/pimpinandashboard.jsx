export default function PimpinanDashboard({ profile, onLogout }) {
  return (
    <div>
      <h1>Dashboard Pimpinan</h1>
      <p>Selamat datang, {profile?.name || "Pimpinan"}!</p>
      <button onClick={onLogout}>Logout</button>
    </div>
  );
}
