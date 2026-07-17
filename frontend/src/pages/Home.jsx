import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div
      style={{
        textAlign: "center",
        marginTop: "80px",
      }}
    >
      <h1>HireMind AI</h1>

      <p>AI Powered Resume Screening System</p>

      <br />

      <Link to="/upload">
        <button>Upload Resume</button>
      </Link>
    </div>
  );
}