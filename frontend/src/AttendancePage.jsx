import { useState } from "react";

export default function AttendancePage({ attendanceHistory, setSelectedHistoryDetail }) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("SEMUA");

  const total  = attendanceHistory.length;
  const hadir  = attendanceHistory.filter((i) => i.type === "WFO").length;
  const wfa    = attendanceHistory.filter((i) => i.type === "WFA").length;
  const tepat  = attendanceHistory.filter((i) => i.status === "Tepat Waktu").length;

  const filtered = attendanceHistory.filter((item) => {
    const matchType =
      filterType === "SEMUA" ||
      item.type === filterType ||
      (filterType === "SELFIE" && item.method && item.method.toLowerCase().includes("selfie")) ||
      (filterType === "QR"     && item.method && item.method.toLowerCase().includes("qr"));
    const matchSearch =
      !search ||
      item.date?.toLowerCase().includes(search.toLowerCase()) ||
      item.address?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <div className="page-wrapper">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <span>Home</span>
        <span className="bc-sep">›</span>
        <span className="bc-current">Absensi</span>
      </div>

      {/* Kartu Ringkasan */}
      <div className="summary-cards">
        <div className="sum-card">
          <div className="sum-icon" style={{ background: "#dbeafe" }}>📅</div>
          <div>
            <div className="sum-val">{total}</div>
            <div className="sum-label">Total Presensi</div>
          </div>
        </div>
        <div className="sum-card">
          <div className="sum-icon" style={{ background: "#dcfce7" }}>🏢</div>
          <div>
            <div className="sum-val">{hadir}</div>
            <div className="sum-label">WFO (Kantor)</div>
          </div>
        </div>
        <div className="sum-card">
          <div className="sum-icon" style={{ background: "#fce7f3" }}>🏠</div>
          <div>
            <div className="sum-val">{wfa}</div>
            <div className="sum-label">WFA (Remote)</div>
          </div>
        </div>
        <div className="sum-card">
          <div className="sum-icon" style={{ background: "#fef9c3" }}>✅</div>
          <div>
            <div className="sum-val">{tepat}</div>
            <div className="sum-label">Tepat Waktu</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="riwayat-filter-bar">
        <div className="riwayat-search-box">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Cari tanggal, alamat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="riwayat-filter-chips">
          {["SEMUA","WFO","WFA","SELFIE","QR"].map((f) => (
            <button
              key={f}
              type="button"
              className={`filter-chip ${filterType === f ? "active" : ""}`}
              onClick={() => setFilterType(f)}
            >
              {f === "SELFIE" ? "🤳 Selfie" : f === "QR" ? "📱 QR Code" : f === "SEMUA" ? "Semua" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel */}
      <div className="riwayat-table-card">
        <div className="table-responsive">
          <table className="pastel-table">
            <thead>
              <tr>
                <th>Tanggal & Jam</th>
                <th>Foto Bukti</th>
                <th>Tipe</th>
                <th>Metode</th>
                <th>Lokasi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong style={{ display: "block", color: "#0f172a" }}>{item.date}</strong>
                      <span style={{ fontSize: "11px", color: "#64748b" }}>{item.time}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="thumb-preview-btn"
                        onClick={() => setSelectedHistoryDetail(item)}
                      >
                        <img src={item.photo} alt="Bukti" className="thumb-preview-img" />
                        <div className="thumb-zoom-icon">🔍</div>
                      </button>
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          background: item.type === "WFO" ? "#dbeafe" : "#fce7f3",
                          color:      item.type === "WFO" ? "#1d4ed8" : "#be185d",
                        }}
                      >
                        {item.type}
                      </span>
                    </td>
                    <td>
                      <span className="method-badge">
                        {item.method?.includes("QR") ? "📱 " : "🤳 "}
                        {item.method}
                      </span>
                    </td>
                    <td>
                      <div className="address-cell">
                        <span>📍</span>
                        <div>
                          <span className="address-text">{item.address}</span>
                          <span style={{ fontSize: "10.5px", color: "#94a3b8", display: "block" }}>
                            GPS: {item.coordinates}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-pill ${item.status === "Tepat Waktu" ? "st-approved" : "st-pending"}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="eye-btn"
                        onClick={() => setSelectedHistoryDetail(item)}
                      >
                        👁️
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">
                    <div className="empty-riwayat-state">
                      <div className="empty-riwayat-icon">📋</div>
                      <strong>
                        {attendanceHistory.length === 0
                          ? "Belum Ada Riwayat Presensi"
                          : "Tidak ada data yang cocok"}
                      </strong>
                      <p>
                        {attendanceHistory.length === 0
                          ? "Lakukan presensi terlebih dahulu."
                          : "Coba ubah kata kunci atau filter."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

