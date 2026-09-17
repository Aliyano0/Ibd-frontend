'use client';

import { useEffect, useState } from 'react';
import { getPaymentAccounts } from '@/app/actions/payment';

export default function TestBankAPI() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testAPI = async () => {
    setLoading(true);
    console.log('[TEST] Starting API call...');
    try {
      const response = await getPaymentAccounts();
      console.log('[TEST] Response received:', response);
      setResult(response);
    } catch (error) {
      console.error('[TEST] Error:', error);
      setResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testAPI();
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Bank API Test</h1>
      <button
        onClick={testAPI}
        className="px-4 py-2 bg-blue-500 text-white rounded mb-4"
      >
        Test API Call
      </button>

      {loading && <p>Loading...</p>}

      <pre className="bg-gray-100 p-4 rounded overflow-auto">
        {JSON.stringify(result, null, 2)}
      </pre>
    </div>
  );
}
