'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Coffee } from 'lucide-react';

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  stampCard?: {
    currentStamps: number;
    maxStamps: number;
  };
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  
  // Owner specific
  const [targetUserId, setTargetUserId] = useState('');
  const [amount, setAmount] = useState('1');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Unauthorized');
      })
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handleAddStamps = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/stamps/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: targetUserId, amount: Number(amount) }),
      });
      
      const data = await res.json();
      if (res.ok) {
        setMessage(`Success! New balance: ${data.currentStamps}`);
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (err) {
      setMessage('Error adding stamps');
    }
  };

  if (loading) return <div className="p-24">Loading...</div>;
  if (!user) return null;

  return (
    <div className="min-h-screen p-8">
      <div className="flex justify-between items-center mb-12">
        <h1 className="text-3xl font-bold">Welcome, {user.name}</h1>
        <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600">
          <LogOut size={20} /> Logout
        </button>
      </div>

      <div className="max-w-4xl mx-auto">
        {user.role === 'CUSTOMER' && user.stampCard && (
          <div className="bg-white text-black p-8 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold mb-6 text-center">Your Loyalty Card</h2>
            <div className="grid grid-cols-5 gap-4 mb-8">
              {Array.from({ length: user.stampCard.maxStamps }).map((_, i) => (
                <div 
                  key={i} 
                  className={`aspect-square rounded-full flex items-center justify-center border-4 ${
                    i < user.stampCard!.currentStamps ? 'border-amber-700 bg-amber-100' : 'border-gray-200'
                  }`}
                >
                  {i < user.stampCard!.currentStamps && (
                    <Coffee className="text-amber-800 w-8 h-8" />
                  )}
                </div>
              ))}
            </div>
            <p className="text-center text-lg">
              {user.stampCard.currentStamps} / {user.stampCard.maxStamps} Stamps Collected
            </p>
            <div className="mt-8 text-center text-gray-500">
              User ID: {user.id} (Show this to the barista)
            </div>
          </div>
        )}

        {user.role === 'OWNER' && (
          <div className="bg-white text-black p-8 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold mb-6">Manage Stamps</h2>
            <form onSubmit={handleAddStamps} className="flex flex-col gap-4">
              <div>
                <label className="block mb-2">Customer User ID</label>
                <input
                  type="number"
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              <div>
                <label className="block mb-2">Stamps to Add</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              <button type="submit" className="bg-blue-600 text-white p-3 rounded hover:bg-blue-700">
                Update Stamps
              </button>
              {message && (
                <div className={`p-4 rounded ${message.includes('Error') ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                  {message}
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
