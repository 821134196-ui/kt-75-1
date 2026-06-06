import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Gallery from "@/pages/Gallery";
import ImageSearch from "@/pages/ImageSearch";
import Upload from "@/pages/Upload";
import Deduplication from "@/pages/Deduplication";
import Settings from "@/pages/Settings";

export default function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/search" element={<ImageSearch />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/deduplication" element={<Deduplication />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </Router>
  );
}
