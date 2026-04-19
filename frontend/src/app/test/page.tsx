"use client";

import { useEffect, useState } from "react";

export default function TestPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("http://localhost:5000/health")
      .then((res) => res.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError("Make sure backend is running on port 5000");
        setLoading(false);
      });
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 text-white">
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-2xl font-bold">Backend Connection Test</h1>
        
        {loading && <p className="text-zinc-400">Checking connection...</p>}
        
        {error && (
          <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}
        
        {data && (
          <div className="rounded-lg border border-green-500/50 bg-green-500/10 p-4">
            <p className="text-green-400">✓ Connected successfully!</p>
            <pre className="mt-2 overflow-auto text-xs text-zinc-300">
              {JSON.stringify(data, null, 2)}
            </pre>
          </div>
        )}
        
        <div className="text-sm text-zinc-500">
          Tip: Run <code className="text-zinc-300">npm run dev</code> in the backend folder.
        </div>
      </div>
    </div>
  );
}
