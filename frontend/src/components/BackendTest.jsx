
import { useEffect, useState } from "react";
import api from "../config/api";

export default function BackendTest() {
  const [message, setMessage] = useState("Connecting...");

  useEffect(() => {
    api.get("/health")
      .then((res) => setMessage(res.data.message))
      .catch((err) => {
        console.error(err);
        setMessage("Backend connection failed");
      });
  }, []);

  return <h3>{message}</h3>;
}
