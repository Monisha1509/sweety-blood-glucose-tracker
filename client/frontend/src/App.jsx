import { useState, useEffect, useCallback } from "react";
import "./App.css";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API_URL = "http://localhost:5000";

const timeSlots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

// Get today's date in YYYY-MM-DD format
const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Convert API date to YYYY-MM-DD without timezone errors
const getInputDate = (date) => {
  if (!date) return "";

  // PostgreSQL date-only values
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  // Convert timestamp to local date (IST)
  const parsedDate = new Date(date);

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Display date in DD/MM/YYYY format
const formatDate = (date) => {
  if (!date) return "";

  const inputDate = getInputDate(date);
  const [year, month, day] = inputDate.split("-");

  return `${day}/${month}/${year}`;
};

function App() {
  const [isLogin, setIsLogin] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [readings, setReadings] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const readingsPerPage = 5;
  const [report, setReport] = useState(null);
  const [reportType, setReportType] = useState("daily");
  const [reportDate, setReportDate] = useState(getToday());
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // Add reading form
  const [readingDate, setReadingDate] = useState(getToday());
  const [timeSlot, setTimeSlot] = useState(timeSlots[0]);
  const [glucoseValue, setGlucoseValue] = useState("");

  // Edit reading form
  const [editingId, setEditingId] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editTimeSlot, setEditTimeSlot] = useState(timeSlots[0]);
  const [editGlucoseValue, setEditGlucoseValue] = useState("");

  const [readingMessage, setReadingMessage] = useState("");
  const [readingLoading, setReadingLoading] = useState(false);

  // Authentication headers
  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  });

  // Fetch readings and reports
  const fetchDashboardData = useCallback(async () => {
    setDashboardLoading(true);

    try {
      const headers = getAuthHeaders();

      // Fetch all readings
      const readingsResponse = await fetch(`${API_URL}/readings`, {
        headers,
      });

      const readingsData = await readingsResponse.json();

      if (!readingsResponse.ok) {
        throw new Error(readingsData.message || "Failed to fetch readings");
      }

      const allReadings = readingsData.readings || [];
      setReadings(allReadings);

      // Calculate daily report from fetched readings
      if (reportType === "daily") {
        const dailyReadings = allReadings.filter(
          (reading) => getInputDate(reading.reading_date) === reportDate,
        );

        const values = dailyReadings.map((reading) =>
          Number(reading.glucose_value),
        );

        const total = values.length;

        const dailySummary = {
          total_readings: total,
          maximum: total ? Math.max(...values) : null,
          minimum: total ? Math.min(...values) : null,
          average: total
            ? (values.reduce((sum, value) => sum + value, 0) / total).toFixed(1)
            : null,
        };

        setReport(dailySummary);
      } else {
        // Monthly reports use backend APIs
        const reportUrl =
          reportType === "month"
            ? `${API_URL}/reports/month-to-date?date=${reportDate}`
            : `${API_URL}/reports/previous-month?date=${reportDate}`;

        const reportResponse = await fetch(reportUrl, { headers });
        const reportData = await reportResponse.json();

        if (!reportResponse.ok) {
          throw new Error(reportData.message || "Failed to fetch report");
        }

        setReport(reportData.summary || null);
      }

      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setDashboardLoading(false);
    }
  }, [reportType, reportDate]);

  // Fetch data after login and when report selection changes
  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user, fetchDashboardData]);

  // Login and Register
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const endpoint = isLogin ? "login" : "register";

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isLogin ? { email, password } : { name, email, password },
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      if (isLogin) {
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("token", data.token);

        setUser(data.user);
        setPassword("");
        setMessage("");
      } else {
        setMessage(data.message || "Registration successful!");
        setIsLogin(true);
        setName("");
        setPassword("");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Add glucose reading
  const handleAddReading = async (e) => {
    e.preventDefault();

    setReadingMessage("");

    const value = Number(glucoseValue);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      setReadingMessage("Enter a whole number between 40 and 600.");
      return;
    }

    if (readingDate > getToday()) {
      setReadingMessage("Future dates are not allowed.");
      return;
    }

    setReadingLoading(true);

    try {
      const response = await fetch(`${API_URL}/readings`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          reading_date: readingDate,
          time_slot: timeSlot,
          glucose_value: value,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add reading");
      }

      setReadingMessage(data.message || "Glucose reading added successfully!");

      setGlucoseValue("");
      setReadingDate(getToday());
      setTimeSlot(timeSlots[0]);

      await fetchDashboardData();
      setCurrentPage(1);
    } catch (error) {
      setReadingMessage(error.message);
    } finally {
      setReadingLoading(false);
    }
  };

  // Start editing a reading
  const startEditing = (reading) => {
    setEditingId(reading.id);
    setEditDate(getInputDate(reading.reading_date));
    setEditTimeSlot(reading.time_slot);
    setEditGlucoseValue(String(reading.glucose_value));
    setReadingMessage("");
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingId(null);
    setEditDate("");
    setEditTimeSlot(timeSlots[0]);
    setEditGlucoseValue("");
  };

  // Update glucose reading
  const handleEditReading = async (e) => {
    e.preventDefault();

    if (!editingId) return;

    const value = Number(editGlucoseValue);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      setReadingMessage("Enter a whole number between 40 and 600.");
      return;
    }

    if (!editDate || editDate > getToday()) {
      setReadingMessage("Please select a valid date.");
      return;
    }

    setReadingMessage("");
    setReadingLoading(true);

    try {
      const response = await fetch(`${API_URL}/readings/${editingId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          reading_date: editDate,
          time_slot: editTimeSlot,
          glucose_value: value,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update reading");
      }

      cancelEditing();

      setReadingMessage(
        data.message || "Glucose reading updated successfully!",
      );

      await fetchDashboardData();
    } catch (error) {
      setReadingMessage(error.message);
    } finally {
      setReadingLoading(false);
    }
  };

  // Delete glucose reading
  const handleDeleteReading = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this reading?",
    );

    if (!confirmDelete) return;

    setReadingMessage("");

    try {
      const response = await fetch(`${API_URL}/readings/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete reading");
      }

      if (editingId === id) {
        cancelEditing();
      }

      setReadingMessage(
        data.message || "Glucose reading deleted successfully!",
      );

      await fetchDashboardData();
      setCurrentPage(1);
    } catch (error) {
      setReadingMessage(error.message);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    setUser(null);
    setReadings([]);
    setReport(null);
    setMessage("");
    setReadingMessage("");
    setEmail("");
    setPassword("");
    setGlucoseValue("");

    cancelEditing();
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const reading = payload[0].payload;

      return (
        <div
          style={{
            background: "#ffffff",
            padding: "12px 16px",
            border: "1px solid #e75480",
            borderRadius: "10px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          }}
        >
          <p>
            <strong>Date:</strong> {reading.date}
          </p>
          <p>
            <strong>Time Slot:</strong> {reading.slot}
          </p>
          <p style={{ color: "#e75480", fontWeight: "bold" }}>
            Glucose: {reading.glucose} mg/dL
          </p>
        </div>
      );
    }

    return null;
  };

  const chartData = [...readings]
    .sort((a, b) => {
      const dateCompare = getInputDate(a.reading_date).localeCompare(
        getInputDate(b.reading_date),
      );

      if (dateCompare !== 0) return dateCompare;

      return timeSlots.indexOf(a.time_slot) - timeSlots.indexOf(b.time_slot);
    })
    .map((reading) => ({
      date: formatDate(reading.reading_date),
      slot: reading.time_slot,
      label: `${formatDate(reading.reading_date)} - ${reading.time_slot}`,
      axisLabel: `${getInputDate(reading.reading_date).slice(8, 10)}/${getInputDate(reading.reading_date).slice(5, 7)} - ${
        reading.time_slot === "Morning (fasting)"
          ? "Morning"
          : reading.time_slot === "After breakfast"
            ? "Breakfast"
            : reading.time_slot === "After lunch"
              ? "Lunch"
              : "Dinner"
      }`,
      glucose: Number(reading.glucose_value),
    }));

  const totalPages = Math.ceil(readings.length / readingsPerPage);

  const startIndex = (currentPage - 1) * readingsPerPage;

  const currentReadings = readings.slice(
    startIndex,
    startIndex + readingsPerPage,
  );

  // Dashboard screen
  if (user) {
    return (
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div>
            <h1>💗 Sweety Dashboard</h1>
            <p>Welcome back, {user.name}!</p>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </header>

        {/* Glucose Trend Chart */}
        <section className="dashboard-card">
          <h2>📈 Glucose Trend</h2>

          {chartData.length === 0 ? (
            <p className="empty-message">
              No readings available to display the chart.
            </p>
          ) : (
            <div style={{ width: "100%", height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 20, right: 20, left: 10, bottom: 50 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="axisLabel"
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                    height={80}
                    tick={{ fontSize: 11 }}
                  />

                  <YAxis
                    domain={[40, 600]}
                    label={{
                      value: "Glucose (mg/dL)",
                      angle: -90,
                      position: "insideLeft",
                    }}
                  />

                  <Tooltip content={<CustomTooltip />} />

                  <Line
                    type="monotone"
                    dataKey="glucose"
                    name="Glucose"
                    stroke="#e75480"
                    strokeWidth={3}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Glucose Reports */}
        <section className="dashboard-card">
          <div className="report-header">
            <h2>Glucose Reports</h2>

            {(reportType === "daily" || reportType === "month") && (
              <div className="form-group report-date">
                <label>Select Report Date</label>
                <input
                  type="date"
                  value={reportDate}
                  max={getToday()}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>
            )}

            <div className="report-tabs">
              <button
                type="button"
                className={reportType === "daily" ? "active" : ""}
                onClick={() => setReportType("daily")}
              >
                Daily
              </button>

              <button
                type="button"
                className={reportType === "month" ? "active" : ""}
                onClick={() => setReportType("month")}
              >
                This Month
              </button>

              <button
                type="button"
                className={reportType === "previous" ? "active" : ""}
                onClick={() => setReportType("previous")}
              >
                Previous Month
              </button>
            </div>
          </div>

          {dashboardLoading ? (
            <p>Loading dashboard...</p>
          ) : (
            <div className="summary-grid">
              <div className="summary-card">
                <p>Total Readings</p>
                <h3>{report?.total_readings ?? 0}</h3>
              </div>

              <div className="summary-card">
                <p>Maximum</p>
                <h3>{report?.maximum ?? "N/A"}</h3>
                <p>mg/dL</p>
              </div>

              <div className="summary-card">
                <p>Minimum</p>
                <h3>{report?.minimum ?? "N/A"}</h3>
                <p>mg/dL</p>
              </div>

              <div className="summary-card">
                <p>Average</p>
                <h3>{report?.average ?? "N/A"}</h3>
                <p>mg/dL</p>
              </div>
            </div>
          )}

          {/* Daily Reading Breakdown */}
          {reportType === "daily" && (
            <div className="daily-breakdown">
              <h3>Reading Breakdown - {formatDate(reportDate)}</h3>

              <div className="reading-list">
                {timeSlots.map((slot) => {
                  const dailyReading = readings.find(
                    (reading) =>
                      getInputDate(reading.reading_date) === reportDate &&
                      reading.time_slot === slot,
                  );

                  return (
                    <div className="reading-item" key={slot}>
                      <h3>{slot}</h3>

                      <div className="reading-value">
                        {dailyReading
                          ? `${dailyReading.glucose_value} mg/dL`
                          : "Not recorded"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Add Glucose Reading */}
        <section className="dashboard-card">
          <h2>➕ Add Glucose Reading</h2>

          <form className="dashboard-form" onSubmit={handleAddReading}>
            <div className="form-group">
              <label>Reading Date</label>
              <input
                type="date"
                value={readingDate}
                max={getToday()}
                onChange={(e) => setReadingDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Time Slot</label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Glucose Value (mg/dL)</label>
              <input
                type="number"
                min="40"
                max="600"
                step="1"
                placeholder="Enter glucose value"
                value={glucoseValue}
                onChange={(e) => setGlucoseValue(e.target.value)}
                required
              />
            </div>

            <button type="submit" disabled={readingLoading}>
              {readingLoading ? "Saving..." : "Add Reading"}
            </button>
          </form>

          {readingMessage && <p className="message">{readingMessage}</p>}
        </section>

        {/* Glucose Reading History */}
        <section className="dashboard-card">
          <h2>Glucose Reading History</h2>

          {dashboardLoading ? (
            <p>Loading readings...</p>
          ) : readings.length === 0 ? (
            <p className="empty-message">
              No glucose readings found. Add your first reading!
            </p>
          ) : (
            <div className="reading-list">
              {currentReadings.map((reading) => (
                <div className="reading-item" key={reading.id}>
                  {editingId === reading.id ? (
                    <div style={{ width: "100%" }}>
                      <h3>Edit Glucose Reading</h3>

                      <form
                        className="dashboard-form"
                        onSubmit={handleEditReading}
                      >
                        <div className="form-group">
                          <label>Reading Date</label>
                          <input
                            type="date"
                            value={editDate}
                            max={getToday()}
                            onChange={(e) => setEditDate(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Time Slot</label>
                          <select
                            value={editTimeSlot}
                            onChange={(e) => setEditTimeSlot(e.target.value)}
                            required
                          >
                            {timeSlots.map((slot) => (
                              <option key={slot} value={slot}>
                                {slot}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Glucose Value (mg/dL)</label>
                          <input
                            type="number"
                            min="40"
                            max="600"
                            step="1"
                            value={editGlucoseValue}
                            onChange={(e) =>
                              setEditGlucoseValue(e.target.value)
                            }
                            required
                          />
                        </div>

                        <button type="submit" disabled={readingLoading}>
                          {readingLoading ? "Updating..." : "Save Changes"}
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={cancelEditing}
                          disabled={readingLoading}
                        >
                          Cancel
                        </button>
                      </form>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h3>{reading.time_slot}</h3>
                        <p>Date: {formatDate(reading.reading_date)}</p>
                      </div>

                      <div className="reading-value">
                        {reading.glucose_value} mg/dL
                      </div>

                      <div className="reading-actions">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => startEditing(reading)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDeleteReading(reading.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}

          {message && <p className="message">{message}</p>}
        </section>
      </div>
    );
  }

  // Login and Register screen
  return (
    <div className="app-container">
      <div className="auth-card">
        <h1>💗 Sweety</h1>

        <p className="subtitle">Your Personal Blood Glucose Tracker</p>

        <h2>{isLogin ? "Welcome Back!" : "Create Account"}</h2>

        <p className="description">
          {isLogin
            ? "Login to manage your glucose readings."
            : "Register to start tracking your health."}
        </p>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label>Full Name</label>

              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Email Address</label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          {message && <p className="message">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
          </button>
        </form>

        <p className="toggle-text">
          {isLogin ? "Don't have an account?" : "Already have an account?"}

          <span
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
          >
            {isLogin ? " Register" : " Login"}
          </span>
        </p>
      </div>
    </div>
  );
}

export default App;
