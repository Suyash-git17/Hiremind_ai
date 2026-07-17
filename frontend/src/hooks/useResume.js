import { useEffect, useState } from "react";
import { getResume } from "../api/resumeApi";

export default function useResume(id) {

    const [resume, setResume] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        async function load() {

            try {
                const data = await getResume(id);
                setResume(data);
            } finally {
                setLoading(false);
            }

        }

        load();

    }, [id]);

    return {
        resume,
        loading,
    };
}