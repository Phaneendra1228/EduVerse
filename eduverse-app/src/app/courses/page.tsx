import Discover from "@/components/Discover";
export default function Courses() {
  return (
    <div className="page active" id="page-courses">
      <div
        className="page-header"
        style={{ backgroundImage: "var(--course-webdev-image)" }}
      >
        <div className="container">
          <h1>Our Courses</h1>
          <p>Explore our comprehensive catalog of industry-leading courses.</p>
        </div>
      </div>
      <Discover />
    </div>
  );
}
