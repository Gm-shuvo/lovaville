import { SocketTester } from '@/components/debug/SocketTester';

export default function SocketTestPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Socket Connection Test
          </h1>
          <p className="text-gray-600 mt-2">
            Test WebSocket connectivity with the socket service
          </p>
        </div>

        <SocketTester />
      </div>
    </div>
  );
}
