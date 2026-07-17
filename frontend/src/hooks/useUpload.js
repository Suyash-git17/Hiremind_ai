import { useState } from "react";
import { uploadResume } from "../api/resumeApi";

export default function useUpload() {
  const [loading, setLoading] = useState(false);

  const upload = async (file) => {
    setLoading(true);

    try {
      const result = await uploadResume(file);
      return result;
    } finally {
      setLoading(false);
    }
  };

  return {
    upload,
    loading,
  };
}