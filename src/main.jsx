import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Guide, Header } from "./common";
import { Student } from "./student";
import { Teacher } from "./teacher";
import "./styles.css";
import "./mission.css";
import "./preview.css";
import "./radio.css";
import "./letters.css";

function App() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    const change = () => {
      setRoute(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const [page, room, previous] = route.slice(1).split("/");
  const preview = page === "teacher" && room === "preview";
  const project = page === "project";
  const teacher = project || page === "teacher";
  useEffect(() => {
    document.title =
      (preview
        ? "Puzzle preview · "
        : project
          ? "Projector · "
          : teacher
            ? "Teacher dashboard · "
            : "") + "Codebreaker Challenge";
  }, [page, preview]);
  return (
    <>
      {teacher && !project && <Header teacher showGuide={!preview} />}
      {teacher ? (
        <Teacher
          key={route}
          room={(preview ? previous : room) || ""}
          project={project}
          preview={preview}
        />
      ) : (
        <Student key={route} room={page === "join" ? room : ""} />
      )}
      {teacher && !project && !preview && <Guide />}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
